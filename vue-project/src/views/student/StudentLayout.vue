<script setup>
import { ref, onMounted, onBeforeUnmount } from 'vue'
import { RouterView, RouterLink, useRoute, useRouter } from 'vue-router'
import { useUserStore } from '../../stores/user'

const route = useRoute()
const router = useRouter()
const store = useUserStore()

function isActive(name) {
  return route.name === name
}

function isClubSection() {
  return route.name === 'student-clubs' || route.name === 'student-club-detail'
}

const initial = () => (store.displayName || '?')[0]

const menuOpen = ref(false)
const menuRef = ref(null)
const avatarRef = ref(null)

function toggleMenu() {
  menuOpen.value = !menuOpen.value
}

function closeMenu(e) {
  if (
    menuRef.value && !menuRef.value.contains(e.target) &&
    avatarRef.value && !avatarRef.value.contains(e.target)
  ) {
    menuOpen.value = false
  }
}

onMounted(() => document.addEventListener('click', closeMenu))
onBeforeUnmount(() => document.removeEventListener('click', closeMenu))

function goProfile() {
  menuOpen.value = false
  router.push('/student/profile')
}

function onLogout() {
  menuOpen.value = false
  const message = store.isGuest ? '确定要退出游客体验吗？' : '确定要退出登录吗？'
  if (!confirm(message)) return
  store.logout()
  router.push('/')
}
</script>

<template>
  <div class="student-shell">
    <header class="navbar">
      <div class="inner">
        <div class="logo"><i class="fas fa-people-group"></i>高校社团</div>
        <nav class="nav-links">
          <RouterLink to="/student/clubs" :class="{ active: isClubSection() }">社团浏览</RouterLink>
          <RouterLink to="/student/join" :class="{ active: isActive('student-join') }">入团退团</RouterLink>
          <RouterLink to="/student/activities" :class="{ active: isActive('student-activities') }">活动浏览</RouterLink>
          <RouterLink to="/student/profile" :class="{ active: isActive('student-profile') }">个人中心</RouterLink>
        </nav>
        <div class="me">
          <span v-if="store.isGuest" class="guest-chip">游客</span>
          <div class="avatar-wrap" ref="avatarRef" @click.stop="toggleMenu">
            <div class="avatar">
              <img v-if="store.user?.avatar" :src="store.user.avatar" alt="头像" />
              <template v-else>{{ initial() }}</template>
            </div>
          </div>
          <span class="me-name">{{ store.displayName }}</span>
          <!-- 下拉菜单 -->
          <Transition name="fade">
            <div v-if="menuOpen" class="dropdown" ref="menuRef">
              <div class="dropdown-item" @click="goProfile">
                <i class="fas fa-user"></i><span>个人资料</span>
              </div>
              <div class="dropdown-divider"></div>
              <div class="dropdown-item danger" @click="onLogout">
                <i class="fas fa-right-from-bracket"></i><span>退出登录</span>
              </div>
            </div>
          </Transition>
        </div>
      </div>
    </header>

    <div v-if="store.isGuest" class="guest-banner">
      <div>
        <i class="fas fa-eye"></i>
        <span>游客体验模式：页面数据仅供浏览，入团、报名和资料修改已关闭。</span>
      </div>
      <button type="button" @click="onLogout">退出体验</button>
    </div>

    <RouterView />

    <nav class="mobile-nav" aria-label="学生端主导航">
      <RouterLink to="/student/clubs" :class="{ active: isClubSection() }">
        <i class="fas fa-compass"></i><span>社团</span>
      </RouterLink>
      <RouterLink to="/student/join" :class="{ active: isActive('student-join') }">
        <i class="fas fa-user-plus"></i><span>入团</span>
      </RouterLink>
      <RouterLink to="/student/activities" :class="{ active: isActive('student-activities') }">
        <i class="fas fa-calendar-check"></i><span>活动</span>
      </RouterLink>
      <RouterLink to="/student/profile" :class="{ active: isActive('student-profile') }">
        <i class="fas fa-user"></i><span>我的</span>
      </RouterLink>
    </nav>
  </div>
</template>

