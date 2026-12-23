import apiClient from './apiClient'
import {enrich2026} from './admission2026'

const unwrap = (response) =>
  response?.data?.data ?? response?.data

export function normalizePage(payload) {
  const data =
    payload?.data ??
    payload ??
    {}

  const content =
    Array.isArray(data)
      ? data
      : data.content ??
        data.items ??
        data.results ??
        data.records ??
        []

  return {
    content:
      Array.isArray(content)
        ? content
        : [],

    totalElements:
      Number(
        data.totalElements ??
        data.total ??
        content?.length ??
        0
      ),

    totalPages:
      Number(
        data.totalPages ?? 1
      ),

    number:
      Number(
        data.number ??
        data.page ??
        0
      ),

    size:
      Number(
        data.size ??
        content?.length ??
        0
      ),
  }
}

export async function getPublicHome() {
  return (
    unwrap(
      await apiClient.get(
        '/api/v1/public/home'
      )
    ) ?? {}
  )
}

/**
 * Catalog ngành public.
 * KHÔNG yêu cầu ngành phải có major_admission_plan.
 */
export async function getPublicMajors({
  keyword = '',
} = {}) {
  const params = {}

  if (keyword.trim()) {
    params.keyword = keyword.trim()
  }

  const data = unwrap(
    await apiClient.get(
      '/api/v1/public/catalog/majors',
      { params }
    )
  )

  return Array.isArray(data)
    ? data.map(enrich2026)
    : []
}

export async function searchPublicAdmissions({
  keyword = '',
  admissionYearId = '',
  admissionMethodId = '',
  subjectComboId = '',
  minCutoff = '',
  maxCutoff = '',
  page = 0,
  size = 12,
} = {}) {
  const params = { page, size }

  if (keyword.trim()) {
    params.keyword = keyword.trim()
  }

  if (admissionYearId) {
    params.admissionYearId =
      admissionYearId
  }

  if (admissionMethodId) {
    params.admissionMethodId =
      admissionMethodId
  }

  if (subjectComboId) {
    params.subjectComboId =
      subjectComboId
  }

  if (minCutoff !== '') {
    params.minCutoff = minCutoff
  }

  if (maxCutoff !== '') {
    params.maxCutoff = maxCutoff
  }

  return normalizePage(
    unwrap(
      await apiClient.get(
        '/api/v1/public/admissions/search',
        { params }
      )
    )
  )
}

/**
 * Chi tiết ngành mới:
 * admissionYearId là optional.
 *
 * Backend tự chọn năm OPEN/mới nhất
 * thuộc đúng university của ngành.
 */
export async function getPublicMajorDetail(
  majorId,
  admissionYearId = ''
) {
  const params =
    admissionYearId
      ? { admissionYearId }
      : undefined

  const detail = unwrap(
    await apiClient.get(
      `/api/v1/public/catalog/majors/${majorId}`,
      { params }
    )
  )
  return detail?.major ? {...detail,major:enrich2026(detail.major)} : detail
}

export function normalizeMajor(item = {}) {
  return {
    id:
      item.majorId ??
      item.id ??
      item.major?.id ??
      item.planId ??
      null,

    majorId:
      item.majorId ??
      item.major?.id ??
      item.id ??
      null,

    code:
      item.majorCode ??
      item.code ??
      item.major?.code ??
      '—',

    name:
      item.displayTitle ??
      item.majorName ??
      item.name ??
      item.major?.name ??
      'Ngành đào tạo',

    originalName:
      item.originalMajorName ??
      item.majorName ??
      item.name ??
      '',

    faculty:
      item.facultyName ??
      item.faculty?.name ??
      '',

    program:
      item.programName ??
      item.program?.name ??
      '',

    year:
      item.admissionYear?.year ??
      item.admissionYear ??
      item.year ??
      null,

    totalQuota:
      Number(
        item.totalQuota ??
        item.quota ??
        0
      ),

    tuitionFee:
      Number(
        item.tuitionFee ?? 0
      ),

    expectedCutoff:
      item.expectedCutoff ??
      item.cutoffScore ??
      item.cutoff ??
      null,

    applicationOpen:
      item.applicationOpen ??
      true,

    description:
      item.description ??
      item.majorDescription ??
      '',

    thumbnailUrl:
      item.thumbnailUrl ??
      item.imageUrl ??
      item.major?.thumbnailUrl ??
      null,

    shortDescription:
      item.shortDescription ?? '',

    badgeText:
      item.badgeText ?? '',

    accentTone:
      item.accentTone ??
      'green',

    displayOrder:
      item.displayOrder ??
      999,

    combinations:
      item.subjectCombinations ??
      item.combinations ??
      [],

    methods:
      item.methods ??
      item.admissionMethods ??
      [],
  }
}
