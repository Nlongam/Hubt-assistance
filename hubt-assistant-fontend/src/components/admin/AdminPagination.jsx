import { ChevronLeft, ChevronRight } from 'lucide-react'

export default function AdminPagination({ page = 0, totalPages = 1, totalElements = 0, onPage }) {
  const safeTotal = Math.max(Number(totalPages || 1), 1)
  return (
    <div className="module-pagination">
      <span>Tổng <b>{Number(totalElements || 0).toLocaleString('vi-VN')}</b> bản ghi</span>
      <div><button onClick={() => onPage?.(Math.max(0, page - 1))} disabled={page <= 0}><ChevronLeft size={16} /></button><span>Trang {page + 1} / {safeTotal}</span><button onClick={() => onPage?.(Math.min(safeTotal - 1, page + 1))} disabled={page >= safeTotal - 1}><ChevronRight size={16} /></button></div>
    </div>
  )
}
