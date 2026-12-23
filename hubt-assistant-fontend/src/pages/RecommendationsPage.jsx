import { BrainCircuit, Gauge, Lightbulb, Sparkles } from 'lucide-react'
import { useCallback } from 'react'
import AdminPageHeader from '../components/admin/AdminPageHeader'
import AdminStatCard from '../components/admin/AdminStatCard'
import BackendNotice from '../components/admin/BackendNotice'
import AdminTable from '../components/admin/AdminTable'
import StatusPill from '../components/admin/StatusPill'
import useAdminAsync from '../hooks/useAdminAsync'
import { getRecommendationAdminData, normalizePage, pick } from '../services/adminModulesApi'

export default function RecommendationsPage() {
  const loader = useCallback(() => getRecommendationAdminData(), [])
  const { data, loading, error, reload } = useAdminAsync(loader, [loader])
  const pageData = data?.pageData || normalizePage(data?.data?.recommendations || data?.data?.items || [])
  const stats = data?.data || {}
  const total = Number(stats.total ?? stats.runs ?? stats.totalRuns ?? pageData.totalElements ?? 0)

  const columns = [
    { key: 'candidate', label: 'Thí sinh', render: (row) => pick(row, 'candidateName', 'candidate.fullName', 'candidateEmail') || pick(row, 'candidateId') || '—' },
    { key: 'major', label: 'Ngành gợi ý', render: (row) => <div className="module-main-cell"><strong>{pick(row, 'majorName', 'major.name') || '—'}</strong><small>{pick(row, 'majorCode', 'major.code') || pick(row, 'majorId') || '—'}</small></div> },
    { key: 'score', label: 'Điểm phù hợp', render: (row) => <Score value={pick(row, 'totalScore', 'score', 'matchingScore')} /> },
    { key: 'rank', label: 'Xếp hạng', render: (row) => pick(row, 'rankPosition', 'rank') ? `#${pick(row, 'rankPosition', 'rank')}` : '—' },
    { key: 'status', label: 'Trạng thái', render: (row) => <StatusPill value={pick(row, 'status') || 'ACTIVE'} /> },
  ]

  return (
    <div className="module-page">
      <AdminPageHeader title="Gợi ý ngành" description="Theo dõi kết quả matching, điểm phù hợp và khả năng giải thích recommendation." actions={<button className="secondary-button" onClick={reload}>Làm mới</button>} />
      <div className="module-stat-grid">
        <AdminStatCard icon={Lightbulb} label="Lượt gợi ý" value={total} />
        <AdminStatCard icon={Gauge} label="Scoring" value={pick(stats, 'averageScore', 'avgScore') ?? 'Weighted'} note="Điểm tổng hợp" tone="yellow" />
        <AdminStatCard icon={BrainCircuit} label="DISC Matching" value={pick(stats, 'discMatched', 'disc') ?? 'Ready'} />
        <AdminStatCard icon={Sparkles} label="Explanation" value={pick(stats, 'explained', 'explanations') ?? 'Ready'} note="Giải thích kết quả" tone="yellow" />
      </div>
      {!data?.supported ? <BackendNotice kind="warning" endpoint="GET /api/v1/admin/statistics/recommendations">Màn hình quản trị recommendation đã làm đầy đủ. Backend hiện tại chưa xác nhận endpoint admin trả thống kê / danh sách recommendation nên frontend không tự tạo điểm phù hợp giả.</BackendNotice> : null}
      {error || data?.error ? <div className="module-error">{error || data?.error}</div> : null}
      <div className="module-section-heading"><div><strong>Kết quả recommendation gần đây</strong><span>Nguồn dữ liệu từ backend khi endpoint có sẵn</span></div><span className="data-source-pill">{data?.endpoint || '/admin/statistics/recommendations'}</span></div>
      <AdminTable columns={columns} rows={pageData.items} loading={loading} emptyTitle="Chưa có dữ liệu recommendation để liệt kê" emptyDescription="Không dùng mock data. Khi backend trả danh sách, bảng tự hiển thị candidate, major, score và rank." />
    </div>
  )
}

function Score({ value }) { const number = Number(value); if (!Number.isFinite(number)) return '—'; return <div className="score-chip"><strong>{number.toFixed(1)}</strong><span>/100</span></div> }
