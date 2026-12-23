import { Download, FileJson, FileSpreadsheet, RefreshCw } from 'lucide-react'
import { useCallback } from 'react'
import AdminPageHeader from '../components/admin/AdminPageHeader'
import AdminStatCard from '../components/admin/AdminStatCard'
import useAdminAsync from '../hooks/useAdminAsync'
import { getReportSnapshot } from '../services/adminModulesApi'

export default function ReportsPage() {
  const loader = useCallback(() => getReportSnapshot(), [])
  const { data, loading, error, reload } = useAdminAsync(loader, [loader])
  const overview = data?.overview || {}
  const admission = data?.admission || {}
  const candidates = data?.candidates || {}

  return (
    <div className="module-page">
      <AdminPageHeader title="Báo cáo quản trị" description="Tổng hợp snapshot từ các API Dashboard hiện có và xuất file phục vụ kiểm tra / báo cáo." actions={<button className="secondary-button" onClick={reload}><RefreshCw size={16} /> Làm mới</button>} />
      {error ? <div className="module-error">{error}</div> : null}
      <div className="module-stat-grid">
        <AdminStatCard label="Người dùng" value={overview.users || 0} />
        <AdminStatCard label="Hồ sơ thí sinh" value={overview.candidateProfiles || candidates.profiles || 0} tone="yellow" />
        <AdminStatCard label="Ngành đào tạo" value={overview.majors || 0} />
        <AdminStatCard label="Phiên tư vấn AI" value={overview.chatSessions || 0} tone="yellow" />
      </div>
      <div className="report-grid">
        <section className="report-card">
          <span className="report-card-icon"><FileSpreadsheet size={24} /></span>
          <div><strong>Xuất CSV tổng hợp</strong><p>Tạo file CSV từ số liệu dashboard thật: users, candidates, majors, plans, methods và chat sessions.</p></div>
          <button disabled={loading || !data} onClick={() => downloadCsv(data)}><Download size={16} /> Tải CSV</button>
        </section>
        <section className="report-card">
          <span className="report-card-icon"><FileJson size={24} /></span>
          <div><strong>Xuất JSON snapshot</strong><p>Giữ nguyên cấu trúc dữ liệu API để phục vụ debug, lưu minh chứng và đối chiếu backend.</p></div>
          <button disabled={loading || !data} onClick={() => downloadJson(data)}><Download size={16} /> Tải JSON</button>
        </section>
      </div>
      <div className="report-summary-card">
        <div className="module-section-heading"><div><strong>Snapshot hiện tại</strong><span>{data?.generatedAt ? new Date(data.generatedAt).toLocaleString('vi-VN') : 'Đang tải...'}</span></div><span className="data-source-pill">3 backend APIs</span></div>
        <div className="report-summary-columns">
          <SummaryGroup title="Tổng quan" data={overview} />
          <SummaryGroup title="Tuyển sinh" data={admission} />
          <SummaryGroup title="Thí sinh" data={candidates} />
        </div>
      </div>
    </div>
  )
}

function SummaryGroup({ title, data }) {
  return <div className="report-summary-group"><strong>{title}</strong>{Object.entries(data || {}).map(([key, value]) => <div key={key}><span>{humanize(key)}</span><b>{typeof value === 'number' ? value.toLocaleString('vi-VN') : String(value ?? '—')}</b></div>)}</div>
}
function humanize(value) { return value.replace(/([A-Z])/g, ' $1').replace(/^./, (s) => s.toUpperCase()) }
function downloadJson(data) { downloadBlob(JSON.stringify(data, null, 2), 'hubt-admin-report.json', 'application/json;charset=utf-8') }
function downloadCsv(data) {
  const rows = [
    ['Nhóm', 'Chỉ số', 'Giá trị'],
    ...Object.entries(data?.overview || {}).map(([k, v]) => ['Tổng quan', k, v]),
    ...Object.entries(data?.admission || {}).map(([k, v]) => ['Tuyển sinh', k, v]),
    ...Object.entries(data?.candidates || {}).map(([k, v]) => ['Thí sinh', k, v]),
  ]
  const csv = '\uFEFF' + rows.map((row) => row.map(csvCell).join(',')).join('\n')
  downloadBlob(csv, 'hubt-admin-report.csv', 'text/csv;charset=utf-8')
}
function csvCell(value) { const text = String(value ?? ''); return `"${text.replaceAll('"', '""')}"` }
function downloadBlob(content, filename, type) { const blob = new Blob([content], { type }); const url = URL.createObjectURL(blob); const link = document.createElement('a'); link.href = url; link.download = filename; document.body.appendChild(link); link.click(); link.remove(); URL.revokeObjectURL(url) }