<style scoped>
.student-shell {
  min-height: 100vh;
  background: #f5f6fb;
}
.navbar {
  position: sticky;
  top: 0;
  z-index: 30;
  background: #fff;
  box-shadow: 0 2px 10px rgba(31, 41, 82, 0.06);
}
.navbar .inner {
  max-width: 1120px;
  margin: 0 auto;
  display: flex;
  align-items: center;
  justify-content: space-between;
  padding: 0.9rem 1.5rem;
}
.navbar .logo {
  display: flex;
  align-items: center;
  gap: 0.6rem;
  font-weight: 800;
  font-size: 1.15rem;
  color: #4f46e5;
}
.navbar .logo i {
  width: 38px;
  height: 38px;
  border-radius: 10px;
  background: linear-gradient(135deg, #667eea, #764ba2);
  color: #fff;
  display: flex;
  align-items: center;
  justify-content: center;
}
.nav-links {
  display: flex;
  gap: 0.3rem;
}
.nav-links a {
  padding: 0.55rem 1rem;
  border-radius: 10px;
  text-decoration: none;
  color: #475569;
  font-size: 0.95rem;
}
.nav-links a:hover {
  background: #f1f5f9;
}
.nav-links a.active {
  background: #eef2ff;
  color: #4f46e5;
  font-weight: 600;
}
.me {
  position: relative;
  display: flex;
  align-items: center;
  gap: 0.6rem;
}
.guest-chip {
  padding: 0.22rem 0.55rem;
  border-radius: 999px;
  background: #fef3c7;
  color: #b45309;
  font-size: 0.72rem;
  font-weight: 700;
}
.avatar-wrap {
  cursor: pointer;
  border-radius: 50%;
  transition: box-shadow 0.2s;
}
.avatar-wrap:hover {
  box-shadow: 0 0 0 3px rgba(99, 102, 241, 0.25);
}
.me .avatar {
  width: 36px;
  height: 36px;
  border-radius: 50%;
  background: linear-gradient(135deg, #667eea, #764ba2);
  color: #fff;
  display: flex;
  align-items: center;
  justify-content: center;
  font-weight: 700;
  overflow: hidden;
}
.me .avatar img {
  width: 100%;
  height: 100%;
  object-fit: cover;
  border-radius: 50%;
}
.me-name {
  font-size: 0.9rem;
  color: #475569;
}
/* 下拉菜单 */
.dropdown {
  position: absolute;
  top: calc(100% + 10px);
  right: 0;
  min-width: 160px;
  background: #fff;
  border-radius: 12px;
  box-shadow: 0 8px 30px rgba(31, 41, 82, 0.12);
  padding: 0.5rem 0;
  z-index: 100;
}
.dropdown-item {
  display: flex;
  align-items: center;
  gap: 0.75rem;
  padding: 0.65rem 1.2rem;
  font-size: 0.9rem;
  color: #334155;
  cursor: pointer;
  transition: background 0.15s;
}
.dropdown-item:hover {
  background: #f1f5f9;
}
.dropdown-item i {
  width: 18px;
  text-align: center;
  color: #64748b;
}
.dropdown-item.danger {
  color: #dc2626;
}
.dropdown-item.danger i {
  color: #dc2626;
}
.dropdown-item.danger:hover {
  background: #fef2f2;
}
.dropdown-divider {
  height: 1px;
  background: #e2e8f0;
  margin: 0.4rem 0;
}
.mobile-nav {
  display: none;
}
.guest-banner {
  max-width: 1120px;
  margin: 1rem auto 0;
  padding: 0.72rem 1rem;
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 1rem;
  border: 1px solid #fde68a;
  border-radius: 12px;
  background: #fffbeb;
  color: #92400e;
  font-size: 0.85rem;
}
.guest-banner > div {
  display: flex;
  align-items: center;
  gap: 0.55rem;
}
.guest-banner button {
  flex-shrink: 0;
  min-height: 34px;
  padding: 0.35rem 0.8rem;
  border: 1px solid #f59e0b;
  border-radius: 8px;
  background: #fff;
  color: #b45309;
  cursor: pointer;
  font-weight: 600;
}
.guest-banner button:hover {
  background: #fef3c7;
}
/* 过渡动画 */
.fade-enter-active,
.fade-leave-active {
  transition: opacity 0.15s, transform 0.15s;
}
.fade-enter-from,
.fade-leave-to {
  opacity: 0;
  transform: translateY(-6px);
}
@media (max-width: 760px) {
  .student-shell {
    padding-bottom: calc(68px + env(safe-area-inset-bottom));
  }
  .navbar .inner {
    min-height: 60px;
    padding: 0.6rem 1rem;
  }
  .navbar .logo {
    gap: 0.5rem;
    font-size: 1rem;
  }
  .navbar .logo i {
    width: 34px;
    height: 34px;
    border-radius: 9px;
  }
  .nav-links {
    display: none;
  }
  .me-name {
    display: none;
  }
  .guest-banner {
    margin: 0.75rem 0.75rem 0;
    align-items: flex-start;
    line-height: 1.55;
  }
  .guest-banner button {
    min-height: 40px;
  }
  .mobile-nav {
    position: fixed;
    right: 0;
    bottom: 0;
    left: 0;
    z-index: 80;
    display: grid;
    grid-template-columns: repeat(4, 1fr);
    gap: 0.25rem;
    padding: 0.4rem 0.6rem calc(0.4rem + env(safe-area-inset-bottom));
    background: rgba(255, 255, 255, 0.96);
    border-top: 1px solid rgba(148, 163, 184, 0.22);
    box-shadow: 0 -8px 24px rgba(31, 41, 82, 0.08);
    backdrop-filter: blur(14px);
  }
  .mobile-nav a {
    display: flex;
    min-width: 0;
    min-height: 52px;
    flex-direction: column;
    align-items: center;
    justify-content: center;
    gap: 0.15rem;
    border-radius: 12px;
    color: #7c8799;
    text-decoration: none;
    font-size: 0.72rem;
    line-height: 1.2;
  }
  .mobile-nav a i {
    font-size: 1.05rem;
  }
  .mobile-nav a.active {
    color: #4f46e5;
    background: #eef2ff;
    font-weight: 700;
  }
}
</style>
