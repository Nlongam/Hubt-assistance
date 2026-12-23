import apiClient from './apiClient'
import {
  getAdmissionDashboard,
  getCandidateDashboard,
  getDashboardOverview,
} from './adminDashboardApi'

const unwrap = (response) => response?.data?.data ?? response?.data
const isNotImplemented = (error) => [404, 405].includes(error?.response?.status)

export function normalizePage(payload) {
  const data = payload?.data ?? payload ?? {}
  const items = Array.isArray(data)
    ? data
    : data.content ?? data.items ?? data.results ?? data.records ?? data.data ?? []

  return {
    items: Array.isArray(items) ? items : [],
    page: Number(data.number ?? data.page ?? data.pageNumber ?? 0),
    size: Number(data.size ?? data.pageSize ?? items?.length ?? 0),
    totalElements: Number(data.totalElements ?? data.total ?? data.totalItems ?? items?.length ?? 0),
    totalPages: Number(
      data.totalPages ??
      (data.totalElements && data.size
        ? Math.ceil(data.totalElements / data.size)
        : 1)
    ),
  }
}

const get = async (url, config) => unwrap(await apiClient.get(url, config))
const post = async (url, body) => unwrap(await apiClient.post(url, body))
const put = async (url, body) => unwrap(await apiClient.put(url, body))
const patch = async (url, body) => unwrap(await apiClient.patch(url, body))
const del = async (url) => unwrap(await apiClient.delete(url))

async function optionalGet(url, config) {
  try {
    return {
      supported: true,
      data: unwrap(await apiClient.get(url, config)),
      error: null,
      endpoint: url,
    }
  } catch (error) {
    if (isNotImplemented(error)) {
      return {
        supported: false,
        data: null,
        error: null,
        endpoint: url,
      }
    }

    return {
      supported: true,
      data: null,
      endpoint: url,
      error:
        error?.response?.data?.message ||
        `Backend trả HTTP ${error?.response?.status || 'ERROR'}`,
    }
  }
}

// ============================================================
// MANAGEMENT META
// ============================================================

export const getManagementMeta = () =>
  get('/api/v1/admin/management/meta')

// ============================================================
// USERS CRUD
// ============================================================

export async function getAdminUsers({
  keyword = '',
  status = '',
  page = 0,
  size = 20,
} = {}) {
  const data = await get('/api/v1/admin/management/users', {
    params: {
      keyword,
      status,
      page,
      size,
    },
  })

  return {
    supported: true,
    endpoint: '/api/v1/admin/management/users',
    pageData: normalizePage(data),
  }
}

export const createAdminUser = (body) =>
  post('/api/v1/admin/management/users', body)

export const updateAdminUser = (id, body) =>
  put(`/api/v1/admin/management/users/${id}`, body)

export const updateAdminUserStatus = (id, status) =>
  patch(`/api/v1/admin/management/users/${id}/status`, { status })

export const deleteAdminUser = (id) =>
  del(`/api/v1/admin/management/users/${id}`)

// ============================================================
// CANDIDATES CRUD
// ============================================================

export async function getAdminCandidates({
  keyword = '',
  status = '',
  page = 0,
  size = 20,
} = {}) {
  const data = await get('/api/v1/admin/management/candidates', {
    params: {
      keyword,
      status,
      page,
      size,
    },
  })

  return {
    supported: true,
    endpoint: '/api/v1/admin/management/candidates',
    pageData: normalizePage(data),
  }
}

export const createAdminCandidate = (body) =>
  post('/api/v1/admin/management/candidates', body)

export const updateAdminCandidate = (id, body) =>
  put(`/api/v1/admin/management/candidates/${id}`, body)

export const deleteAdminCandidate = (id) =>
  del(`/api/v1/admin/management/candidates/${id}`)

// ============================================================
// MAJORS CRUD
// ============================================================

export async function getAdminMajors({
  keyword = '',
  status = '',
  page = 0,
  size = 20,
} = {}) {
  const data = await get('/api/v1/admin/management/majors', {
    params: {
      keyword,
      status,
      page,
      size,
    },
  })

  return {
    supported: true,
    source: 'management',
    endpoint: '/api/v1/admin/management/majors',
    pageData: normalizePage(data),
  }
}

export const createAdminMajor = (body) =>
  post('/api/v1/admin/management/majors', body)

export const updateAdminMajor = (id, body) =>
  put(`/api/v1/admin/management/majors/${id}`, body)

export const deleteAdminMajor = (id) =>
  del(`/api/v1/admin/management/majors/${id}`)


export const getMajorHomeDisplay = (majorId) =>
  get(`/api/v1/admin/management/major-home-display/${majorId}`)

