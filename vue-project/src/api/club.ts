import { get } from './request'

export const listClubs = (params?: Record<string, any>) => get('/clubs', params)
export const getClub = (id: number | string) => get(`/clubs/${id}`)
