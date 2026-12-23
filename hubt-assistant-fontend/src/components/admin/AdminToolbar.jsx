import { RefreshCw, Search } from 'lucide-react'

export default function AdminToolbar({ search, onSearch, placeholder = 'Tìm kiếm...', children, onRefresh, loading = false }) {
  return (
    <div className="module-toolbar">
      <label className="module-search"><Search size={17} /><input value={search} onChange={(e) => onSearch?.(e.target.value)} placeholder={placeholder} /></label>
      <div className="module-toolbar-filters">{children}</div>
      {onRefresh ? <button className="module-icon-button" onClick={onRefresh} disabled={loading} title="Tải lại"><RefreshCw size={17} className={loading ? 'spin' : ''} /></button> : null}
    </div>
  )
}
