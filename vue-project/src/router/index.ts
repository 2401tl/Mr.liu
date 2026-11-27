import { createRouter, createWebHistory } from 'vue-router'
import { useUserStore } from '../stores/user'
import { roleFromPath, readToken, readUser } from '../utils/authStorage'

const HomeView = () => import('../views/HomeView.vue')
const AdminLayout = () => import('../views/admin/AdminLayout.vue')
const StudentLayout = () => import('../views/student/StudentLayout.vue')

const router = createRouter({
  history: createWebHistory(import.meta.env.BASE_URL),
  routes: [
    { path: '/', name: 'login', component: HomeView },
    {
      path: '/admin',
      component: AdminLayout,
      children: [
        { path: '', name: 'admin-dashboard', component: () => import('../views/admin/AdminDashboard.vue') },
        { path: 'users', name: 'admin-users', component: () => import('../views/admin/AdminUsers.vue') },
        { path: 'clubs', name: 'admin-clubs', component: () => import('../views/admin/AdminClubs.vue') },
        { path: 'activities', name: 'admin-activities', component: () => import('../views/admin/AdminActivities.vue') },
      ],
    },
    {
      path: '/student',
      component: StudentLayout,
      children: [
        { path: '', redirect: { name: 'student-clubs' } },
        { path: 'clubs', name: 'student-clubs', component: () => import('../views/student/StudentClubs.vue') },
        { path: 'clubs/:id', name: 'student-club-detail', component: () => import('../views/student/StudentClubDetail.vue') },
        { path: 'join', name: 'student-join', component: () => import('../views/student/StudentJoin.vue') },
        { path: 'profile', name: 'student-profile', component: () => import('../views/student/StudentProfile.vue') },
        { path: 'activities', name: 'student-activities', component: () => import('../views/student/StudentActivities.vue') },
      ],
    },
    { path: '/:pathMatch(.*)*', redirect: '/' },
  ],
})

// 路由守卫：进入 /admin 或 /student 时切换到对应角色的登录态并校验
// 管理员与学生各自独立保存，互不覆盖
router.beforeEach((to) => {
  const required = roleFromPath(to.path)
  if (required) {
    const store = useUserStore()
    if (store.activeRole !== required) store.hydrate(required)
    const token = readToken(required)
    const raw = readUser<{ role: string } | null>(required)
    if (!token || raw?.role !== required) {
      return { path: '/', query: { redirect: to.fullPath } }
    }
  }
  return true
})

export default router
