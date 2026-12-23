const ACCESS_KEY = 'hubt_access_token'
const REFRESH_KEY = 'hubt_refresh_token'
const USER_KEY = 'hubt_auth_user'
const STORAGE_MODE_KEY = 'hubt_storage_mode'

function targetStorage(mode) {
  return mode === 'session' ? sessionStorage : localStorage
}

export function saveSession({ accessToken, refreshToken, user }, remember = true) {
  clearSession()
  const mode = remember ? 'local' : 'session'
  const storage = targetStorage(mode)
  storage.setItem(ACCESS_KEY, accessToken)
  if (refreshToken) storage.setItem(REFRESH_KEY, refreshToken)
  if (user) storage.setItem(USER_KEY, JSON.stringify(user))
  localStorage.setItem(STORAGE_MODE_KEY, mode)
}

export function updateTokens({ accessToken, refreshToken }) {
  const mode = localStorage.getItem(STORAGE_MODE_KEY) || (sessionStorage.getItem(ACCESS_KEY) ? 'session' : 'local')
  const storage = targetStorage(mode)
  if (accessToken) storage.setItem(ACCESS_KEY, accessToken)
  if (refreshToken) storage.setItem(REFRESH_KEY, refreshToken)
}

export function updateStoredUser(user) {
  const mode = localStorage.getItem(STORAGE_MODE_KEY) || (sessionStorage.getItem(ACCESS_KEY) ? 'session' : 'local')
  targetStorage(mode).setItem(USER_KEY, JSON.stringify(user))
}

export function getAccessToken() {
  return localStorage.getItem(ACCESS_KEY) || sessionStorage.getItem(ACCESS_KEY)
}

export function getRefreshToken() {
  return localStorage.getItem(REFRESH_KEY) || sessionStorage.getItem(REFRESH_KEY)
}

export function getStoredUser() {
  const raw = localStorage.getItem(USER_KEY) || sessionStorage.getItem(USER_KEY)
  if (!raw) return null
  try { return JSON.parse(raw) } catch { return null }
}

export function clearSession() {
  for (const storage of [localStorage, sessionStorage]) {
    storage.removeItem(ACCESS_KEY)
    storage.removeItem(REFRESH_KEY)
    storage.removeItem(USER_KEY)
  }
  localStorage.removeItem(STORAGE_MODE_KEY)
}
