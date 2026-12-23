import apiClient from './apiClient'

const unwrap = (response) => response?.data?.data ?? response?.data

export async function getDashboardOverview() {
  return unwrap(await apiClient.get('/api/v1/admin/dashboard/overview'))
}

export async function getAdmissionDashboard() {
  return unwrap(await apiClient.get('/api/v1/admin/dashboard/admission'))
}

export async function getCandidateDashboard() {
  return unwrap(await apiClient.get('/api/v1/admin/dashboard/candidates'))
}

export async function getSystemHealth() {
  return unwrap(await apiClient.get('/api/v1/system/health-detail'))
}

export async function getNotifications() {
  const data = unwrap(await apiClient.get('/api/v1/notifications'))
  return Array.isArray(data) ? data : []
}

export async function getUnreadCount() {
  const data = unwrap(await apiClient.get('/api/v1/notifications/unread-count'))
  return Number(data?.count ?? data ?? 0)
}

export async function markNotificationRead(id) {
  return unwrap(await apiClient.patch(`/api/v1/notifications/${id}/read`))
}

export async function markAllNotificationsRead() {
  return unwrap(await apiClient.patch('/api/v1/notifications/read-all'))
}
