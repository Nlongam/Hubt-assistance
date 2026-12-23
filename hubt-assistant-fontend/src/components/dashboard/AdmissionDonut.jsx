import { Cell, Pie, PieChart, ResponsiveContainer, Tooltip } from 'recharts'
const colors = ['#057b5c', '#37a77d', '#f5bd1f', '#d9dee5']

export default function AdmissionDonut({ data }) {
  const total = data.reduce((sum, item) => sum + Number(item.value || 0), 0)
  return (
    <div className="donut-layout">
      <div className="donut-chart">
        <ResponsiveContainer width="100%" height="100%">
          <PieChart>
            <Pie data={data} dataKey="value" nameKey="name" innerRadius="60%" outerRadius="82%" paddingAngle={1}>
              {data.map((_, i) => <Cell key={i} fill={colors[i % colors.length]} />)}
            </Pie>
            <Tooltip formatter={(v) => Number(v).toLocaleString('vi-VN')} />
          </PieChart>
        </ResponsiveContainer>
        <div className="donut-center"><span>Tổng</span><strong>{total.toLocaleString('vi-VN')}</strong><small>bản ghi</small></div>
      </div>
      <div className="donut-legend">
        {data.map((item, i) => <div className="legend-row" key={item.name}><span className="legend-label"><i style={{ background: colors[i % colors.length] }} />{item.name}</span><strong>{Number(item.value || 0).toLocaleString('vi-VN')}</strong></div>)}
      </div>
    </div>
  )
}
