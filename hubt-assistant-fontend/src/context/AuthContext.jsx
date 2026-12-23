import { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react'
import { currentUserApi, loginApi, logoutApi } from '../services/authApi'
import { clearSession, getAccessToken, getRefreshToken, getStoredUser, saveSession, updateStoredUser } from '../utils/storage'

const AuthContext = createContext(null)
const SYSTEM_ADMIN_ROLE = 'SYSTEM_ADMIN'

function normalizeRoles(roles = []) {
  return (Array.isArray(roles) ? roles : [roles])
    .filter(Boolean)
    .map((role) => String(role).trim().toUpperCase().replace(/^ROLE_/, ''))
}

function hasSystemAdminRole(roles = []) {
  return normalizeRoles(roles).includes(SYSTEM_ADMIN_ROLE)
}

function normalizeAuthUser(source = {}) {
  return {
    userId: source.userId ?? source.id ?? null,
    fullName: source.fullName ?? source.name ?? source.email ?? 'Người dùng',
    email: source.email ?? '',
    roles: normalizeRoles(Array.isArray(source.roles) ? source.roles : source.role ? [source.role] : []),
  }
}

export function AuthProvider({ children }) {
  const [user, setUser] = useState(() => getStoredUser())
  const [initializing, setInitializing] = useState(Boolean(getAccessToken() || getRefreshToken()))

  const clearAuth = useCallback(() => {
    clearSession()
    setUser(null)
  }, [])

  const hydrate = useCallback(async () => {
    if (!getAccessToken() && !getRefreshToken()) {
      clearAuth()
      setInitializing(false)
      return
    }
    try {
      const me = await currentUserApi()
      const normalized = normalizeAuthUser({ ...getStoredUser(), ...me })
      setUser(normalized)
      updateStoredUser(normalized)
    } catch {
      clearAuth()
    } finally {
      setInitializing(false)
    }
  }, [clearAuth])

  useEffect(() => { hydrate() }, [hydrate])

  useEffect(() => {
    const expired = () => clearAuth()
    const refreshed = () => {
      const stored = getStoredUser()
      if (stored) setUser(normalizeAuthUser(stored))
    }
    window.addEventListener('hubt:session-expired', expired)
    window.addEventListener('hubt:session-refreshed', refreshed)
    return () => {
      window.removeEventListener('hubt:session-expired', expired)
      window.removeEventListener('hubt:session-refreshed', refreshed)
    }
  }, [clearAuth])

  const login = useCallback(async ({ email, password, remember }) => {
    const result = await loginApi(email, password)
    const roles = normalizeRoles(result?.roles ?? [])
    const normalized = normalizeAuthUser({ ...result, roles })
    saveSession({
      accessToken: result.accessToken,
      refreshToken: result.refreshToken,
      user: normalized,
    }, remember)
    setUser(normalized)
    return normalized
  }, [])

  const logout = useCallback(async () => {
    const refreshToken = getRefreshToken()
    try { await logoutApi(refreshToken) } catch { /* best effort */ }
    clearAuth()
  }, [clearAuth])

  const value = useMemo(() => {
    const roles = normalizeRoles(user?.roles)
    const isAdmin = hasSystemAdminRole(roles)
    const isCandidate = roles.includes('CANDIDATE')
    const isParent = roles.includes('PARENT')
    return {
      user,
      initializing,
      isAuthenticated: Boolean(user && getAccessToken()),
      isAdmin,
      isCandidate,
      isParent,
      isPortalUser: isCandidate || isParent,
      accountRole: isParent && !isCandidate ? 'PARENT' : isCandidate ? 'CANDIDATE' : isAdmin ? 'SYSTEM_ADMIN' : 'GUEST',
      login,
      logout,
      refreshUser: hydrate,
    }
  }, [user, initializing, login, logout, hydrate])

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>
}

export function useAuth() {
  const value = useContext(AuthContext)
  if (!value) throw new Error('useAuth must be used inside AuthProvider')
  return value
}
