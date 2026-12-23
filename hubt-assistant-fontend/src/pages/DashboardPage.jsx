import { BarChart3, CalendarDays, FileText, GraduationCap, MessageCircleMore, PieChart as PieIcon, RefreshCw, UsersRound, UserRoundCog } from 'lucide-react'
import { useState } from 'react'
import { useOutletContext } from 'react-router-dom'
import MetricCard from '../components/dashboard/MetricCard'
import Panel from '../components/dashboard/Panel'
import SystemVolumeChart from '../components/dashboard/SystemVolumeChart'
import AdmissionDonut from '../components/dashboard/AdmissionDonut'
import CandidateBars from '../components/dashboard/CandidateBars'
import NotificationTable from '../components/dashboard/NotificationTable'
import SystemHealth from '../components/dashboard/SystemHealth'
import useDashboardData from '../hooks/useDashboardData'
import { markNotificationRead } from '../services/adminDashboardApi'

export default function DashboardPage() {
  const { data, loading, error, retry, systemBars, admissionComposition, candidateBars } = useDashboardData()
  const { refreshUnread } = useOutletContext() || {}
  const [reading, setReading] = useState(false)
  const now = new Intl.DateTimeFormat('vi-VN', { weekday: 'long', day: '2-digit', month: '2-digit', year: 'numeric' }).format(new Date())

  const markRead = async (id) => {
    if (reading) return
    setReading(true)
    try { await markNotificationRead(id); await retry(); await refreshUnread?.() } finally { setReading(false) }
  }

  if (loading) return <div className="dashboard-page"><DashboardSkeleton /></div>

  return (
    <div className="dashboard-page">
      <div className="dashboard-heading"><div><div className="backend-live-label"><i /> Backend connected</div><h1>Tổng quan hệ thống</h1><p>HUBT Assistant Admin Dashboard</p></div><div className="welcome-block"><CalendarDays size={20} /><div><strong>{now}</strong><span>Dữ liệu đồng bộ từ Spring Boot</span></div></div></div>
      {error ? <div className="api-error-banner"><div><strong>Không tải được dữ liệu Dashboard</strong><span>{error}</span></div><button onClick={retry}><RefreshCw size={16} /> Thử lại</button></div> : null}

      <div className="metric-grid">
        <MetricCard icon={UsersRound} label="Tổng người dùng" value={data.overview.users} tone="green" />
        <MetricCard icon={FileText} label="Hồ sơ thí sinh" value={data.overview.candidateProfiles} tone="yellow" />
        <MetricCard icon={GraduationCap} label="Ngành đào tạo" value={data.overview.majors} tone="green" />
        <MetricCard icon={MessageCircleMore} label="Phiên tư vấn AI" value={data.overview.chatSessions} tone="yellow" />
      </div>

      <div className="analytics-grid">
        <Panel title="Quy mô dữ liệu hệ thống" icon={BarChart3} className="trend-panel" action={<span className="data-source-pill">/dashboard/overview</span>}><SystemVolumeChart data={systemBars} /></Panel>
        <Panel title="Cấu trúc dữ liệu tuyển sinh" icon={PieIcon} className="donut-panel" action={<span className="data-source-pill">/dashboard/admission</span>}><AdmissionDonut data={admissionComposition} /></Panel>
        <Panel title="Dữ liệu cá nhân hóa thí sinh" icon={UserRoundCog} className="majors-panel" action={<span className="data-source-pill">/dashboard/candidates</span>}><CandidateBars data={candidateBars} /><div className="mini-summary"><span>Kế hoạch tuyển sinh</span><strong>{Number(data.overview.admissionPlans || 0).toLocaleString('vi-VN')}</strong></div></Panel>
      </div>

      <div className="bottom-grid">
        <Panel title="Thông báo gần đây" icon={MessageCircleMore} action={<span className="data-source-pill">/notifications</span>} className="activity-panel"><NotificationTable items={data.notifications} onRead={markRead} /></Panel>
        <div className="right-stack"><SystemHealth health={data.health} /><Panel title="Tóm tắt tuyển sinh" icon={GraduationCap} className="summary-panel"><div className="summary-grid"><Summary label="Năm" value={data.admission.years} /><Summary label="Đợt" value={data.admission.rounds} /><Summary label="Phương thức" value={data.admission.methods} /><Summary label="Kế hoạch" value={data.admission.plans} /></div></Panel></div>
      </div>

      <footer className="dashboard-footer"><span>© 2026 HUBT Assistant. Trường Đại học Kinh doanh và Công nghệ Hà Nội.</span><em>Tri thức hôm nay – Thành công ngày mai!</em></footer>
    </div>
  )
}

function Summary({ label, value }) { return <div className="summary-item"><span>{label}</span><strong>{Number(value || 0).toLocaleString('vi-VN')}</strong></div> }
function DashboardSkeleton() { return <><div className="skeleton heading-skeleton" /><div className="metric-grid">{[1,2,3,4].map((x) => <div key={x} className="skeleton metric-skeleton" />)}</div><div className="analytics-grid">{[1,2,3].map((x) => <div key={x} className="skeleton panel-skeleton" />)}</div></> }
