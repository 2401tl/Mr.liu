<script setup>
import { ref, reactive, onMounted, computed } from 'vue'
import { RouterLink } from 'vue-router'
import { useUserStore } from '../../stores/user'
import {
  myClubs,
  mySignups,
  leaveClub,
  updateProfile,
  changePassword,
  uploadAvatar,
} from '../../api/me'

const store = useUserStore()

const tab = ref('clubs')
const toasts = ref([])
let tid = 0
function t(msg) {
  const id = ++tid
  toasts.value.push({ id, msg })
  setTimeout(() => (toasts.value = toasts.value.filter((x) => x.id !== id)), 2200)
}

const profile = reactive({
  username: '',
  name: '',
  no: '',
  college: '',
  phone: '',
})
const COLLEGES = [
  '信息工程学院',
  '经济管理学院',
  '文学院',
  '艺术学院',
  '体育学院',
  '外国语学院',
  '机械工程学院',
  '教育科学学院',
  '新闻与传播学院',
]
const pwd = reactive({ old: '', new: '', confirm: '' })

const clubs = ref([])
const signupCount = ref(0)
const busy = ref(false)
const fileInput = ref(null)
const avatarBusy = ref(false)

function triggerAvatarPicker() {
  fileInput.value?.click()
}

async function onAvatarFile(e) {
  if (store.isGuest) {
    e.target.value = ''
    return t('游客体验模式暂不支持修改头像')
  }
  const file = e.target.files?.[0];
  if (!file) return;
  if (!/^image\/(jpeg|png|gif|webp)$/.test(file.type)) {
    return t('仅支持 jpg/png/gif/webp 图片');
  }
  if (file.size > 2 * 1024 * 1024) {
    return t('图片不能超过 2MB');
  }
  avatarBusy.value = true;
  try {
    const res = await uploadAvatar(file);
    store.patchUser({ avatar: res.data.avatar });
    t('头像已更新');
  } catch (err) {
    t(err.message || '上传失败');
  } finally {
    avatarBusy.value = false;
    e.target.value = '';
  }
}

