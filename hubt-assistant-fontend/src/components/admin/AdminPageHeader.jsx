export default function AdminPageHeader({ kicker = 'HUBT ASSISTANT', title, description, actions }) {
  return (
    <div className="module-page-header">
      <div>
        <span className="module-kicker">{kicker}</span>
        <h1>{title}</h1>
        <p>{description}</p>
      </div>
      {actions ? <div className="module-header-actions">{actions}</div> : null}
    </div>
  )
}
