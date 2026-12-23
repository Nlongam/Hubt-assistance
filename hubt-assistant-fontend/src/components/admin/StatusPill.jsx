export default function StatusPill({ value }) {
  const normalized = String(value || 'UNKNOWN').toUpperCase()
  const tone = ['ACTIVE', 'UP', 'SUCCESS', 'PUBLISHED', 'OPEN', 'TRUE'].includes(normalized)
    ? 'success'
    : ['LOCKED', 'SUSPENDED', 'FAILED', 'DOWN', 'CLOSED', 'DELETED'].includes(normalized)
      ? 'danger'
      : 'neutral'
  return <span className={`module-status-pill ${tone}`}>{format(normalized)}</span>
}

function format(value) {
  const map = { ACTIVE: 'Hoạt động', PENDING: 'Chờ xử lý', LOCKED: 'Đã khóa', SUSPENDED: 'Tạm ngưng', DELETED: 'Đã xóa', UP: 'UP', DOWN: 'DOWN', PUBLISHED: 'Đã công bố', OPEN: 'Đang mở', CLOSED: 'Đã đóng', TRUE: 'Có', FALSE: 'Không', UNKNOWN: 'Không rõ' }
  return map[value] || value
}