function grad(c) {
  return `linear-gradient(135deg, ${c.c1 || '#6366f1'}, ${c.c2 || '#4f46e5'})`
}
function fmtDate(s) {
  if (!s) return '—'
  const d = new Date(s)
  if (Number.isNaN(d.getTime())) return String(s).slice(0, 10)
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`
}

async function loadProfile() {
  // 优先从 store 拿，若 store 缺失则 fetchMe
  let u = store.user
  if (!u) {
    try { u = await store.fetchMe() } catch (e) { return t(e.message || '加载失败') }
  }
  Object.assign(profile, {
    username: u.username || '',
    name: u.realName || '',
    no: u.studentId || '',
    college: u.college || '',
    phone: u.phone || '',
  })
}

async function loadClubs() {
  try {
    const [j, s] = await Promise.all([myClubs(), mySignups()])
    clubs.value = (j.data || []).map((c) => ({
      ...c,
      color: grad(c),
      myRole: c.myRole || '成员',
      date: fmtDate(c.joinDate),
    }))
    signupCount.value = (s.data || []).length
  } catch (e) {
    t(e.message || '加载我的社团失败')
  }
}

onMounted(async () => {
  await loadProfile()
  await loadClubs()
})

async function quit(c) {
  if (store.isGuest) return t('游客体验模式仅供浏览')
  if (!confirm(`确定要退出「${c.name}」吗？`)) return
  busy.value = true
  try {
    await leaveClub(c.id)
    t('已退出「' + c.name + '」')
    await loadClubs()
  } catch (e) {
    t(e.message || '退出失败')
  } finally {
    busy.value = false
  }
}

async function saveProfile() {
  if (store.isGuest) return t('游客体验模式暂不支持修改资料')
  if (!profile.name) return t('真实姓名不能为空')
  if (profile.phone && !/^1[3-9]\d{9}$/.test(profile.phone)) return t('请输入正确的11位手机号')
  busy.value = true
  try {
    const res = await updateProfile({
      realName: profile.name,
      college: profile.college,
      phone: profile.phone,
    })
    // 同步 Pinia + 对应角色的 localStorage 键
    store.patchUser(res.data)
    t('个人信息已保存')
  } catch (e) {
    t(e.message || '保存失败')
  } finally {
    busy.value = false
  }
}

async function changePwd() {
  if (store.isGuest) return t('游客体验模式暂不支持修改密码')
  if (!pwd.old) return t('请输入原密码')
  if (pwd.new.length < 6) return t('新密码至少 6 位')
  if (pwd.new !== pwd.confirm) return t('两次密码不一致')
  busy.value = true
  try {
    await changePassword({ oldPassword: pwd.old, newPassword: pwd.new })
    pwd.old = pwd.new = pwd.confirm = ''
    t('密码修改成功')
  } catch (e) {
    t(e.message || '修改失败')
  } finally {
    busy.value = false
  }
}

const avatarInitial = computed(() => (profile.name || profile.username || '?')[0])
</script>

<template>
  <div class="page">
    <div class="wrap">
      <aside class="profile-card">
        <div class="big-av">{{ avatarInitial }}</div>
        <h3>{{ profile.name || profile.username }}</h3>
        <div class="no">学号 {{ profile.no || '—' }} · {{ profile.college || '未填写学院' }}</div>
        <div class="p-stats">
          <div><div class="n">{{ clubs.length }}</div><div class="l">我的社团</div></div>
          <div><div class="n">{{ signupCount }}</div><div class="l">参加活动</div></div>
        </div>
        <div class="side-menu">
          <button :class="{ active: tab === 'clubs' }" @click="tab = 'clubs'"><i class="fas fa-building"></i>我的社团</button>
          <button :class="{ active: tab === 'info' }" @click="tab = 'info'"><i class="fas fa-user-pen"></i>修改信息</button>
          <button :class="{ active: tab === 'pwd' }" @click="tab = 'pwd'"><i class="fas fa-key"></i>修改密码</button>
        </div>
      </aside>

      <section class="content">
        <div v-if="store.isGuest" class="mode-note">
          <i class="fas fa-eye"></i>
          当前为游客体验模式，可查看页面效果；资料和密码修改已关闭。
        </div>
        <!-- 我的社团 -->
        <div v-show="tab === 'clubs'">
          <h2>我的社团</h2>
          <div class="club-row" v-for="c in clubs" :key="c.id">
            <div class="ic" :style="{ background: c.color }"><i :class="c.icon"></i></div>
            <div class="g"><h4>{{ c.name }}</h4><div class="r">{{ c.myRole }} · 加入于 {{ c.date }}</div></div>
            <button class="quit" :disabled="busy || store.isGuest" @click="quit(c)">退出</button>
          </div>
          <div v-if="!clubs.length" style="color: #94a3b8; text-align: center; padding: 2rem">
            还没有加入任何社团，去 <RouterLink to="/student/clubs" style="color: #4f46e5">社团列表</RouterLink> 看看吧～
          </div>
        </div>

        <!-- 修改信息 -->
        <div v-show="tab === 'info'">
          <h2>修改个人信息</h2>
          <div class="avatar-upload">
            <div class="avatar-preview" @click="triggerAvatarPicker">
              <img v-if="store.user?.avatar" :src="store.user.avatar" alt="头像" />
              <span v-else>{{ (store.displayName || '?')[0] }}</span>
              <div class="avatar-overlay"><i class="fas fa-camera"></i></div>
            </div>
            <div class="avatar-tip">点击头像上传（jpg/png/gif/webp，≤2MB）</div>
            <input ref="fileInput" type="file" accept="image/jpeg,image/png,image/gif,image/webp" style="display:none" @change="onAvatarFile" />
          </div>
          <div class="form-row"><label>学号（登录账号）</label><input v-model="profile.no" disabled style="color: #94a3b8" /></div>
          <div class="form-row"><label>真实姓名（不可修改）</label><input v-model="profile.name" disabled style="color: #94a3b8" /></div>
          <div class="form-row">
            <label>学院</label>
            <select v-model="profile.college">
              <option value="" disabled>请选择学院</option>
              <option v-for="c in COLLEGES" :key="c" :value="c">{{ c }}</option>
            </select>
          </div>
          <div class="form-row"><label>手机号</label><input v-model="profile.phone" placeholder="11位手机号，如13800138000" maxlength="11" /></div>
          <button class="save" :disabled="busy || store.isGuest" @click="saveProfile">保存修改</button>
        </div>

        <!-- 修改密码 -->
        <div v-show="tab === 'pwd'">
          <h2>修改密码</h2>
          <div class="form-row"><label>原密码</label><input type="password" v-model="pwd.old" placeholder="请输入当前密码" /></div>
          <div class="form-row"><label>新密码</label><input type="password" v-model="pwd.new" placeholder="至少 6 位" /></div>
          <div class="form-row"><label>确认新密码</label><input type="password" v-model="pwd.confirm" placeholder="再次输入新密码" /></div>
          <button class="save" :disabled="busy || store.isGuest" @click="changePwd">确认修改</button>
        </div>
      </section>
    </div>

    <div class="toast-wrap">
      <div class="toast" v-for="x in toasts" :key="x.id">{{ x.msg }}</div>
    </div>
  </div>
</template>

<style scoped>
.page {
  background: #f5f6fb;
  color: #1e293b;
  min-height: calc(100vh - 71px);
}
.wrap {
  max-width: 1120px;
  margin: 0 auto;
  padding: 1.5rem;
  display: grid;
  grid-template-columns: 280px 1fr;
  gap: 1.3rem;
  align-items: start;
}
.profile-card {
  background: #fff;
  border-radius: 18px;
  padding: 2rem 1.5rem;
  text-align: center;
  box-shadow: 0 6px 18px rgba(31, 41, 82, 0.06);
}
.profile-card .big-av {
  width: 84px;
  height: 84px;
  border-radius: 50%;
  background: linear-gradient(135deg, #667eea, #764ba2);
  color: #fff;
  display: flex;
  align-items: center;
  justify-content: center;
  font-size: 2rem;
  font-weight: 800;
  margin: 0 auto 1rem;
}
.profile-card h3 {
  font-size: 1.2rem;
  margin-bottom: 0.2rem;
}
.profile-card .no {
  color: #94a3b8;
  font-size: 0.85rem;
  margin-bottom: 1.2rem;
}
.p-stats {
  display: flex;
  justify-content: space-around;
  padding-top: 1.1rem;
  border-top: 1px solid #f1f5f9;
}
.p-stats .n {
  font-size: 1.3rem;
  font-weight: 800;
  color: #4f46e5;
}
.p-stats .l {
  font-size: 0.78rem;
  color: #94a3b8;
}
.side-menu {
  margin-top: 1.3rem;
  display: flex;
  flex-direction: column;
  gap: 0.4rem;
  text-align: left;
}
.side-menu button {
  display: flex;
  align-items: center;
  gap: 0.7rem;
  padding: 0.8rem 1rem;
  border: none;
  background: none;
  border-radius: 10px;
  cursor: pointer;
  color: #475569;
  font-size: 0.95rem;
}
.side-menu button i {
  width: 1.2rem;
  text-align: center;
  color: #94a3b8;
}
.side-menu button.active {
  background: #eef2ff;
  color: #4f46e5;
  font-weight: 600;
}
.side-menu button.active i {
  color: #4f46e5;
}
.content {
  background: #fff;
  border-radius: 18px;
  padding: 1.6rem 1.8rem;
  box-shadow: 0 6px 18px rgba(31, 41, 82, 0.06);
  min-height: 400px;
}
.content h2 {
  font-size: 1.25rem;
  margin-bottom: 1.3rem;
}
.mode-note {
  display: flex;
  align-items: center;
  gap: 0.55rem;
  margin-bottom: 1.2rem;
  padding: 0.75rem 0.9rem;
  border: 1px solid #fde68a;
  border-radius: 10px;
  background: #fffbeb;
  color: #92400e;
  font-size: 0.84rem;
  line-height: 1.55;
}
.club-row {
  display: flex;
  align-items: center;
  gap: 1rem;
  padding: 1rem;
  border: 1px solid #f1f5f9;
  border-radius: 12px;
  margin-bottom: 0.8rem;
}
.club-row .ic {
  width: 48px;
  height: 48px;
  border-radius: 12px;
  color: #fff;
  display: flex;
  align-items: center;
  justify-content: center;
  font-size: 1.3rem;
}
.club-row .g {
  flex: 1;
}
.club-row h4 {
  font-size: 1rem;
}
.club-row .r {
  font-size: 0.8rem;
  color: #94a3b8;
}
.quit {
  padding: 0.5rem 1.1rem;
  border: 1px solid #fecaca;
  background: #fff;
  color: #dc2626;
  border-radius: 9px;
  cursor: pointer;
  font-size: 0.85rem;
}
.form-row {
  margin-bottom: 1.2rem;
  max-width: 420px;
}
.form-row label {
  display: block;
  font-size: 0.85rem;
  color: #475569;
  margin-bottom: 0.4rem;
  font-weight: 500;
}
.form-row input,
.form-row select {
  width: 100%;
  padding: 0.75rem 1rem;
  border: 1px solid #e2e8f0;
  border-radius: 10px;
  outline: none;
  font-size: 0.92rem;
  background: #f8fafc;
}
.form-row input:focus,
.form-row select:focus {
  border-color: #818cf8;
  background: #fff;
}
.avatar-upload {
  display: flex;
  align-items: center;
  gap: 1.2rem;
  margin-bottom: 1.5rem;
}
.avatar-preview {
  position: relative;
  width: 72px;
  height: 72px;
  border-radius: 50%;
  background: linear-gradient(135deg, #667eea, #764ba2);
  color: #fff;
  display: flex;
  align-items: center;
  justify-content: center;
  font-size: 1.6rem;
  font-weight: 700;
  cursor: pointer;
  overflow: hidden;
  flex-shrink: 0;
}
.avatar-preview img {
  width: 100%;
  height: 100%;
  object-fit: cover;
  border-radius: 50%;
}
.avatar-overlay {
  position: absolute;
  inset: 0;
  background: rgba(0,0,0,0.45);
  display: flex;
  align-items: center;
  justify-content: center;
  opacity: 0;
  transition: opacity 0.2s;
  font-size: 1.3rem;
}
.avatar-preview:hover .avatar-overlay {
  opacity: 1;
}
.avatar-tip {
  font-size: 0.82rem;
  color: #94a3b8;
}
.save {
  padding: 0.7rem 1.8rem;
  border: none;
  border-radius: 10px;
  background: linear-gradient(135deg, #667eea, #764ba2);
  color: #fff;
  font-weight: 600;
  cursor: pointer;
}
.toast-wrap {
  position: fixed;
  top: 1.2rem;
  right: 1.2rem;
  z-index: 99;
  display: flex;
  flex-direction: column;
  gap: 0.5rem;
}
.toast {
  background: #1e293b;
  color: #fff;
  padding: 0.7rem 1.2rem;
  border-radius: 10px;
  font-size: 0.88rem;
  box-shadow: 0 10px 20px rgba(0, 0, 0, 0.2);
  animation: slide 0.3s ease;
}
@keyframes slide {
  from {
    opacity: 0;
    transform: translateX(30px);
  }
  to {
    opacity: 1;
    transform: translateX(0);
  }
}
@media (max-width: 820px) {
  .wrap {
    grid-template-columns: 1fr;
    gap: 1rem;
    padding: 1rem 1rem calc(2rem + env(safe-area-inset-bottom));
  }
  .profile-card {
    display: grid;
    grid-template-columns: 68px minmax(0, 1fr);
    column-gap: 0.9rem;
    align-items: center;
    padding: 1.1rem;
    text-align: left;
  }
  .profile-card .big-av {
    grid-row: 1 / span 2;
    width: 68px;
    height: 68px;
    margin: 0;
    font-size: 1.6rem;
  }
  .profile-card h3 {
    align-self: end;
    font-size: 1.08rem;
  }
  .profile-card .no {
    align-self: start;
    margin-bottom: 0;
    line-height: 1.5;
  }
  .p-stats {
    grid-column: 1 / -1;
    margin-top: 1rem;
    padding-top: 0.9rem;
  }
  .side-menu {
    grid-column: 1 / -1;
    flex-direction: row;
    gap: 0.5rem;
    margin-top: 1rem;
    overflow-x: auto;
    padding-bottom: 0.15rem;
    scrollbar-width: none;
  }
  .side-menu::-webkit-scrollbar {
    display: none;
  }
  .side-menu button {
    min-width: max-content;
    min-height: 42px;
    justify-content: center;
    flex: 1 0 auto;
    padding: 0.65rem 0.8rem;
    background: #f8fafc;
  }
  .content {
    min-height: 320px;
    padding: 1.15rem 1rem;
  }
  .content h2 {
    margin-bottom: 1rem;
  }
  .club-row {
    gap: 0.7rem;
    padding: 0.85rem;
  }
  .club-row .ic {
    width: 44px;
    height: 44px;
  }
  .quit {
    min-height: 40px;
  }
  .form-row {
    max-width: none;
  }
  .form-row input,
  .form-row select {
    min-height: 46px;
  }
  .avatar-upload {
    align-items: flex-start;
  }
  .avatar-tip {
    line-height: 1.6;
  }
  .save {
    width: 100%;
    min-height: 46px;
  }
  .toast-wrap {
    top: auto;
    right: 0.75rem;
    bottom: calc(74px + env(safe-area-inset-bottom));
    left: 0.75rem;
  }
  .toast {
    text-align: center;
  }
}

@media (max-width: 420px) {
  .profile-card {
    grid-template-columns: 58px minmax(0, 1fr);
  }
  .profile-card .big-av {
    width: 58px;
    height: 58px;
  }
  .side-menu button {
    font-size: 0.86rem;
  }
  .club-row {
    flex-wrap: wrap;
  }
  .club-row .g {
    flex-basis: calc(100% - 54px);
  }
  .club-row .quit {
    width: 100%;
    margin-left: 54px;
    width: calc(100% - 54px);
  }
}
</style>
