import { Database, ServerCog, ShieldCheck } from 'lucide-react'
import Panel from './Panel'

export default function SystemHealth({ health }) {
  const appUp = health?.application === 'UP'
  const dbUp = health?.database === 'UP'
  return (
    <Panel title="System Health" icon={ShieldCheck} className="health-panel" action={<span className="health-updated">{health?.timestamp ? new Date(health.timestamp).toLocaleString('vi-VN') : 'Chưa cập nhật'}</span>}>
      <div className="health-grid">
        <div className="health-item"><span className="health-icon"><ServerCog size={20} /></span><div><span>Application</span><strong className={appUp ? 'up' : 'down'}><i />{health?.application || 'UNKNOWN'}</strong><small>Spring Boot API</small></div></div>
        <div className="health-item"><span className="health-icon"><Database size={20} /></span><div><span>Database</span><strong className={dbUp ? 'up' : 'down'}><i />{health?.database || 'UNKNOWN'}</strong><small>PostgreSQL</small></div></div>
      </div>
    </Panel>
  )
}
