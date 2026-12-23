import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import {
  Activity, ChartNoAxesCombined, Database, Download, FlaskConical, Layers, Play,
  RefreshCw, ArrowRight, Info, BookOpen, Calculator, BarChart3, HardDrive,
  Compass, ShieldCheck, Wallet,
} from 'lucide-react'
import apiClient from '../services/apiClient'
import PublicResearch from './PublicResearch'
import VietnamResearch from './VietnamResearch'
import ResearchProfilePrediction from './ResearchProfilePrediction'
import HubtResearchRecommendationsV54 from './HubtResearchRecommendationsV54'
import './ResearchPage.css'

const names = {
  LINEAR_REGRESSION: 'Hồi quy tuyến tính',
  RANDOM_FOREST: 'Random Forest',
  GRADIENT_BOOSTING: 'Gradient Boosting',
  HUBT_5P_PERSONALIZED_V5: 'Khung cá nhân hóa HUBT-5P',
}
const features = { math: 'Toán', literature: 'Ngữ văn', english: 'Tiếng Anh', physics: 'Vật lý', chemistry: 'Hóa học', d: 'DISC D', i: 'DISC I', s: 'DISC S', c: 'DISC C' }
const groups = { THPT: 'Chỉ điểm THPT', DISC: 'Chỉ DISC', THPT_DISC: 'THPT + DISC' }
const fmt = (v, n = 2) => v == null || !Number.isFinite(Number(v)) ? '—' : Number(v).toLocaleString('vi-VN', { maximumFractionDigits: n })
const pct = v => v == null ? '—' : fmt(v, 1) + '%'
const money = v => v == null ? '—' : Number(v).toLocaleString('vi-VN') + ' đ'
const errorMessage = e => e?.response?.data?.message || 'Không kết nối được API nghiên cứu.'

