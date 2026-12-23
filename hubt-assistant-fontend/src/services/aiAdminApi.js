import apiClient from './apiClient'

const unwrap = (response) =>
  response?.data?.data ??
  response?.data

export async function getAiUsage() {
  return (
    unwrap(
      await apiClient.get(
        '/api/v1/admin/statistics/ai-usage'
      )
    ) ?? {}
  )
}

export async function getAiSessions({
  page = 0,
  size = 20,
} = {}) {
  const data =
    unwrap(
      await apiClient.get(
        '/api/v1/admin/statistics/ai-sessions',
        {
          params: {
            page,
            size,
          },
        }
      )
    ) ?? {}

  return {
    items:
      data.content ??
      data.items ??
      [],
    page:
      Number(
        data.number ??
        0
      ),
    size:
      Number(
        data.size ??
        size
      ),
    totalElements:
      Number(
        data.totalElements ??
        0
      ),
    totalPages:
      Number(
        data.totalPages ??
        1
      ),
  }
}
