import apiClient from './apiClient'

const unwrap = (response) =>
  response?.data?.data ?? response?.data

async function firstSuccessful(requests) {
  let lastError

  for (const request of requests) {
    try {
      return await request()
    } catch (error) {
      lastError = error

      if (![404, 405].includes(error?.response?.status)) {
        throw error
      }
    }
  }

  throw lastError
}

export async function getCandidateProfile() {
  try {
    const profile = await firstSuccessful([
      async () =>
        unwrap(
          await apiClient.get(
            '/api/v1/candidate/profile-self'
          )
        ),
      async () =>
        unwrap(
          await apiClient.get(
            '/api/v1/candidates/me/profile'
          )
        ),
      async () =>
        unwrap(
          await apiClient.get(
            '/api/v1/candidate/profile'
          )
        ),
    ])

    let completion = null

    try {
      completion = unwrap(
        await apiClient.get(
          '/api/v1/candidates/me/profile-completion'
        )
      )
    } catch {
      // Không để endpoint completion làm hỏng toàn màn hình hồ sơ.
    }

    return {
      ...(profile || {}),
      profileCompletionPercent:
        profile?.profileCompletionPercent ??
        completion?.completionPercent ??
        completion?.profileCompletionPercent ??
        0,
      missingFields:
        completion?.missingFields ??
        profile?.missingFields ??
        [],
    }
  } catch (error) {
    // First-time candidate: coi 404 là hồ sơ trống, không hiện lỗi đỏ.
    if (error?.response?.status === 404) {
      return {
        profileCompletionPercent: 0,
        missingFields: [],
      }
    }

    throw error
  }
}

export async function updateCandidateProfile(body) {
  return firstSuccessful([
    async () =>
      unwrap(
        await apiClient.put(
          '/api/v1/candidate/profile-self',
          body
        )
      ),
    async () =>
      unwrap(
        await apiClient.put(
          '/api/v1/candidates/me/profile',
          body
        )
      ),
    async () =>
      unwrap(
        await apiClient.put(
          '/api/v1/candidate/profile',
          body
        )
      ),
  ])
}
