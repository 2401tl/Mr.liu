<script setup>
import { ref, computed, onMounted } from 'vue'
import { useUserStore } from '../../stores/user'
import { listActivities } from '../../api/activity'
import { signupActivity, cancelSignup, myClubs } from '../../api/me'

const store = useUserStore()
const st = ref('全部')
const states = ['全部', '报名中', '进行中', '未开始', '已结束']
const toasts = ref([])
let tid = 0

const acts = ref([])
const loading = ref(true)
const errorMsg = ref('')
const joinedClubIds = ref(new Set())

async function load() {
  loading.value = true
  errorMsg.value = ''
  try {
    const [listRes, clubsRes] = await Promise.all([listActivities(), myClubs()])
    acts.value = listRes.data || []
    joinedClubIds.value = new Set((clubsRes.data || []).map((c) => Number(c.id)))
  } catch (e) {
    errorMsg.value = e.message || '加载活动失败'
  } finally {
    loading.value = false
  }
}
onMounted(load)

const filtered = computed(() =>
  st.value === '全部' ? acts.value : acts.value.filter((a) => a.status === st.value),
)

// 后端 statusClass 是 open/new/upcoming/over，前端 CSS 用 signup/ongoing/upcoming/ended
function tagKey(cls) {
  return { open: 'signup', new: 'ongoing', upcoming: 'upcoming', over: 'ended' }[cls] || 'signup'
}

async function signup(a) {
  if (store.isGuest) return t('游客体验模式仅供浏览，请登录后再报名')
  if (a.signupStatus === '已通过') {
    try {
      await cancelSignup(a.id)
      a.signed = false
      a.signupStatus = null
      a.signedCount = Math.max(a.signedCount - 1, 0)
      t('已取消报名「' + a.title + '」')
    } catch (e) {
      t(e.message || '取消失败')
    }
    return
  }
  if (a.status !== '报名中') return
  if (a.signedCount >= a.limit) return t('报名人数已满')
  if (!joinedClubIds.value.has(Number(a.clubId))) {
    return t(`请先加入「${a.clubName}」后再报名`)
  }
  try {
    await signupActivity(a.id)
    a.signed = true
    a.signupStatus = '待审批'
    t('已提交报名，等待审批')
  } catch (e) {
    t(e.message || '报名失败')
  }
}

function t(msg) {
  const id = ++tid
  toasts.value.push({ id, msg })
  setTimeout(() => (toasts.value = toasts.value.filter((x) => x.id !== id)), 2000)
}
</script>

