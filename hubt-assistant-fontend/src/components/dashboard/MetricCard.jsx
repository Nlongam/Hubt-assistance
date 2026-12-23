import { ArrowUpRight } from 'lucide-react'

export default function MetricCard({ icon: Icon, label, value, tone = 'green', helper }) {
  const formatted = Number(value || 0).toLocaleString('vi-VN')
  return (
    <article className="metric-card">
      <div className={`metric-icon ${tone}`}><Icon size={31} strokeWidth={1.8} /></div>
      <div className="metric-content">
        <span className="metric-label">{label}</span>
        <div className="metric-row"><strong>{formatted}</strong><span className="live-chip"><ArrowUpRight size={12} /> LIVE</span></div>
        <small>{helper || 'Dữ liệu trực tiếp từ backend'}</small>
      </div>
    </article>
  )
}
