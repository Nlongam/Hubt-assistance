import apiClient from './apiClient'

const unwrap = (response) =>
  response?.data?.data ??
  response?.data

export async function getAdminAnnouncements() {
  return (
    unwrap(
      await apiClient.get(
        '/api/v1/admin/announcements'
      )
    ) ?? {
      stats: {},
      items: [],
    }
  )
}

export async function createAdminAnnouncement(
  body
) {
  return unwrap(
    await apiClient.post(
      '/api/v1/admin/announcements',
      body
    )
  )
}

export async function updateAdminAnnouncement(
  id,
  body
) {
  return unwrap(
    await apiClient.put(
      `/api/v1/admin/announcements/${id}`,
      body
    )
  )
}

export async function toggleAdminAnnouncement(
  id
) {
  return unwrap(
    await apiClient.patch(
      `/api/v1/admin/announcements/${id}/toggle`
    )
  )
}

export async function deleteAdminAnnouncement(
  id
) {
  return unwrap(
    await apiClient.delete(
      `/api/v1/admin/announcements/${id}`
    )
  )
}

export async function getActivePublicAnnouncements() {
  const data = unwrap(
    await apiClient.get(
      '/api/v1/public/announcements/active'
    )
  )

  return Array.isArray(data)
    ? data
    : []
}