<template>
  <div class="page">
    <section class="hero">
      <h2>校园活动</h2>
      <p>全校社团活动一览，选择感兴趣的活动立即报名。</p>
    </section>

    <div class="wrap">
      <div class="cats">
        <button v-for="s in states" :key="s" class="chip" :class="{ active: st === s }" @click="st = s">
          {{ s }}
        </button>
      </div>

      <div v-if="loading" class="empty">正在加载活动…</div>
      <div v-else-if="errorMsg" class="empty" style="color:#dc2626">{{ errorMsg }}</div>

      <div v-else class="list">
        <div class="item" v-for="a in filtered" :key="a.id">
          <div class="date-badge">
            <div class="d">{{ a.day }}</div>
            <div class="m">{{ a.month }}月</div>
          </div>
          <div class="info">
            <div class="top">
              <h3>{{ a.title }}</h3>
              <span class="club">{{ a.clubName }}</span>
            </div>
            <div class="desc">{{ a.desc }}</div>
            <div class="meta">
              <span><i class="fas fa-location-dot"></i> {{ a.place }}</span>
              <span><i class="fas fa-user-group"></i> {{ a.signedCount }}/{{ a.limit }} 人已报名</span>
            </div>
          </div>
          <div class="right">
            <span class="tag" :class="tagKey(a.statusClass)">{{ a.status }}</span><br />
            <button
              class="signup"
              :class="{ done: a.signupStatus === '已通过', pending: a.signupStatus === '待审批', rejected: a.signupStatus === '已驳回' }"
              :disabled="store.isGuest || a.signupStatus === '待审批' || (!a.signed && a.status !== '报名中')"
              @click="signup(a)"
            >
              {{ store.isGuest ? '游客浏览' : a.signupStatus === '已通过' ? '已通过 · 取消' : a.signupStatus === '待审批' ? '待审批' : a.signupStatus === '已驳回' ? '已驳回 · 重新报名' : a.status === '报名中' ? '报名' : a.status }}
            </button>
          </div>
        </div>
        <div v-if="!filtered.length" class="empty">该状态下暂无活动</div>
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
  padding: 1rem 1.5rem 3rem;
}
.cats {
  display: flex;
  gap: 0.6rem;
  flex-wrap: wrap;
  margin-bottom: 1.4rem;
}
.chip {
  padding: 0.5rem 1.1rem;
  border-radius: 999px;
  border: 1px solid #e2e8f0;
  background: #fff;
  color: #64748b;
  cursor: pointer;
  font-size: 0.88rem;
}
.chip.active {
  background: #4f46e5;
  color: #fff;
  border-color: #4f46e5;
}
.list {
  display: flex;
  flex-direction: column;
  gap: 1.1rem;
}
.item {
  background: #fff;
  border-radius: 16px;
  padding: 1.2rem 1.3rem;
  display: flex;
  gap: 1.2rem;
  align-items: center;
  box-shadow: 0 6px 18px rgba(31, 41, 82, 0.06);
  transition: transform 0.2s;
}
.item:hover {
  transform: translateX(4px);
}
.date-badge {
  width: 72px;
  height: 72px;
  border-radius: 14px;
  background: linear-gradient(135deg, #667eea, #764ba2);
  color: #fff;
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  flex-shrink: 0;
}
.date-badge .d {
  font-size: 1.7rem;
  font-weight: 800;
  line-height: 1;
}
.date-badge .m {
  font-size: 0.78rem;
  opacity: 0.9;
  margin-top: 0.2rem;
}
.item .info {
  flex: 1;
  min-width: 0;
}
.item .info .top {
  display: flex;
  align-items: center;
  gap: 0.7rem;
  margin-bottom: 0.3rem;
}
.item h3 {
  font-size: 1.15rem;
}
.item .club {
  font-size: 0.82rem;
  color: #4f46e5;
  background: #eef2ff;
  padding: 0.15rem 0.6rem;
  border-radius: 6px;
}
.item .desc {
  font-size: 0.88rem;
  color: #64748b;
  margin-bottom: 0.5rem;
}
.item .meta {
  font-size: 0.82rem;
  color: #94a3b8;
  display: flex;
  gap: 1.2rem;
  flex-wrap: wrap;
}
.item .right {
  text-align: center;
  flex-shrink: 0;
}
.tag {
  display: inline-block;
  padding: 0.25rem 0.7rem;
  border-radius: 999px;
  font-size: 0.76rem;
  font-weight: 600;
  margin-bottom: 0.6rem;
}
.tag.signup {
  background: #dbeafe;
  color: #2563eb;
}
.tag.ongoing {
  background: #dcfce7;
  color: #16a34a;
}
.tag.upcoming {
  background: #fef3c7;
  color: #d97706;
}
.tag.ended {
  background: #e2e8f0;
  color: #64748b;
}
.signup {
  padding: 0.55rem 1.4rem;
  border: none;
  border-radius: 10px;
  background: linear-gradient(135deg, #667eea, #764ba2);
  color: #fff;
  font-weight: 600;
  cursor: pointer;
}
.signup.done {
  background: #dcfce7;
  color: #16a34a;
}
.signup.pending {
  background: #fef3c7;
  color: #d97706;
}
.signup.rejected {
  background: #fee2e2;
  color: #dc2626;
}
.signup:disabled {
  background: #f1f5f9;
  color: #cbd5e1;
  cursor: not-allowed;
}
.empty {
  text-align: center;
  color: #94a3b8;
  padding: 3rem;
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
    padding: 0.85rem 1rem calc(2rem + env(safe-area-inset-bottom));
  }
  .cats {
    flex-wrap: nowrap;
    overflow-x: auto;
    padding-bottom: 0.2rem;
    scrollbar-width: none;
  }
  .cats::-webkit-scrollbar {
    display: none;
  }
  .chip {
    min-height: 40px;
    flex: 0 0 auto;
    white-space: nowrap;
  }
  .item {
    display: grid;
    grid-template-columns: 58px minmax(0, 1fr);
    gap: 0.85rem;
    align-items: start;
    padding: 1rem;
    border-radius: 14px;
  }
  .item:hover {
    transform: none;
  }
  .date-badge {
    width: 58px;
    height: 58px;
    border-radius: 13px;
  }
  .date-badge .d {
    font-size: 1.4rem;
  }
  .date-badge .m {
    font-size: 0.7rem;
  }
  .item .info .top {
    flex-wrap: wrap;
    gap: 0.35rem;
    margin-bottom: 0.4rem;
  }
  .item h3 {
    width: 100%;
    font-size: 1.02rem;
    line-height: 1.4;
  }
  .item .club {
    font-size: 0.74rem;
  }
  .item .desc {
    font-size: 0.84rem;
    line-height: 1.55;
  }
  .item .meta {
    gap: 0.45rem 0.85rem;
    line-height: 1.5;
  }
  .item .right {
    grid-column: 1 / -1;
    display: flex;
    align-items: center;
    justify-content: space-between;
    gap: 0.8rem;
    padding-top: 0.8rem;
    border-top: 1px dashed #e2e8f0;
    text-align: left;
  }
  .tag {
    margin-bottom: 0;
  }
  .signup {
    min-width: 108px;
    min-height: 42px;
    padding: 0.5rem 0.9rem;
  }
  .empty {
    padding: 2rem 1rem;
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
