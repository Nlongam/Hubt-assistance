export default function Panel({ title, icon: Icon, action, children, className = '' }) {
  return (
    <section className={`panel ${className}`}>
      <div className="panel-header">
        <div className="panel-title">{Icon ? <Icon size={20} strokeWidth={1.9} /> : null}<h2>{title}</h2></div>
        {action ? <div className="panel-action">{action}</div> : null}
      </div>
      <div className="panel-body">{children}</div>
    </section>
  )
}
