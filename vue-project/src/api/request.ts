// axios 请求封装：注入 baseURL + token + 统一错误处理
import axios, { type AxiosRequestConfig } from 'axios'
import {
  roleFromPath,
  readActiveRole,
  readToken,
  clearSession,
} from '../utils/authStorage'

export interface ApiResp<T = any> {
  ok: boolean
  msg?: string
  data?: T
  [k: string]: any
}

const service = axios.create({
  baseURL: '/api',
  timeout: 8000,
  withCredentials: false,
})

// 请求拦截：附带 JWT（按当前分区取对应角色的 token，双端互不干扰）
service.interceptors.request.use((config) => {
  const role = roleFromPath(window.location.pathname) || readActiveRole()
  const token = role ? readToken(role) : ''
  if (token) config.headers.Authorization = `Bearer ${token}`
  return config
})

// 响应拦截：解包 data，统一错误
service.interceptors.response.use(
  (res) => {
    const body = res.data as ApiResp
    if (body && body.ok === false) {
      return Promise.reject(new Error(body.msg || '请求失败'))
    }
    return body as any
  },
  (err) => {
    if (err.response?.status === 401) {
      // 仅清当前请求所属角色的登录态，另一侧保留
      const role = roleFromPath(window.location.pathname) || readActiveRole()
      if (role) clearSession(role)
    }
    const msg =
      err.response?.data?.msg || err.message || '网络异常，请稍后再试'
    return Promise.reject(new Error(msg))
  }
)

export default service

// 便捷命名导出
export const get = (
  url: string,
  params?: Record<string, any>,
  config?: AxiosRequestConfig
): Promise<ApiResp> => service.get(url, { params, ...config })
export const post = (
  url: string,
  data?: any,
  config?: AxiosRequestConfig
): Promise<ApiResp> => service.post(url, data, config)
export const put = (
  url: string,
  data?: any,
  config?: AxiosRequestConfig
): Promise<ApiResp> => service.put(url, data, config)
export const del = (url: string, config?: AxiosRequestConfig): Promise<ApiResp> =>
  service.delete(url, config)
