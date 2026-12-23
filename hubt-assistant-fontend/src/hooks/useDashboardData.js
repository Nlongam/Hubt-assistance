import { useCallback, useEffect, useMemo, useState } from 'react'
import {
  getAdmissionDashboard,
  getCandidateDashboard,
  getDashboardOverview,
  getNotifications,
  getSystemHealth,
} from '../services/adminDashboardApi'

const EMPTY = {
  overview: { users: 0, candidateProfiles: 0, majors: 0, admissionPlans: 0, chatSessions: 0 },
  admission: { years: 0, rounds: 0, methods: 0, plans: 0 },
  candidates: { profiles: 0, interests: 0, academic: 0 },
  health: { application: 'UNKNOWN', database: 'UNKNOWN', timestamp: null },
  notifications: [],
}

export default function useDashboardData() {
  const [data, setData] = useState(EMPTY)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')

  const load = useCallback(async () => {
    setLoading(true)
    setError('')
    try {
      const [overview, admission, candidates, health, notifications] = await Promise.all([
        getDashboardOverview(),
        getAdmissionDashboard(),
        getCandidateDashboard(),
        getSystemHealth(),
        getNotifications(),
      ])
      setData({
        overview: { ...EMPTY.overview, ...(overview || {}) },
        admission: { ...EMPTY.admission, ...(admission || {}) },
        candidates: { ...EMPTY.candidates, ...(candidates || {}) },
        health: { ...EMPTY.health, ...(health || {}) },
        notifications,
      })
    } catch (err) {
      const status = err.response?.status
      const message = err.response?.data?.message
      setError(message || (status ? `Backend trả HTTP ${status}.` : 'Không kết nối được Spring Boot backend.'))
    } finally {
      setLoading(false)
    }
  }, [])

  useEffect(() => { load() }, [load])

  const systemBars = useMemo(() => [
    { name: 'Người dùng', value: Number(data.overview.users || 0) },
    { name: 'Hồ sơ', value: Number(data.overview.candidateProfiles || 0) },
    { name: 'Ngành', value: Number(data.overview.majors || 0) },
    { name: 'Tư vấn AI', value: Number(data.overview.chatSessions || 0) },
  ], [data.overview])

  const admissionComposition = useMemo(() => [
    { name: 'Năm tuyển sinh', value: Number(data.admission.years || 0) },
    { name: 'Đợt tuyển sinh', value: Number(data.admission.rounds || 0) },
    { name: 'Phương thức', value: Number(data.admission.methods || 0) },
    { name: 'Kế hoạch ngành', value: Number(data.admission.plans || 0) },
  ], [data.admission])

  const candidateBars = useMemo(() => [
    { name: 'Hồ sơ', value: Number(data.candidates.profiles || 0) },
    { name: 'Sở thích', value: Number(data.candidates.interests || 0) },
    { name: 'Học lực', value: Number(data.candidates.academic || 0) },
  ], [data.candidates])

  return { data, loading, error, retry: load, systemBars, admissionComposition, candidateBars }
}
