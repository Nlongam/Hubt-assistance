import axios from 'axios'
import { clearSession, getAccessToken, getRefreshToken, getStoredUser, updateStoredUser, updateTokens } from '../utils/storage'

const baseURL = import.meta.env.VITE_API_BASE_URL || ''
const config = { baseURL, timeout: 15000, headers: { 'Content-Type': 'application/json' } }
const apiClient = axios.create(config)
const refreshClient = axios.create(config)
const publicAuthPaths = new Set(['login', 'register', 'forgot-password', 'verify-reset-otp', 'reset-password', 'refresh-token'])
const isPublicAuth = (url = '') => publicAuthPaths.has(url.split('?')[0].split('/').pop()) && url.includes('/api/v1/auth/')
let refreshJob = null
const userId = () => getStoredUser()?.userId ?? getStoredUser()?.id ?? null

apiClient.interceptors.request.use((request) => {
  const token = getAccessToken()
  if (!isPublicAuth(request.url)) {
    request._hubtAuthToken = token
    request._hubtRefreshToken = getRefreshToken()
    request._hubtUserId = userId()
    if (token) request.headers.Authorization = `Bearer ${token}`
    else delete request.headers.Authorization
  }
  return request
})

async function refreshAccessToken() {
  const refreshToken = getRefreshToken()
  if (!refreshToken) throw new Error('NO_REFRESH_TOKEN')
  if (refreshJob?.refreshToken === refreshToken) return refreshJob.promise
  const job = { refreshToken, promise: null }
  refreshJob = job
  job.promise = refreshClient.post('/api/v1/auth/refresh-token', { refreshToken })
    .then((response) => {
      const data = response?.data?.data ?? response?.data
      if (!data?.accessToken) throw new Error('INVALID_REFRESH_RESPONSE')
      // Do not write a refresh response back into a newly signed-in account.
      if (getRefreshToken() !== refreshToken) throw new Error('SESSION_CHANGED')
      updateTokens({ accessToken: data.accessToken, refreshToken: data.refreshToken })
      if (Array.isArray(data.roles)) {
        const current = getStoredUser()
        if (current && (data.userId ?? data.id) === (current.userId ?? current.id)) {
          const updated = { ...current, roles: data.roles }
          updateStoredUser(updated)
          window.dispatchEvent(new CustomEvent('hubt:session-refreshed'))
        }
      }
      return data.accessToken
    })
    .finally(() => { if (refreshJob === job) refreshJob = null })
  return job.promise
}

function expireIfUnchanged(refreshToken, currentUserId) {
  if (getRefreshToken() !== refreshToken || userId() !== currentUserId) return
  clearSession()
  window.dispatchEvent(new CustomEvent('hubt:session-expired'))
}

apiClient.interceptors.response.use(
  (response) => response,
  async (error) => {
    const original = error.config
    const status = error.response?.status
    // 403 means a role/permission refusal: do NOT refresh or log out repeatedly.
    if (status !== 401 || !original || isPublicAuth(original.url)) return Promise.reject(error)
    const currentUserId = userId()
    const activeToken = getAccessToken()
    const activeRefresh = getRefreshToken()
    if (original._hubtUserId !== currentUserId) return Promise.reject(error)
    if (original._retry) {
      if (original._hubtAuthToken === activeToken) expireIfUnchanged(activeRefresh, currentUserId)
      return Promise.reject(error)
    }
    original._retry = true
    try {
      // A parallel request may already have rotated our token; reuse the new token.
      const token = activeToken && original._hubtAuthToken !== activeToken
        ? activeToken : await refreshAccessToken()
      if (userId() !== currentUserId || getAccessToken() !== token) return Promise.reject(error)
      original.headers = original.headers || {}
      original.headers.Authorization = `Bearer ${token}`
      return apiClient(original)
    } catch {
      expireIfUnchanged(activeRefresh, currentUserId)
      return Promise.reject(error)
    }
  },
)
export default apiClient
