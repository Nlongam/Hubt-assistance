export default function CandidateBars({ data }) {
  const max = Math.max(...data.map((x) => Number(x.value || 0)), 1)
  return <div className="major-bars candidate-bars">{data.map((item, i) => (
    <div className="major-row" key={item.name}>
      <span className="major-name">{item.name}</span>
      <span className="major-track"><i className={`major-fill tone-${i + 1}`} style={{ width: `${Math.max((Number(item.value || 0) / max) * 100, item.value ? 6 : 0)}%` }} /></span>
      <strong>{Number(item.value || 0).toLocaleString('vi-VN')}</strong>
    </div>
  ))}</div>
}
