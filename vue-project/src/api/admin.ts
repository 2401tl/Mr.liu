// 管理端接口封装
import service, { get, post, put, del } from './request'

// 数据概览
export const getDashboard = (range = '近半年') =>
  get('/admin/dashboard', { range })

// 用户
export const listUsers = (params: Record<string, any> = {}) =>
  get('/admin/users', params)
export const setUserStatus = (id: number | string, enabled: boolean) =>
  put(`/admin/users/${id}/status`, { enabled })
export const deleteUser = (id: number | string) => del(`/admin/users/${id}`)

// 社团
export const listClubsAdmin = () => get('/admin/clubs')
export const createClub = (payload: Record<string, any>) =>
  post('/admin/clubs', payload)
export const deleteClub = (id: number | string) => del(`/admin/clubs/${id}`)
// 社团封面上传
export const uploadClubCover = (file: File) => {
  const fd = new FormData()
  fd.append('image', file)
  return service.post('/admin/upload/cover', fd, {
    headers: { 'Content-Type': 'multipart/form-data' },
  })
}

// 入团申请审批
export const listApplications = (status?: string) =>
  get('/admin/applications', status ? { status } : {})
export const reviewApplication = (
  id: number | string,
  action: 'approve' | 'reject',
  reason?: string
) => post(`/admin/applications/${id}/review`, { action, reason })

// 活动
export const listActivitiesAdmin = (params: Record<string, any> = {}) =>
  get('/admin/activities', params)
export const createActivity = (payload: Record<string, any>) =>
  post('/admin/activities', payload)
export const getActivityDetail = (id: number | string) =>
  get(`/admin/activities/${id}`)
export const deleteActivity = (id: number | string) =>
  del(`/admin/activities/${id}`)
export const reviewSignup = (
  id: number | string,
  action: 'approve' | 'reject'
) => post(`/admin/signups/${id}/review`, { action })