export const updateMajorHomeDisplay = (majorId, body) =>
  put(
    `/api/v1/admin/management/major-home-display/${majorId}`,
    body
  )

// ============================================================
// ADMISSION PLAN CRUD

// ============================================================

export async function getAdmissionPlans({
  keyword = '',
  page = 0,
  size = 20,
} = {}) {
  return normalizePage(
    await get('/api/v1/admin/management/admission-plans', {
      params: {
        keyword,
        page,
        size,
      },
    })
  )
}

export const createAdmissionPlan = (body) =>
  post('/api/v1/admin/management/admission-plans', body)

export const updateAdmissionPlan = (id, body) =>
  put(`/api/v1/admin/management/admission-plans/${id}`, body)

export const deleteAdmissionPlan = (id) =>
  del(`/api/v1/admin/management/admission-plans/${id}`)

// ============================================================
// DISC ADMIN
// ============================================================

export const getDiscTests = () =>
  get('/api/v1/admin/management/disc/tests')

export const createDiscTest = (body) =>
  post('/api/v1/admin/management/disc/tests', body)

export const updateDiscTest = (id, body) =>
  put(`/api/v1/admin/management/disc/tests/${id}`, body)

export const deleteDiscTest = (id) =>
  del(`/api/v1/admin/management/disc/tests/${id}`)

export const getDiscQuestions = (testId) =>
  get(`/api/v1/admin/management/disc/tests/${testId}/questions`)

export const createDiscQuestion = (testId, body) =>
  post(`/api/v1/admin/management/disc/tests/${testId}/questions`, body)

/**
 * Import nhiều câu hỏi DISC trong một request.
 * DiscAdminPage.jsx đang import hàm này, vì vậy bắt buộc phải export.
 */
export const importDiscQuestions = (testId, body) =>
  post(
    `/api/v1/admin/management/disc/tests/${testId}/questions/bulk`,
    body
  )

export const updateDiscQuestion = (id, body) =>
  put(`/api/v1/admin/management/disc/questions/${id}`, body)

export const deleteDiscQuestion = (id) =>
  del(`/api/v1/admin/management/disc/questions/${id}`)

// ============================================================
// RECOMMENDATION ADMIN
// ============================================================

export async function getRecommendationAdminData() {
  const stats = await optionalGet(
    '/api/v1/admin/statistics/recommendations'
  )

  if (stats.supported && stats.data) {
    const payload = stats.data
    const recommendations =
      payload?.recommendations ??
      payload?.items ??
      payload?.content ??
      []

    return {
      ...stats,
      source: 'statistics',
      pageData: normalizePage(recommendations),
    }
  }

  const list = await optionalGet('/api/v1/admin/recommendations', {
    params: {
      page: 0,
      size: 20,
    },
  })

  if (list.supported && list.data) {
    return {
      ...list,
      source: 'list',
      pageData: normalizePage(list.data),
    }
  }

  const overview = await getDashboardOverview().catch(() => null)

  return {
    supported: false,
    source: 'overview',
    data: {
      total: Number(
        overview?.recommendations ??
        overview?.recommendationRuns ??
        0
      ),
      recommendations: [],
    },
    pageData: normalizePage([]),
    endpoint: '/api/v1/admin/statistics/recommendations',
  }
}

// ============================================================
// AI ADMIN
// ============================================================

export async function getAiAdminData() {
  const usage = await optionalGet('/api/v1/admin/statistics/ai-usage')
  const sessions = await optionalGet('/api/v1/chat/sessions')
  const overview = await getDashboardOverview().catch(() => null)

  return {
    usage,
    sessions:
      sessions.supported && sessions.data
        ? normalizePage(sessions.data)
        : normalizePage([]),
    sessionEndpointSupported: sessions.supported,
    overview: {
      chatSessions: Number(overview?.chatSessions || 0),
    },
  }
}

// ============================================================
// REPORT SNAPSHOT
// ============================================================

export async function getReportSnapshot() {
  const [overview, admission, candidates] = await Promise.all([
    getDashboardOverview(),
    getAdmissionDashboard(),
    getCandidateDashboard(),
  ])

  return {
    overview,
    admission,
    candidates,
    generatedAt: new Date().toISOString(),
  }
}

// ============================================================
// HELPERS
// ============================================================

export function pick(object, ...paths) {
  for (const path of paths) {
    const value = path
      .split('.')
      .reduce((acc, key) => acc?.[key], object)

    if (
      value !== undefined &&
      value !== null &&
      value !== ''
    ) {
      return value
    }
  }

  return null
}

export function apiError(error) {
  return (
    error?.response?.data?.message ||
    error?.response?.data?.error ||
    error?.message ||
    'Có lỗi xảy ra khi gọi backend.'
  )
}
