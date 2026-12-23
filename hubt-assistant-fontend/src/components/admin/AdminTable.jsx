import { Inbox } from 'lucide-react'

export default function AdminTable({ columns, rows, rowKey = 'id', loading = false, emptyTitle = 'Chưa có dữ liệu', emptyDescription = 'Backend chưa trả về bản ghi phù hợp.' }) {
  if (loading) return <div className="module-table-card"><div className="module-table-loading">Đang đồng bộ dữ liệu từ backend...</div></div>

  return (
    <div className="module-table-card">
      <div className="module-table-wrap">
        <table className="module-table">
          <thead><tr>{columns.map((column) => <th key={column.key}>{column.label}</th>)}</tr></thead>
          <tbody>
            {rows?.map((row, index) => (
              <tr key={row?.[rowKey] || `${index}-${JSON.stringify(row).slice(0, 20)}`}>
                {columns.map((column) => <td key={column.key} data-label={column.label}>{column.render ? column.render(row, index) : row?.[column.key] ?? '—'}</td>)}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      {!rows?.length ? <div className="module-empty"><Inbox size={30} /><strong>{emptyTitle}</strong><span>{emptyDescription}</span></div> : null}
    </div>
  )
}
