import { Database, RefreshCw, ServerCog, ShieldCheck } from 'lucide-react'
import { useEffect, useState } from 'react'
import { getSystemHealth } from '../services/adminDashboardApi'

export default function SystemPage() {
  const [health, setHealth] = useState(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const load = async () => { setLoading(true); setError(''); try { setHealth(await getSystemHealth()) } catch (e) { setError(e.response?.data?.message || 'Không gọi được health-detail.') } finally { setLoading(false) } }
  useEffect(() => { load() }, [])
  return <div className="content-page"><div className="content-heading"><div><span className="page-kicker">PHASE 10 · HEALTH CHECK</span><h1>Trạng thái hệ thống</h1><p>Kiểm tra trực tiếp Spring Boot và PostgreSQL.</p></div><button className="primary-button" onClick={load}><RefreshCw size={16} /> Kiểm tra lại</button></div>{error ? <div className="api-error-banner"><span>{error}</span></div> : null}{loading ? <div className="skeleton page-card-skeleton" /> : <div className="system-status-grid"><Status icon={ServerCog} title="Application" value={health?.application} /><Status icon={Database} title="Database" value={health?.database} /><article className="system-info-card"><ShieldCheck size={23} /><span>Endpoint</span><strong>/api/v1/system/health-detail</strong><small>{health?.timestamp ? new Date(health.timestamp).toLocaleString('vi-VN') : '—'}</small></article></div>}</div>
}
function Status({ icon: Icon, title, value }) { const up = value === 'UP'; return <article className="system-status-card"><span className="status-icon"><Icon size={25} /></span><div><span>{title}</span><strong className={up ? 'up' : 'down'}><i />{value || 'UNKNOWN'}</strong><small>{up ? 'Hoạt động bình thường' : 'Cần kiểm tra'}</small></div></article> }
