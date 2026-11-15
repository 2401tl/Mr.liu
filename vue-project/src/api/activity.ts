import { get } from './request'

export const listActivities = (params?: Record<string, any>) =>
  get('/activities', params)
export const getActivity = (id: number | string) => get(`/activities/${id}`)
