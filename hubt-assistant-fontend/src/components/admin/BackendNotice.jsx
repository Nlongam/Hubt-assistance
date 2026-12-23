import { CircleAlert, ServerCog } from 'lucide-react'

export default function BackendNotice({ endpoint, children, kind = 'info' }) {
  return (
    <div className={`backend-capability-notice ${kind}`}>
      <span className="capability-icon">{kind === 'warning' ? <CircleAlert size={20} /> : <ServerCog size={20} />}</span>
      <div>
        <strong>{kind === 'warning' ? 'Backend chưa có API danh sách cho màn hình này' : 'Kết nối backend'}</strong>
        <p>{children}</p>
        {endpoint ? <code>{endpoint}</code> : null}
      </div>
    </div>
  )
}
