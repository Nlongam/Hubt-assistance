import apiClient from './apiClient'
const unwrap = (r) => r?.data?.data ?? r?.data
const url = '/api/v1/candidates/me/academic-profile'
export async function getAcademicProfile() {
  try { return unwrap(await apiClient.get(url)) }
  catch (err) { if (err?.response?.status === 404) return null; throw err }
}
export async function saveAcademicProfile(body) {
  return unwrap(await apiClient.put(url, body))
}
