import { X } from 'lucide-react'

export default function AdminModal({ open, title, subtitle, children, onClose, onSubmit, submitLabel = 'Lưu thay đổi', loading = false, wide = false }) {
  if (!open) return null
  return <div className="crud-modal-backdrop" onMouseDown={onClose}>
    <div className={`crud-modal ${wide ? 'wide' : ''}`} onMouseDown={(e) => e.stopPropagation()}>
      <div className="crud-modal-head">
        <div><strong>{title}</strong>{subtitle ? <span>{subtitle}</span> : null}</div>
        <button type="button" onClick={onClose} aria-label="Đóng"><X size={19}/></button>
      </div>
      <form onSubmit={onSubmit}>
        <div className="crud-modal-body">{children}</div>
        <div className="crud-modal-foot">
          <button type="button" className="crud-btn ghost" onClick={onClose}>Hủy</button>
          <button type="submit" className="crud-btn primary" disabled={loading}>{loading ? 'Đang lưu...' : submitLabel}</button>
        </div>
      </form>
    </div>
  </div>
}
