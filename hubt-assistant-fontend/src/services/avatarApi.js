import apiClient from './apiClient'
const endpoint = '/api/v1/account/avatar'
const unwrap = (response) => response?.data?.data ?? response?.data
export const readAvatar = async () => unwrap(await apiClient.get(endpoint))
export const selectChibi = async (index) => unwrap(await apiClient.put(endpoint + '/chibi', { index }))
export const resetAvatar = async () => unwrap(await apiClient.delete(endpoint))
export async function uploadAvatar(blob) {
  const body = new FormData()
  body.append('file', blob, 'avatar.jpg')
  return unwrap(await apiClient.post(endpoint + '/photo', body, { headers: { 'Content-Type': 'multipart/form-data' } }))
}
