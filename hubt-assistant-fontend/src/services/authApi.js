import apiClient from './apiClient'

const unwrap = (response) => response?.data?.data ?? response?.data

export async function loginApi(email, password) {
  return unwrap(await apiClient.post('/api/v1/auth/login', { email, password }))
}

export async function currentUserApi() {
  return unwrap(await apiClient.get('/api/v1/auth/me'))
}

export async function logoutApi(refreshToken) {
  if (!refreshToken) return
  return unwrap(await apiClient.post('/api/v1/auth/logout', { refreshToken }))
}

export async function forgotPasswordApi(email) {
  return unwrap(await apiClient.post('/api/v1/auth/forgot-password', { email }, { timeout: 45000 }))
}

export async function registerApi(fullName, email, password, role = 'CANDIDATE', phone = '', relationship = '') {
  const payload = { fullName, email, password, role }
  if (phone && phone.trim()) payload.phone = phone.trim()
  if (role === 'PARENT' && relationship) payload.relationship = relationship
  return unwrap(await apiClient.post('/api/v1/auth/register', payload))
}
export async function verifyResetOtpApi(email, otp) {
  return unwrap(await apiClient.post('/api/v1/auth/verify-reset-otp', { email, otp }))
}
export async function resetPasswordApi(token, newPassword, confirmPassword) {
  return unwrap(await apiClient.post('/api/v1/auth/reset-password', { token, newPassword, confirmPassword }))
}
