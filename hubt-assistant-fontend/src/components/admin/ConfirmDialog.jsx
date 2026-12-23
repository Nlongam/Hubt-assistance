import { AlertTriangle, X } from 'lucide-react'

export default function ConfirmDialog({ open, title='Xác nhận thao tác', message, confirmLabel='Xóa', onConfirm, onClose, loading=false, danger=true }) {
  if (!open) return null
  return <div className="crud-modal-backdrop" onMouseDown={onClose}>
    <div className="crud-confirm" onMouseDown={(e)=>e.stopPropagation()}>
      <div className={`crud-confirm-icon ${danger ? 'danger' : ''}`}><AlertTriangle size={24}/></div>
      <div className="crud-confirm-copy"><strong>{title}</strong><p>{message}</p></div>
      <button className="crud-confirm-close" onClick={onClose}><X size={18}/></button>
      <div className="crud-confirm-actions">
        <button className="crud-btn ghost" onClick={onClose}>Hủy</button>
        <button className={`crud-btn ${danger ? 'danger' : 'primary'}`} disabled={loading} onClick={onConfirm}>{loading ? 'Đang xử lý...' : confirmLabel}</button>
      </div>
    </div>
  </div>
}