function MetricTable({ rows, selected, ablation = false }) {
  return (
    <div className="ml42-table-wrap">
      <table className="ml42-table">
        <thead>
          <tr>
            <th>{ablation ? 'Nhóm dữ liệu' : 'Thuật toán'}</th>
            <th>MAE ↓</th><th>RMSE ↓</th><th>R² ↑</th><th>Top-1 ↑</th><th>Top-3 ↑</th>
            {!ablation && <th>Huấn luyện (s)</th>}
          </tr>
        </thead>
        <tbody>
          {Object.entries(rows || {}).map(([key, m]) => (
            <tr key={key} className={key === selected ? 'ml42-selected' : ''}>
              <th>{ablation ? groups[key] : names[key] || key}{key === selected && <small>Được chọn</small>}</th>
              <td>{fmt(m.mae, 3)}</td><td>{fmt(m.rmse, 3)}</td><td>{fmt(m.r2, 3)}</td>
              <td>{pct(m.top1)}</td><td>{pct(m.top3)}</td>
              {!ablation && <td>{fmt(m.trainSeconds, 3)}</td>}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  )
}

function BarChart({ rows, labels }) {
  return (
    <div className="ml42-chart">
      {Object.entries(rows || {}).map(([key, m]) => (
        <div className="ml42-chart-row" key={key}>
          <div><span>{labels[key] || key}</span><b>{pct(m.top3)}</b></div>
          <div className="ml42-track"><i style={{ width: Math.max(0, Math.min(100, m.top3 || 0)) + '%' }} /></div>
        </div>
      ))}
    </div>
  )
}

function HubtPersonalizationSection({ framework, base }) {
  const [marks, setMarks] = useState([8.2, 7.2, 8.0, 7.8, 7.4])
  const [disc, setDisc] = useState([28, 22, 20, 30])
  const [method, setMethod] = useState('100')
  const [budget, setBudget] = useState('8M_TO_12M')
  const [area, setArea] = useState('KV3')
  const [goal, setGoal] = useState('lập trình phần mềm hoặc kinh doanh công nghệ')
  const [simulating, setSimulating] = useState(false)
  const [simResult, setSimResult] = useState(null)
  const [simError, setSimError] = useState('')

  const discTotal = disc.reduce((a, b) => a + Number(b || 0), 0)

  async function runSimulation(e) {
    e.preventDefault()
    if (Math.abs(discTotal - 100) > 0.05) {
      setSimError('Tổng 4 chỉ số DISC phải bằng 100%.')
      return
    }
    setSimulating(true)
    setSimError('')
    try {
      const r = await apiClient.post(base + '/hubt-simulate', {
        marks: marks.map(Number),
        disc: disc.map(Number),
        preferredMethod: method,
        tuitionBudgetTier: budget,
        priorityArea: area,
        priorityObject: 'NONE',
        academicConductRank: 'KHA',
        hubtOrientation: 'UNDECIDED',
        careerGoal: goal,
      })
      setSimResult(r?.data?.data ?? r?.data)
    } catch (err) {
      setSimError(err?.response?.data?.message || 'Không chạy được mô phỏng 26 ngành HUBT.')
    } finally {
      setSimulating(false)
    }
  }

  return (
    <div className="ml42-stack">
      <section className="ml42-panel">
        <div className="ml42-section-head">
          <div>
            <h2>{framework?.name || 'Bộ quy tắc chọn ngành cá nhân hóa HUBT-5P'}</h2>
            <p>{framework?.subtitle || 'Chuyển hóa từ mô hình nghiên cứu tổng quát (Toàn quốc / ĐHQG) sang đặc thù thực tế của sinh viên HUBT.'}</p>
          </div>
          <Compass size={26} />
        </div>

        <div className="ml42-table-wrap" style={{ marginBottom: 18 }}>
          <table className="ml42-table">
            <thead>
              <tr>
                <th>Khía cạnh đánh giá</th>
                <th>Quy tắc chung (Toàn quốc / ĐHQG / UCI)</th>
                <th>Cá nhân hóa theo góc độ sinh viên HUBT (HUBT-5P)</th>
              </tr>
            </thead>
            <tbody>
              {(framework?.comparison || []).map((row) => (
                <tr key={row.aspect}>
                  <th>{row.aspect}</th>
                  <td>{row.national}</td>
                  <td><strong>{row.hubt}</strong></td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>

        <h3 style={{ margin: '12px 0 10px', fontSize: 15.5 }}>5 trụ cột chuẩn hóa cho 26 ngành HUBT</h3>
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(220px, 1fr))', gap: 12 }}>
          {(framework?.pillars || []).map((p) => (
            <article key={p.key} style={{ padding: 14, borderRadius: 12, border: '1px solid #d7e6de', background: '#f8fcfa' }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 6 }}>
                <strong style={{ fontSize: 14, color: '#0d3b31' }}>{p.name}</strong>
                <span style={{ fontSize: 12, fontWeight: 700, padding: '2px 8px', borderRadius: 999, background: '#08795d', color: '#fff' }}>{p.weight}%</span>
              </div>
              <p style={{ margin: 0, fontSize: 13, color: '#4d635d', lineHeight: 1.55 }}>{p.detail}</p>
            </article>
          ))}
        </div>
      </section>

      <section className="ml42-panel">
        <div className="ml42-section-head">
          <div>
            <h2>Mô phỏng trực tiếp trên 26 ngành HUBT K31 2026</h2>
            <p>Thử nghiệm quy tắc HUBT-5P với điểm THPT, DISC, phương thức xét tuyển và ngân sách học phí thực tế (không thay đổi hồ sơ đã lưu).</p>
          </div>
          <Calculator size={24} />
        </div>

        <form onSubmit={runSimulation} style={{ display: 'grid', gap: 14 }}>
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(120px, 1fr))', gap: 10 }}>
            {['Toán', 'Ngữ văn', 'Tiếng Anh', 'Vật lý', 'Hóa học'].map((lbl, idx) => (
              <label key={lbl} style={{ display: 'grid', gap: 4, fontSize: 13, fontWeight: 600 }}>
                {lbl}
                <input type="number" min="0" max="10" step="0.1" value={marks[idx]} onChange={e => setMarks(prev => prev.map((v, i) => i === idx ? e.target.value : v))} style={{ padding: '8px 10px', borderRadius: 9, border: '1px solid #cbd9d2' }} />
              </label>
            ))}
          </div>
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(120px, 1fr))', gap: 10 }}>
            {['DISC D (%)', 'DISC I (%)', 'DISC S (%)', 'DISC C (%)'].map((lbl, idx) => (
              <label key={lbl} style={{ display: 'grid', gap: 4, fontSize: 13, fontWeight: 600 }}>
                {lbl}
                <input type="number" min="0" max="100" step="1" value={disc[idx]} onChange={e => setDisc(prev => prev.map((v, i) => i === idx ? e.target.value : v))} style={{ padding: '8px 10px', borderRadius: 9, border: '1px solid #cbd9d2' }} />
              </label>
            ))}
          </div>
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(190px, 1fr))', gap: 10 }}>
            <label style={{ display: 'grid', gap: 4, fontSize: 13, fontWeight: 600 }}>
              Phương thức xét tuyển
              <select value={method} onChange={e => setMethod(e.target.value)} style={{ padding: '8px 10px', borderRadius: 9, border: '1px solid #cbd9d2' }}>
                <option value="100">100 – Thi tốt nghiệp THPT</option>
                <option value="200">200 – Học bạ THPT</option>
              </select>
            </label>
            <label style={{ display: 'grid', gap: 4, fontSize: 13, fontWeight: 600 }}>
              Khung ngân sách học phí
              <select value={budget} onChange={e => setBudget(e.target.value)} style={{ padding: '8px 10px', borderRadius: 9, border: '1px solid #cbd9d2' }}>
                <option value="UNDER_8M">≤ 8 triệu/kỳ</option>
                <option value="8M_TO_12M">8 – 12 triệu/kỳ</option>
                <option value="12M_TO_20M">12 – 20 triệu/kỳ</option>
                <option value="FLEXIBLE">Linh hoạt (&gt; 20 triệu/kỳ)</option>
              </select>
            </label>
            <label style={{ display: 'grid', gap: 4, fontSize: 13, fontWeight: 600 }}>
              Khu vực ưu tiên
              <select value={area} onChange={e => setArea(e.target.value)} style={{ padding: '8px 10px', borderRadius: 9, border: '1px solid #cbd9d2' }}>
                <option value="KV3">KV3 (0đ)</option>
                <option value="KV2">KV2 (+0,25đ)</option>
                <option value="KV2_NT">KV2-NT (+0,50đ)</option>
                <option value="KV1">KV1 (+0,75đ)</option>
              </select>
            </label>
            <label style={{ display: 'grid', gap: 4, fontSize: 13, fontWeight: 600 }}>
              Mục tiêu nghề nghiệp
              <input value={goal} onChange={e => setGoal(e.target.value)} placeholder="VD: lập trình, tài chính, dược sĩ..." style={{ padding: '8px 10px', borderRadius: 9, border: '1px solid #cbd9d2' }} />
            </label>
          </div>
          <div style={{ display: 'flex', alignItems: 'center', gap: 12, flexWrap: 'wrap' }}>
            <button type="submit" className="ml42-btn primary" disabled={simulating}>
              <Play size={16} /> {simulating ? 'Đang chạy mô phỏng 26 ngành…' : 'Chạy mô phỏng 26 ngành HUBT'}
            </button>
            <span className={Math.abs(discTotal - 100) > 0.05 ? 'ml42-invalid' : 'ml42-muted'}>
              Tổng DISC: {fmt(discTotal, 1)}%
            </span>
          </div>
          {simError && <div role="alert" className="ml42-warning">{simError}</div>}
        </form>

        {simResult?.predictions && (
          <div style={{ marginTop: 18, display: 'grid', gap: 10 }}>
            <div style={{ fontSize: 13.5, fontWeight: 650, color: '#075c46' }}>
              Top 5 / {simResult.majorCount} ngành HUBT phù hợp nhất (HUBT-5P):
            </div>
            {simResult.predictions.slice(0, 5).map((item) => (
              <article key={item.majorCode} style={{ display: 'grid', gridTemplateColumns: 'auto 1fr auto', gap: 12, alignItems: 'center', padding: 13, borderRadius: 12, border: '1px solid #d7e5de', background: '#fff' }}>
                <span className="ml42-rank">{item.rank}</span>
                <div>
                  <strong style={{ fontSize: 15 }}>{item.majorName}</strong> <small style={{ color: '#587069' }}>({item.majorCode} · {item.group})</small>
                  <div style={{ display: 'flex', flexWrap: 'wrap', gap: 8, marginTop: 5, fontSize: 12.5 }}>
                    <span style={{ display: 'inline-flex', alignItems: 'center', gap: 4, padding: '2px 8px', borderRadius: 999, background: '#eaf7f1', color: '#08674b', fontWeight: 600 }}>
                      <ShieldCheck size={13} /> {item.bestCombination}: {fmt(item.combinationScore, 2)}đ vs chuẩn {fmt(item.cutoffReference, 1)}đ ({item.admissionLabel})
                    </span>
                    <span style={{ display: 'inline-flex', alignItems: 'center', gap: 4, padding: '2px 8px', borderRadius: 999, background: '#f2f6f4', color: '#27473e' }}>
                      <Wallet size={13} /> Kỳ I: {money(item.firstSemesterFee)} · {item.tuitionFitLabel}
                    </span>
                  </div>
                  <p style={{ margin: '5px 0 0', fontSize: 12.5, color: '#4d635d' }}>{item.hubtStudentInsight}</p>
                </div>
                <div style={{ textAlign: 'right' }}>
                  <strong style={{ fontSize: 20, color: '#08795d' }}>{fmt(item.totalScore, 1)}</strong>
                  <small style={{ display: 'block', fontSize: 11.5, color: '#5c726c' }}>/ 100 điểm</small>
                </div>
              </article>
            ))}
          </div>
        )}
      </section>
    </div>
  )
}

export default function ResearchPage({ admin = false }) {
  const base = '/api/v1/' + (admin ? 'admin' : 'candidate') + '/research'
  const [data, setData] = useState(null), [error, setError] = useState(''), [loading, setLoading] = useState(true)
  const [tab, setTab] = useState('demo'), [section, setSection] = useState('hubt')
  const [predictionMode, setPredictionMode] = useState(admin ? 'demo' : 'hubt')
  const [stage, setStage] = useState('test'), [importanceModel, setImportanceModel] = useState('RANDOM_FOREST')

  async function load() {
    setLoading(true); setError('')
    try {
      const r = await apiClient.get(base + '/summary')
      setData(r.data.data)
      setTab(previous => previous === 'real' && r.data.data.real ? 'real' : 'demo')
    } catch (e) { setError(errorMessage(e)) }
    finally { setLoading(false) }
  }
  useEffect(() => { load() }, [base])

  const sections = [
    ['hubt', 'Cá nhân hóa HUBT-5P', Compass],
    ['public', 'Dữ liệu mở (ĐHQG & UCI)', BookOpen],
    ['models', 'So sánh mô hình ML', BarChart3],
    ['ingestion', 'Xử lý dữ liệu', HardDrive],
    ['predict', 'Chạy dự báo', Calculator],
  ]
  const dataset = data?.[tab] || data?.demo
  const real = tab === 'real' && !!data?.real
  const total = dataset?.candidateCount || 0, count = dataset?.majorCodes?.length || 0

  function exportMetrics() {
    const url = URL.createObjectURL(new Blob([JSON.stringify(dataset, null, 2)], { type: 'application/json' }))
    const a = document.createElement('a'); a.href = url; a.download = real ? 'metrics-real.json' : 'metrics-demo.json'; a.click()
    setTimeout(() => URL.revokeObjectURL(url), 1000)
  }

  return (
    <main className="ml42-page">
      <header className="ml42-head ml46-head">
        <div className="ml46-title-icon"><FlaskConical size={28} strokeWidth={1.7} /></div>
        <div>
          <h1>Nghiên cứu Machine Learning &amp; Cá nhân hóa HUBT</h1>
          <p>Từ quy tắc chung toàn quốc / ĐHQG đến khung chọn ngành HUBT-5P 26 ngành và thực nghiệm so sánh thuật toán ML.</p>
        </div>
        <button type="button" className="ml42-btn" onClick={load} disabled={loading}>
          <RefreshCw size={17} className={loading ? 'ml46-spin' : ''} /> {loading ? 'Đang tải' : 'Tải lại'}
        </button>
      </header>
      {error && <div role="alert" className="ml42-warning">{error}</div>}
      {loading ? (
        <section className="ml42-panel ml46-loading"><RefreshCw size={22} className="ml46-spin" /> Đang tải kết quả từ backend…</section>
      ) : data ? (
        <div className="ml42-stack">
          <section className="ml42-status">
            <div className="ml42-status-icon"><Activity size={24} /></div>
            <div>
              <h2>Động cơ gợi ý đang hoạt động cho thí sinh HUBT</h2>
              <strong>{data.production?.status === 'MODEL_LOADED' ? (names[data.production.name] || data.production.name) + ' + HUBT-5P' : 'Khung cá nhân hóa HUBT-5P (5 trụ cột · 26 ngành K31)'}</strong>
              <p>{data.production?.status === 'MODEL_LOADED' ? 'Mô hình ML có nhãn thực đang chạy cùng ràng buộc tổ hợp & học phí HUBT, phiên bản ' + data.production.version + '.' : 'Kết hợp Học lực chuyên ngành, Tổ hợp vs điểm chuẩn K31 2026, DISC, Sở thích và Khung ngân sách HUBT.'}</p>
            </div>
            <span className="ml42-status-tag">{data.production?.status === 'MODEL_LOADED' ? 'ML + HUBT-5P' : 'HUBT-5P'}</span>
          </section>

          <nav className="ml46-nav" aria-label="Các khu vực nghiên cứu">
            {sections.map(([key, label, Icon]) => (
              <button type="button" key={key} aria-pressed={section === key} onClick={() => setSection(key)}>
                <Icon size={18} strokeWidth={1.8} /><span>{label}</span>
              </button>
            ))}
          </nav>

          <div className="ml46-section" key={section}>
            {section === 'hubt' && <HubtPersonalizationSection framework={data.hubtFramework} base={base} />}
            {section === 'public' && <VietnamResearch />}
            {section === 'public' && (data.publicResearch?.kind === 'PUBLIC_RESEARCH_REFERENCE' ? <PublicResearch data={data.publicResearch} /> : <section className="ml42-panel">Chưa có kết quả dữ liệu mở trên backend.</section>)}
            {section === 'models' && (dataset ? (
              <>
                <div className="ml42-toolbar">
                  <div className="ml42-tabs">
                    <button aria-pressed={!real} onClick={() => setTab('demo')}>Thực nghiệm mô phỏng</button>
                    <button aria-pressed={real} onClick={() => setTab('real')} disabled={!data.real}>Dữ liệu có nhãn thực</button>
                  </div>
                  <button className="ml42-btn" onClick={exportMetrics}><Download size={16} /> Xuất kết quả JSON</button>
                </div>
                <div className="ml42-notice">
                  <Info size={20} />
                  <div>
                    {real ? (
                      <><strong>Bộ dữ liệu được khai báo có nhãn thực</strong><p>{data.activeMatch ? 'Kết quả khớp phiên bản mô hình đang hoạt động.' : 'Kết quả chưa khớp với mô hình đang chạy; kiểm tra artifact trước khi triển khai.'}</p></>
                    ) : (
                      <><strong>Thực nghiệm kiểm chứng thuật toán ML (pipeline benchmark)</strong><p>So sánh 3 thuật toán Linear Regression, Random Forest và Gradient Boosting; có thể chạy lệnh <code>python ml/train.py --hubt-catalog ...</code> để huấn luyện đối chứng trên đủ 26 mã ngành HUBT hoặc nạp tập nhãn khảo sát thực tế.</p></>
                    )}
                  </div>
                </div>
                {data.warning && <div role="alert" className="ml42-warning">{data.warning}</div>}
                <div className="ml42-stats">
                  {[[Database, 'Hồ sơ', total], [Layers, 'Cặp hồ sơ – ngành', total * count], [FlaskConical, 'Đặc trưng', 9], [ChartNoAxesCombined, 'Thuật toán', 3]].map(([Icon, label, value]) => (
                    <div className="ml42-panel ml42-stat" key={label}><Icon size={22} /><span>{label}</span><strong>{fmt(value, 0)}</strong></div>
                  ))}
                </div>
                <section className="ml42-panel">
                  <div className="ml42-section-head"><div><h2>Quy trình thực nghiệm</h2><p>Chia theo hồ sơ thí sinh, không chia ngẫu nhiên từng cặp hồ sơ – ngành.</p></div></div>
                  <div className="ml42-flow">{['Điểm THPT + DISC', 'Tiền xử lý & chuẩn hóa', 'Huấn luyện 3 mô hình', 'Đánh giá & chọn mô hình', 'Xếp hạng Top-N'].map((s, i) => <div key={s}><span>{s}</span>{i < 4 && <ArrowRight size={18} />}</div>)}</div>
                  <div className="ml42-split">{[['Huấn luyện', dataset.splits?.train, 'train'], ['Validation', dataset.splits?.validation, 'validation'], ['Kiểm tra', dataset.splits?.test, 'test']].map(([label, n, k]) => <div key={k} className={k} style={{ flex: Number(n) || 1 }}>{label}<b>{fmt(n, 0)} hồ sơ</b></div>)}</div>
                </section>
                <section className="ml42-panel">
                  <div className="ml42-section-head">
                    <div><h2>So sánh ba mô hình</h2><p>Mô hình được chọn: <strong>{names[dataset.selected] || dataset.selected}</strong> · scikit-learn {dataset.sklearnVersion}</p></div>
                    <div className="ml42-tabs"><button aria-pressed={stage === 'test'} onClick={() => setStage('test')}>Test</button><button aria-pressed={stage === 'validation'} onClick={() => setStage('validation')}>Validation</button></div>
                  </div>
                  <MetricTable rows={dataset[stage]} selected={dataset.selected} />
                  <div className="ml42-chart-title">Top-3 Accuracy (%) — {stage === 'test' ? 'tập kiểm tra' : 'tập validation'}</div>
                  <BarChart rows={dataset[stage]} labels={names} />
                </section>
                {dataset.featureImportance?.[importanceModel] && (
                  <section className="ml42-panel">
                    <div className="ml42-section-head">
                      <div><h2>Mức độ quan trọng của đặc trưng</h2><p>Trung bình mức giảm độ bất thuần qua các cây và các ngành.</p></div>
                      <div className="ml42-tabs">{['RANDOM_FOREST', 'GRADIENT_BOOSTING'].filter(k => dataset.featureImportance[k]).map(k => <button key={k} aria-pressed={importanceModel === k} onClick={() => setImportanceModel(k)}>{names[k]}</button>)}</div>
                    </div>
                    <div className="ml42-chart">{Object.entries(dataset.featureImportance[importanceModel]).sort((a, b) => b[1] - a[1]).map(([key, v]) => <div className="ml42-chart-row" key={key}><div><span>{features[key] || key}</span><b>{pct(v * 100)}</b></div><div className="ml42-track"><i style={{ width: Math.max(0, Math.min(100, v * 100)) + '%' }} /></div></div>)}</div>
                  </section>
                )}
                <section className="ml42-panel">
                  <h2>Đóng góp của điểm THPT và DISC</h2>
                  <p>So sánh cùng thuật toán được chọn trên cùng tập kiểm tra.</p>
                  <MetricTable rows={dataset.ablation} ablation />
                  <BarChart rows={dataset.ablation} labels={groups} />
                </section>
              </>
            ) : <section className="ml42-panel">Chưa có kết quả huấn luyện mô hình.</section>)}
            {section === 'ingestion' && (data.ingestion ? (
              <section className="ml42-panel">
                <div className="ml42-section-head"><div><h2>Kiểm thử xử lý dữ liệu theo lô</h2><p>Benchmark CSV mô phỏng, chạy một máy, không dùng hồ sơ cá nhân.</p></div><Database size={25} /></div>
                <div className="ml42-ingestion">{[['Số bản ghi', fmt(data.ingestion.rows, 0)], ['Kích thước lô', fmt(data.ingestion.chunkSize, 0)], ['Số lô đã đọc', fmt(data.ingestion.batches, 0)], ['Bản ghi hợp lệ', fmt(data.ingestion.validRows, 0)], ['Bản ghi lỗi', fmt(data.ingestion.invalidRows, 0)], ['Dung lượng CSV', fmt(data.ingestion.bytes / 1e6, 2) + ' MB'], ['Thời gian ghi', fmt(data.ingestion.writeSeconds, 3) + ' s'], ['Thời gian đọc + kiểm tra', fmt(data.ingestion.readSeconds, 3) + ' s']].map(([k, v]) => <div key={k}><span>{k}</span><b>{v}</b></div>)}</div>
              </section>
            ) : <section className="ml42-panel">Chưa có kết quả kiểm thử xử lý dữ liệu.</section>)}
            {section === 'predict' && (
              <>
                {!admin && (
                  <div className="ad54-choices" aria-label="Chọn loại kết quả">
                    <button type="button" className="ml42-btn" aria-pressed={predictionMode === 'hubt'} onClick={() => setPredictionMode('hubt')}>Gợi ý HUBT-5P theo hồ sơ</button>
                    <button type="button" className="ml42-btn" aria-pressed={predictionMode === 'demo'} onClick={() => setPredictionMode('demo')}>Thí nghiệm ML mô phỏng</button>
                  </div>
                )}
                {!admin && predictionMode === 'hubt' ? <HubtResearchRecommendationsV54 /> : (
                  <>
                    <div className="ml42-notice"><Info size={18} /><div><strong>Thí nghiệm hồi quy tuyến tính (mô phỏng kỹ thuật)</strong><p>Dùng để kiểm chứng suy luận ML trong Java; để xem 26 ngành HUBT thật, chuyển sang mục “Cá nhân hóa HUBT-5P”.</p></div></div>
                    <ResearchProfilePrediction admin={admin} />
                  </>
                )}
              </>
            )}
          </div>
          {!admin && <Link className="ml42-return" to="/candidate/recommendations">Quay lại gợi ý ngành HUBT-5P <ArrowRight size={16} /></Link>}
        </div>
      ) : !error ? (
        <section className="ml42-panel">Chưa nhận được kết quả nghiên cứu.</section>
      ) : null}
    </main>
  )
}
