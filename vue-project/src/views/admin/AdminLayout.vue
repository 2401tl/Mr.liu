<script setup lang="ts">
import { RouterView, useRouter } from "vue-router";
import { computed } from "vue";
import { useUserStore } from "../../stores/user";

const store = useUserStore();
const router = useRouter();
const displayName = computed(() => store.displayName || "管理员");
const initial = computed(() => (displayName.value || "A").slice(0, 1));

async function logout() {
  if (!confirm("确认退出登录？")) return;
  store.logout();
  router.push("/");
}
</script>

<template>
  <div class="layout">
    <aside class="sidebar">
      <div class="brand">
        <div class="logo"><i class="fas fa-people-group"></i></div>
        <div class="title">高校社团管理</div>
      </div>
      <nav class="nav">
        <RouterLink to="/admin" exact-active-class="active"
          ><i class="fas fa-gauge-high"></i><span>数据概览</span></RouterLink
        >
        <RouterLink to="/admin/users" exact-active-class="active"
          ><i class="fas fa-users"></i><span>用户管理</span></RouterLink
        >
        <RouterLink to="/admin/clubs" exact-active-class="active"
          ><i class="fas fa-building"></i><span>社团管理</span></RouterLink
        >
        <RouterLink to="/admin/activities" exact-active-class="active"
          ><i class="fas fa-calendar-check"></i
          ><span>活动管理</span></RouterLink
        >
      </nav>
      <div class="sidebar-user">
        <div class="avatar">{{ initial }}</div>
        <div class="info">
          <div class="name">{{ displayName }}</div>
          <div class="role">管理员</div>
        </div>
        <button class="logout" @click="logout" title="退出登录">
          <i class="fas fa-right-from-bracket"></i>
        </button>
      </div>
      <div class="sidebar-foot">© 2026 社团管理系统</div>
    </aside>
    <RouterView />
  </div>
</template>

<style scoped>
.layout {
  display: flex;
  min-height: 100vh;
  background: #f0f2f8;
}
.sidebar {
  width: 240px;
  flex-shrink: 0;
  background: linear-gradient(180deg, #667eea 0%, #764ba2 100%);
  color: #fff;
  display: flex;
  flex-direction: column;
  padding: 1.5rem 1rem;
  position: sticky;
  top: 0;
  height: 100vh;
}
.brand {
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: 0.6rem;
  padding-bottom: 1.5rem;
  margin-bottom: 1rem;
  border-bottom: 1px solid rgba(255, 255, 255, 0.18);
}
.brand .logo {
  width: 52px;
  height: 52px;
  border-radius: 14px;
  background: rgba(255, 255, 255, 0.18);
  display: flex;
  align-items: center;
  justify-content: center;
  font-size: 1.6rem;
}
.brand .title {
  font-size: 1.15rem;
  font-weight: 700;
  letter-spacing: 0.5px;
}
.nav {
  display: flex;
  flex-direction: column;
  gap: 0.35rem;
}
.nav a {
  display: flex;
  align-items: center;
  gap: 0.8rem;
  padding: 0.8rem 1rem;
  border-radius: 12px;
  color: rgba(255, 255, 255, 0.82);
  text-decoration: none;
  font-size: 0.95rem;
  transition: all 0.2s;
}
.nav a i {
  width: 1.2rem;
  text-align: center;
}
.nav a:hover {
  background: rgba(255, 255, 255, 0.12);
  color: #fff;
}
.nav a.active {
  background: rgba(255, 255, 255, 0.22);
  color: #fff;
  font-weight: 600;
}
.sidebar-foot {
  font-size: 0.72rem;
  color: rgba(255, 255, 255, 0.55);
  text-align: center;
  padding-top: 0.8rem;
}
.sidebar-user {
  display: flex;
  align-items: center;
  gap: 0.6rem;
  margin-top: auto;
  padding: 0.7rem 0.6rem;
  background: rgba(255, 255, 255, 0.1);
  border-radius: 12px;
}
.sidebar-user .avatar {
  width: 34px;
  height: 34px;
  border-radius: 50%;
  background: rgba(255, 255, 255, 0.28);
  color: #fff;
  display: flex;
  align-items: center;
  justify-content: center;
  font-weight: 700;
  flex-shrink: 0;
}
.sidebar-user .info {
  flex: 1;
  min-width: 0;
}
.sidebar-user .name {
  color: #fff;
  font-size: 0.86rem;
  font-weight: 600;
  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis;
}
.sidebar-user .role {
  color: rgba(255, 255, 255, 0.65);
  font-size: 0.72rem;
}
.sidebar-user .logout {
  width: 30px;
  height: 30px;
  border-radius: 8px;
  border: none;
  background: rgba(255, 255, 255, 0.15);
  color: #fff;
  cursor: pointer;
  transition: background 0.2s;
}
.sidebar-user .logout:hover {
  background: rgba(255, 255, 255, 0.3);
}
@media (max-width: 720px) {
  .sidebar {
    width: 72px;
  }
  .brand .title,
  .nav a span,
  .sidebar-foot,
  .sidebar-user .info {
    display: none;
  }
  .sidebar-user {
    flex-direction: column;
    padding: 0.5rem;
  }
  .nav a {
    justify-content: center;
  }
}
</style>