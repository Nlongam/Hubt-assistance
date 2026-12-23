import { BellRing, CheckCircle2 } from 'lucide-react'

export default function NotificationTable({ items = [], onRead }) {
  if (!items.length) return <div className="empty-state"><BellRing size={28} /><strong>Chưa có thông báo</strong><span>Backend trả về danh sách trống.</span></div>
  return (
    <div className="activity-table-wrap">
      <table className="activity-table notification-table">
        <thead><tr><th>Loại</th><th>Thông báo</th><th>Thời gian</th><th>Trạng thái</th></tr></thead>
        <tbody>{items.slice(0, 6).map((item) => (
          <tr key={item.id}>
            <td><span className="type-badge">{item.type || 'SYSTEM'}</span></td>
            <td><div className="notification-copy"><strong>{item.title}</strong><small>{item.message}</small></div></td>
            <td>{item.createdAt ? new Date(item.createdAt).toLocaleString('vi-VN') : '—'}</td>
            <td>{item.read ? <span className="status-badge success"><CheckCircle2 size={12} /> Đã đọc</span> : <button className="unread-button" onClick={() => onRead?.(item.id)}>Đánh dấu đã đọc</button>}</td>
          </tr>
        ))}</tbody>
      </table>
    </div>
  )
}
