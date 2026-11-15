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
  if (!confirm('确定要退出登录吗？')) return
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
          <RouterLink to="/student/clubs" :class="{ active: isActive('student-clubs') }">社团浏览</RouterLink>
          <RouterLink to="/student/clubs/1" :class="{ active: isActive('student-club-detail') }">社团详情</RouterLink>
          <RouterLink to="/student/join" :class="{ active: isActive('student-join') }">入团退团</RouterLink>
          <RouterLink to="/student/activities" :class="{ active: isActive('student-activities') }">活动浏览</RouterLink>
          <RouterLink to="/student/profile" :class="{ active: isActive('student-profile') }">个人中心</RouterLink>
        </nav>
        <div class="me">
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

    <RouterView />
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
@media (max-width: 600px) {
  .nav-links {
    display: none;
  }
  .me-name {
    display: none;
  }
}
</style>
