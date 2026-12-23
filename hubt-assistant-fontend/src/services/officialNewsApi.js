import apiClient from './apiClient'

const unwrap = (response) =>
  response?.data?.data ?? response?.data

export async function getOfficialHubtNews() {
  return (
    unwrap(
      await apiClient.get(
        '/api/v1/public/official-news'
      )
    ) ?? {
      items: [],
    }
  )
}
