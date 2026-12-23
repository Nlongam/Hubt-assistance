export default function AdminStatCard({ icon: Icon, label, value, note, tone = 'green' }) {
  return (
    <div className={`module-stat-card ${tone}`}>
      <span className="module-stat-icon">{Icon ? <Icon size={22} /> : null}</span>
      <div><small>{label}</small><strong>{format(value)}</strong>{note ? <span>{note}</span> : null}</div>
    </div>
  )
}

function format(value) {
  if (value === null || value === undefined || value === '') return '—'
  if (typeof value === 'number') return value.toLocaleString('vi-VN')
  const parsed = Number(value)
  return Number.isFinite(parsed) && String(value).trim() !== '' ? parsed.toLocaleString('vi-VN') : value
}
