// 用户认证 Pinia store（按角色分键，管理员 / 学生登录态各自独立，互不覆盖）
import { defineStore } from 'pinia'
import { ref, computed } from 'vue'
import { post, get } from '../api/request'
import {
  type Role,
  ACTIVE_ROLE_KEY,
  readToken,
  readUser,
  writeSession,
  writeUser,
  clearSession,
  readActiveRole,
} from '../utils/authStorage'

export interface UserInfo {
  id: number
  username: string
  realName: string
  studentId?: string | null
  phone?: string | null
  college?: string | null
  avatar?: string | null
  role: 'student' | 'admin'
  guest?: boolean
  [k: string]: any
}

export const useUserStore = defineStore('user', () => {
  // 当前活跃角色（进入哪个分区就是哪个），据此从对应的 localStorage 键恢复登录态
  const activeRole = ref<Role | null>(readActiveRole())
  const token = ref<string>(activeRole.value ? readToken(activeRole.value) : '')
  const user = ref<UserInfo | null>(
    activeRole.value ? readUser<UserInfo>(activeRole.value) : null
  )

  const isLoggedIn = computed(() => !!token.value)
  const isAdmin = computed(() => user.value?.role === 'admin')
  const isStudent = computed(() => user.value?.role === 'student')
  const isGuest = computed(() => !!user.value?.guest)
  const displayName = computed(
    () => user.value?.realName || user.value?.username || ''
  )

  // 切换到某个角色分区（进入 /admin 或 /student 时由路由守卫调用）
  function hydrate(r: Role) {
    activeRole.value = r
    localStorage.setItem(ACTIVE_ROLE_KEY, r)
    token.value = readToken(r)
    user.value = readUser<UserInfo>(r)
  }

  function saveLoginSession(res: any): UserInfo {
    const u = res.data.user as UserInfo
    writeSession(u.role, res.data.token, u)
    activeRole.value = u.role
    token.value = res.data.token
    user.value = u
    return u
  }

  async function login(username: string, password: string): Promise<UserInfo> {
    const res = await post('/auth/login', { username, password })
    // 只写对应角色的键，另一侧登录态保持不变
    return saveLoginSession(res)
  }

  async function guestLogin(): Promise<UserInfo> {
    const res = await post('/auth/guest-login')
    return saveLoginSession(res)
  }

  async function register(payload: Record<string, any>) {
    const res = await post('/auth/register', payload)
    return res.data
  }

  async function fetchMe() {
    const res = await get('/auth/me')
    const u = res.data as UserInfo
    user.value = u
    if (activeRole.value) writeUser(activeRole.value, u)
    return u
  }

  // 局部更新当前用户信息并持久化到对应角色键（改头像 / 资料用）
  function patchUser(partial: Partial<UserInfo>) {
    if (!user.value) return
    user.value = { ...user.value, ...partial }
    if (activeRole.value) writeUser(activeRole.value, user.value)
  }

  function logout() {
    const r = activeRole.value
    if (r) clearSession(r) // 仅清当前角色一侧，另一侧保留
    token.value = ''
    user.value = null
    activeRole.value = null
  }

  return {
    token,
    user,
    activeRole,
    isLoggedIn,
    isAdmin,
    isStudent,
    isGuest,
    displayName,
    hydrate,
    login,
    guestLogin,
    register,
    fetchMe,
    patchUser,
    logout,
  }
})
