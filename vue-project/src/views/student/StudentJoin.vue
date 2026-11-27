<script setup>
import { ref, computed, onMounted } from 'vue'
import { RouterLink } from 'vue-router'
import { useUserStore } from '../../stores/user'
import { listClubs } from '../../api/club'
import {
  myClubs,
  myApplications,
  applyClub,
  cancelApplication,
  leaveClub,
} from '../../api/me'

const store = useUserStore()
const toasts = ref([])
let tid = 0
function t(msg) {
  const id = ++tid
  toasts.value.push({ id, msg })
  setTimeout(() => (toasts.value = toasts.value.filter((x) => x.id !== id)), 2200)
}

const joined = ref([])
const apps = ref([])
const recommends = ref([])
const loading = ref(true)
const busy = ref(false)

function grad(c) {
  return `linear-gradient(135deg, ${c.c1 || '#6366f1'}, ${c.c2 || '#4f46e5'})`
}
function fmtDate(s) {
  if (!s) return ''
  const d = new Date(s)
  if (Number.isNaN(d.getTime())) return String(s).slice(0, 10)
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`
}

async function load() {
  loading.value = true
  try {
    const [j, a, all] = await Promise.all([myClubs(), myApplications(), listClubs()])
    joined.value = (j.data || []).map((c) => ({ ...c, color: grad(c), date: fmtDate(c.joinDate) }))
    apps.value = (a.data || []).map((x) => ({
      id: x.id,
      clubId: x.clubId,
      name: x.clubName,
      icon: x.icon,
      color: grad(x),
      status: x.status,
      reason: x.reason,
      date: fmtDate(x.applyTime),
    }))
    const joinedIds = new Set(joined.value.map((c) => c.id))
    const pendingIds = new Set(
      apps.value.filter((x) => x.status === '审核中' || x.status === '已通过').map((x) => x.clubId),
    )
    recommends.value = (all.data || [])
      .filter((c) => !joinedIds.has(c.id) && !pendingIds.has(c.id))
      .slice(0, 6)
      .map((c) => ({ ...c, color: grad(c) }))
  } catch (e) {
    t(e.message || '加载失败')
  } finally {
    loading.value = false
  }
}
onMounted(load)

function badgeClass(s) {
  return s === '审核中' ? 'pending' : s === '已通过' ? 'pass' : 'reject'
}

async function quit(c) {
  if (store.isGuest) return t('游客体验模式仅供浏览')
  if (!confirm(`确定要退出「${c.name}」吗？`)) return
  busy.value = true
  try {
    await leaveClub(c.id)
    t('已退出「' + c.name + '」')
    await load()
  } catch (e) {
    t(e.message || '退出失败')
  } finally {
    busy.value = false
  }
}

async function cancel(a) {
  if (store.isGuest) return t('游客体验模式仅供浏览')
  busy.value = true
  try {
    await cancelApplication(a.id)
    t('已撤销「' + a.name + '」的申请')
    await load()
  } catch (e) {
    t(e.message || '撤销失败')
  } finally {
    busy.value = false
  }
}

async function apply(r) {
  if (store.isGuest) return t('游客体验模式仅供浏览，请登录后再申请入团')
  if (!r.recruit) return t('该社团暂未开放招新')
  busy.value = true
  try {
    await applyClub(r.id)
    t('已提交「' + r.name + '」的入团申请')
    await load()
  } catch (e) {
    t(e.message || '申请失败')
  } finally {
    busy.value = false
  }
}
</script>

<template>
  <div class="page">
    <section class="hero">
      <h2>我的入团 / 退团管理</h2>
      <p>查看已加入的社团并随时退出，跟踪入团申请进度，或申请加入更多感兴趣的社团。</p>
    </section>

    <div class="wrap">
      <!-- 已加入的社团 -->
      <div class="panel">
        <h3>
          <span class="pi"><i class="fas fa-user-check"></i></span>我已加入的社团
          <span class="cnt">共 {{ joined.length }} 个</span>
        </h3>
        <div v-if="loading" class="empty">正在加载…</div>
        <template v-else>
          <div class="row" v-for="c in joined" :key="c.id">
            <div class="ic" :style="{ background: c.color }"><i :class="c.icon"></i></div>
            <div class="g">
              <h4>{{ c.name }}</h4>
              <div class="r">职务 <b>{{ c.myRole }}</b> · 加入于 {{ c.date || '—' }}</div>
            </div>
            <button class="quit" :disabled="busy || store.isGuest" @click="quit(c)">
              <i class="fas fa-right-from-bracket"></i> 退出社团
            </button>
          </div>
          <div v-if="!joined.length" class="empty">
            还没有加入任何社团，去 <RouterLink to="/student/clubs">社团浏览</RouterLink> 看看吧～
          </div>
        </template>
      </div>

      <!-- 入团申请记录 -->
      <div class="panel">
        <h3>
          <span class="pi"><i class="fas fa-file-circle-check"></i></span>入团申请记录
          <span class="cnt">共 {{ apps.length }} 条</span>
        </h3>
        <div class="row" v-for="a in apps" :key="a.id">
          <div class="ic" :style="{ background: a.color }"><i :class="a.icon"></i></div>
          <div class="g">
            <h4>{{ a.name }}</h4>
            <div class="r">申请于 {{ a.date }}<span v-if="a.reason"> · {{ a.reason }}</span></div>
          </div>
          <span class="badge" :class="badgeClass(a.status)">{{ a.status }}</span>
          <button v-if="a.status === '审核中'" class="cancel" :disabled="busy || store.isGuest" @click="cancel(a)">撤销申请</button>
        </div>
        <div v-if="!loading && !apps.length" class="empty">暂无入团申请记录。</div>
      </div>

      <!-- 推荐加入 -->
      <div class="panel">
        <h3>
          <span class="pi"><i class="fas fa-compass"></i></span>发现更多社团
          <span class="cnt">可选择 {{ recommends.length }} 个</span>
        </h3>
        <div class="grid">
          <div class="card" v-for="r in recommends" :key="r.id">
            <div
              class="cover"
              :class="{ 'has-img': r.cover }"
              :style="
                r.cover
                  ? { backgroundImage: 'linear-gradient(rgba(0,0,0,0.10),rgba(0,0,0,0.30)), url(' + r.cover + ')' }
                  : { background: r.color }
              "
            ><i :class="r.icon" v-if="!r.cover"></i></div>
            <div class="body">
              <span class="cat">{{ r.category }}</span>
              <h4>{{ r.name }}</h4>
              <div class="m"><i class="fas fa-user-group"></i> {{ r.memberCount }} 名成员</div>
              <button class="apply" :disabled="!r.recruit || busy || store.isGuest" @click="apply(r)">
                {{ store.isGuest ? '游客只读' : r.recruit ? '申请加入' : '暂未招新' }}
              </button>
            </div>
          </div>
          <div v-if="!loading && !recommends.length" class="empty" style="grid-column: 1 / -1">
            太棒了，你已申请或加入了所有社团！
          </div>
        </div>
      </div>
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
.hero {
  max-width: 1120px;
  margin: 0 auto;
  padding: 2rem 1.5rem 0.5rem;
}
.hero h2 {
  font-size: 1.5rem;
  margin-bottom: 0.4rem;
}
.hero p {
  color: #64748b;
}
.wrap {
  max-width: 1120px;
  margin: 0 auto;
  padding: 1.2rem 1.5rem 3rem;
  display: flex;
  flex-direction: column;
  gap: 1.6rem;
}
.panel {
  background: #fff;
  border-radius: 18px;
  padding: 1.4rem 1.6rem 1.6rem;
  box-shadow: 0 6px 18px rgba(31, 41, 82, 0.06);
}
.panel > h3 {
  font-size: 1.15rem;
  display: flex;
  align-items: center;
  gap: 0.6rem;
  margin-bottom: 1.1rem;
}
.panel > h3 .pi {
  width: 30px;
  height: 30px;
  border-radius: 9px;
  background: #eef2ff;
  color: #4f46e5;
  display: flex;
  align-items: center;
  justify-content: center;
  font-size: 0.9rem;
}
.panel > h3 .cnt {
  margin-left: auto;
  font-size: 0.82rem;
  font-weight: 500;
  color: #94a3b8;
}
.row {
  display: flex;
  align-items: center;
  gap: 1rem;
  padding: 1rem;
  border: 1px solid #f1f5f9;
  border-radius: 14px;
  margin-bottom: 0.8rem;
  transition: 0.2s;
}
.row:last-child {
  margin-bottom: 0;
}
.row:hover {
  border-color: #e0e7ff;
  box-shadow: 0 6px 16px rgba(31, 41, 82, 0.05);
}
.row .ic {
  width: 48px;
  height: 48px;
  border-radius: 12px;
  color: #fff;
  display: flex;
  align-items: center;
  justify-content: center;
  font-size: 1.3rem;
  flex-shrink: 0;
}
.row .g {
  flex: 1;
  min-width: 0;
}
.row h4 {
  font-size: 1rem;
  margin-bottom: 0.15rem;
}
.row .r {
  font-size: 0.82rem;
  color: #94a3b8;
}
.row .r b {
  color: #64748b;
  font-weight: 600;
}
.quit {
  padding: 0.5rem 1.15rem;
  border: 1px solid #fecaca;
  background: #fff;
  color: #dc2626;
  border-radius: 9px;
  cursor: pointer;
  font-size: 0.85rem;
  font-weight: 500;
  white-space: nowrap;
}
.quit:hover {
  background: #fef2f2;
}
.badge {
  padding: 0.35rem 0.8rem;
  border-radius: 999px;
  font-size: 0.78rem;
  font-weight: 600;
  white-space: nowrap;
}
.badge.pending {
  background: #fef3c7;
  color: #b45309;
}
.badge.pass {
  background: #dcfce7;
  color: #15803d;
}
.badge.reject {
  background: #fee2e2;
  color: #b91c1c;
}
.cancel {
  padding: 0.5rem 1rem;
  border: 1px solid #e2e8f0;
  background: #fff;
  color: #64748b;
  border-radius: 9px;
  cursor: pointer;
  font-size: 0.82rem;
  white-space: nowrap;
}
.cancel:hover {
  background: #f8fafc;
  color: #dc2626;
  border-color: #fecaca;
}
.grid {
  display: grid;
  grid-template-columns: repeat(3, 1fr);
  gap: 1.1rem;
}
.card {
  border: 1px solid #f1f5f9;
  border-radius: 16px;
  overflow: hidden;
  transition: transform 0.2s, box-shadow 0.2s;
}
.card:hover {
  transform: translateY(-4px);
  box-shadow: 0 14px 28px rgba(31, 41, 82, 0.1);
}
.card .cover {
  height: 130px;
  display: flex;
  align-items: center;
  justify-content: center;
  color: #fff;
  font-size: 2rem;
}
.card .cover.has-img {
  background-size: cover;
  background-position: center;
  background-repeat: no-repeat;
}
.card .body {
  padding: 0.9rem 1rem 1.1rem;
}
.card h4 {
  font-size: 1rem;
  margin-bottom: 0.35rem;
}
.card .cat {
  display: inline-block;
  font-size: 0.72rem;
  color: #4f46e5;
  background: #eef2ff;
  padding: 0.15rem 0.55rem;
  border-radius: 6px;
  margin-bottom: 0.5rem;
}
.card .m {
  font-size: 0.8rem;
  color: #94a3b8;
  margin-bottom: 0.8rem;
}
.apply {
  width: 100%;
  padding: 0.55rem;
  border: none;
  border-radius: 9px;
  font-size: 0.85rem;
  cursor: pointer;
  background: linear-gradient(135deg, #667eea, #764ba2);
  color: #fff;
  font-weight: 600;
}
.apply:disabled {
  background: #e2e8f0;
  color: #64748b;
  cursor: default;
}
.empty {
  color: #94a3b8;
  text-align: center;
  padding: 2rem;
  font-size: 0.9rem;
}
.empty a {
  color: #4f46e5;
  text-decoration: none;
}
button:disabled {
  opacity: 0.6;
  cursor: not-allowed;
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
@media (max-width: 900px) {
  .grid {
    grid-template-columns: repeat(2, 1fr);
  }
}
@media (max-width: 600px) {
  .hero {
    padding: 1.35rem 1rem 0.4rem;
  }
  .hero h2 {
    font-size: 1.4rem;
  }
  .hero p {
    font-size: 0.9rem;
    line-height: 1.65;
  }
  .wrap {
    gap: 1rem;
    padding: 0.85rem 1rem calc(2rem + env(safe-area-inset-bottom));
  }
  .panel {
    padding: 1rem;
    border-radius: 15px;
  }
  .panel > h3 {
    flex-wrap: wrap;
    gap: 0.45rem;
    margin-bottom: 0.9rem;
    font-size: 1.05rem;
  }
  .panel > h3 .cnt {
    font-size: 0.76rem;
  }
  .row {
    display: grid;
    grid-template-columns: 46px minmax(0, 1fr);
    gap: 0.7rem;
    align-items: center;
    padding: 0.85rem;
  }
  .row:hover {
    box-shadow: none;
  }
  .row .ic {
    width: 46px;
    height: 46px;
  }
  .row h4 {
    font-size: 0.96rem;
  }
  .row .r {
    line-height: 1.55;
  }
  .badge {
    grid-column: 1 / -1;
    justify-self: start;
    margin-top: 0.15rem;
  }
  .quit,
  .cancel {
    grid-column: 1 / -1;
    width: 100%;
    min-height: 42px;
    margin-top: 0.15rem;
  }
  .grid {
    grid-template-columns: 1fr;
    gap: 0.9rem;
  }
  .card:hover {
    transform: none;
    box-shadow: none;
  }
  .card .cover {
    height: 140px;
  }
  .apply {
    min-height: 42px;
  }
  .empty {
    padding: 1.5rem 0.75rem;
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
</style>
