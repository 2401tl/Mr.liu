// 按角色分键的登录态存取：管理员与学生各自独立，互不覆盖
export type Role = 'admin' | 'student'

const tk = (r: Role) => `club_token_${r}`
const uk = (r: Role) => `club_user_${r}`
export const ACTIVE_ROLE_KEY = 'club_active_role'

export function readToken(r: Role): string {
  return localStorage.getItem(tk(r)) || ''
}

export function readUser<T = any>(r: Role): T | null {
  try {
    return JSON.parse(localStorage.getItem(uk(r)) || 'null')
  } catch {
    return null
  }
}

export function writeSession(r: Role, token: string, user: any) {
  localStorage.setItem(tk(r), token)
  localStorage.setItem(uk(r), JSON.stringify(user))
  localStorage.setItem(ACTIVE_ROLE_KEY, r)
}

export function writeUser(r: Role, user: any) {
  localStorage.setItem(uk(r), JSON.stringify(user))
}

export function clearSession(r: Role) {
  localStorage.removeItem(tk(r))
  localStorage.removeItem(uk(r))
  if (localStorage.getItem(ACTIVE_ROLE_KEY) === r) {
    localStorage.removeItem(ACTIVE_ROLE_KEY)
  }
}

export function roleFromPath(path: string): Role | null {
  if (path.startsWith('/admin')) return 'admin'
  if (path.startsWith('/student')) return 'student'
  return null
}

export function readActiveRole(): Role | null {
  const r = localStorage.getItem(ACTIVE_ROLE_KEY)
  return r === 'admin' || r === 'student' ? r : null
}

export function setActiveRole(r: Role | null) {
  if (r) localStorage.setItem(ACTIVE_ROLE_KEY, r)
  else localStorage.removeItem(ACTIVE_ROLE_KEY)
}
