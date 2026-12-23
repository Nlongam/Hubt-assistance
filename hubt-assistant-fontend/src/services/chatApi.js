import apiClient from './apiClient'

const unwrap = (response) =>
  response?.data?.data ?? response?.data

const asArray = (value) => {
  if (Array.isArray(value)) return value
  if (Array.isArray(value?.content)) return value.content
  if (Array.isArray(value?.items)) return value.items
  if (Array.isArray(value?.data)) return value.data
  return []
}

export async function getChatSessions() {
  try {
    const data = unwrap(await apiClient.get('/api/v1/chat/sessions'))
    return asArray(data)
  } catch (primaryError) {
    try {
      const fallback = unwrap(await apiClient.get('/api/v1/chat/history'))
      return asArray(fallback)
    } catch {
      throw primaryError
    }
  }
}

export async function getChatContextStatus() {
  return unwrap(await apiClient.get('/api/v1/chat/context-status'))
}

export async function createChatSession() {
  return unwrap(await apiClient.post('/api/v1/chat/sessions'))
}

export async function getChatMessages(sessionId) {
  const data = unwrap(await apiClient.get(`/api/v1/chat/sessions/${sessionId}/messages`))
  return asArray(data)
}

export async function sendChatMessage(sessionId, message, usePersonalContext = true) {
  return unwrap(
    await apiClient.post(
      `/api/v1/chat/sessions/${sessionId}/messages`,
      { message, usePersonalContext },
      { timeout: 150000 } // AI model inference can exceed the normal 15-second REST timeout.
    )
  )
}
