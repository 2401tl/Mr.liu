import service, { get, post, del, put } from './request'

// 我的社团
export const myClubs = () => get('/me/clubs')
export const leaveClub = (id: number | string) => del(`/me/clubs/${id}/leave`)
export const applyClub = (id: number | string) => post(`/me/clubs/${id}/apply`)

// 我的申请
export const myApplications = () => get('/me/applications')
export const cancelApplication = (id: number | string) =>
  del(`/me/applications/${id}`)

// 我的活动报名
export const mySignups = () => get('/me/signups')
export const signupActivity = (id: number | string) =>
  post(`/me/activities/${id}/signup`)
export const cancelSignup = (id: number | string) =>
  del(`/me/activities/${id}/signup`)

// 资料
export const updateProfile = (payload: Record<string, any>) =>
  put('/me/profile', payload)
export const changePassword = (payload: {
  oldPassword: string
  newPassword: string
}) => put('/me/password', payload)

// 头像上传
export const uploadAvatar = (file: File) => {
  const fd = new FormData()
  fd.append('avatar', file)
  return service.post('/me/avatar', fd, {
    headers: { 'Content-Type': 'multipart/form-data' },
  })
}
