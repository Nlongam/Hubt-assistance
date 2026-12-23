import { useEffect, useMemo, useState } from 'react'
import { Link, useSearchParams } from 'react-router-dom'
import { GraduationCap, ArrowRight } from 'lucide-react'
import { getPublicMajors } from '../services/publicHomeApi'
import { money2026, points2026, OFFICIAL_MAJOR_COUNT } from '../services/admission2026'
import { AdmissionSourcesV54 } from '../components/AdmissionFactsV54'
import LegacyAdmissions from './LegacyAdmissionsV54'
import './HubtCatalogV49.css'

const fold = s => String(s ?? '').normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/đ/gi, 'd').toLowerCase()

export default function PublicAdmissionsPage() {
  const [params] = useSearchParams()
  const [rows, setRows] = useState([])
  const [busy, setBusy] = useState(true)
  const [error, setError] = useState('')
  const [keyword, setKeyword] = useState(params.get('keyword') || '')
  const [method, setMethod] = useState('exam')
  const [min, setMin] = useState('')
  const [max, setMax] = useState('')
  const [legacy, setLegacy] = useState(false)

  async function load() {
    setBusy(true)
    setError('')
    try { setRows(await getPublicMajors()) }
    catch (e) { setError(e?.response?.data?.message || 'Không tải được danh mục HUBT.') }
    finally { setBusy(false) }
  }
  useEffect(() => { load() }, [])

  const known = rows.filter(r => r.official?.firstSemesterFee != null)
  const invalidRange = min !== '' && max !== '' && Number(min) > Number(max)
  const filtered = useMemo(() => known.filter(r => {
    const o = r.official
    const score = method === 'exam' ? o.cutoffExam : o.cutoffTranscript
    return !invalidRange
      && fold(o.code + ' ' + o.name).includes(fold(keyword.trim()))
      && (min === '' || score >= Number(min))
      && (max === '' || score <= Number(max))
  }).sort((a, b) => a.official.name.localeCompare(b.official.name, 'vi')), [known, keyword, method, min, max, invalidRange])

  if (legacy) {
    return (
      <>
        <div className="hc49" style={{ paddingBottom: 0 }}>
          <button className="hc49-btn" onClick={() => setLegacy(false)}>← Quay lại bảng điểm chuẩn &amp; học phí K31</button>
          <p>Dữ liệu tra cứu nâng cao theo kế hoạch tuyển sinh từng năm.</p>
        </div>
        <LegacyAdmissions />
      </>
    )
  }

  return (
    <main className="hc49">
      <header className="hc49-hero">
        <div>
          <div className="hc49-kicker"><GraduationCap size={20} /> Tuyển sinh đại học chính quy · K31 · 2026</div>
          <h1>Tra cứu điểm chuẩn và học phí</h1>
          <p>Đối chiếu điểm trúng tuyển đợt 1, học phí kỳ I và tổng chi phí nhập học theo 26 mã ngành chính quy tại HUBT.</p>
          <div style={{ display: 'flex', flexWrap: 'wrap', gap: 10 }}>
            <Link className="hc49-btn" to="/majors">Khám phá 26 ngành học <ArrowRight size={16} /></Link>
            <Link className="hc49-btn" to="/candidate/recommendations" style={{ background: '#fff', color: '#08795d', border: '1px solid #08795d' }}>Kiểm tra mức phù hợp HUBT-5P</Link>
          </div>
        </div>
        <div className="hc49-hero-aside">
          <GraduationCap size={32} />
          <strong>{busy ? '…' : known.length}</strong>
          <span>ngành đã đối chiếu / {OFFICIAL_MAJOR_COUNT}</span>
        </div>
      </header>

      <section className="hc49-comparison">
        <div className="hc49-heading">
          <div>
            <h2>Điểm trúng tuyển đợt 1 và học phí K31</h2>
            <p>Tổng hợp từ thông báo chính thức ngày 11/08/2026 (thang điểm 30).</p>
          </div>
        </div>

        <div className="ad54-catalog-controls">
          <label>
            Tìm ngành
            <input value={keyword} onChange={e => setKeyword(e.target.value)} placeholder="Tên ngành hoặc mã ngành (VD: 7480201)" />
          </label>
          <label>
            Phương thức xét tuyển
            <select value={method} onChange={e => { setMethod(e.target.value); setMin(''); setMax('') }}>
              <option value="exam">100 – Thi tốt nghiệp THPT</option>
              <option value="transcript">200 – Học bạ THPT</option>
            </select>
          </label>
          <label>
            Điểm từ
            <input type="number" min="0" max="30" step=".1" placeholder="VD: 15" value={min} onChange={e => setMin(e.target.value)} />
          </label>
          <label>
            Điểm đến
            <input type="number" min="0" max="30" step=".1" placeholder="VD: 25" value={max} onChange={e => setMax(e.target.value)} />
          </label>
        </div>

        {invalidRange && <p role="alert">Điểm từ phải nhỏ hơn hoặc bằng điểm đến.</p>}
        {error && <div role="alert" className="hc49-notice">{error} <button type="button" onClick={load}>Thử lại</button></div>}

        {busy ? (
          <p>Đang tải dữ liệu tuyển sinh…</p>
        ) : (
          <>
            <p style={{ display: 'flex', justifyContent: 'space-between', flexWrap: 'wrap', gap: 8 }}>
              <span>Hiển thị <strong>{filtered.length}</strong> ngành phù hợp bộ lọc</span>
              <small style={{ color: '#617670' }}>Vuốt ngang bảng nếu xem trên màn hình nhỏ →</small>
            </p>
            <div className="ad54-table-wrap">
              <table className="ad54-table">
                <thead>
                  <tr>
                    <th>Ngành đào tạo / Mã ngành</th>
                    <th style={{ textAlign: 'right' }}>Điểm {method === 'exam' ? 'THPT' : 'học bạ'}*</th>
                    <th style={{ textAlign: 'right' }}>Học phí kỳ I</th>
                    <th style={{ textAlign: 'right' }}>Tổng nhập học (gồm BHYT)</th>
                    <th style={{ textAlign: 'right' }}>Chỉ tiêu dự kiến</th>
                  </tr>
                </thead>
                <tbody>
                  {filtered.map(r => {
                    const o = r.official
                    return (
                      <tr key={r.majorId}>
                        <td>
                          <Link to={'/majors/' + r.majorId} style={{ textDecoration: 'none', fontWeight: 650 }}>{o.name}</Link>
                          <small>{o.code}</small>
                        </td>
                        <td style={{ textAlign: 'right', fontWeight: 700, fontVariantNumeric: 'tabular-nums' }}>{points2026(method === 'exam' ? o.cutoffExam : o.cutoffTranscript)}</td>
                        <td style={{ textAlign: 'right', fontVariantNumeric: 'tabular-nums' }}>{money2026(o.firstSemesterFee)}</td>
                        <td style={{ textAlign: 'right', fontVariantNumeric: 'tabular-nums' }}>{money2026(o.initialPayment)}</td>
                        <td style={{ textAlign: 'right', fontVariantNumeric: 'tabular-nums' }}>{o.quota}</td>
                      </tr>
                    )
                  })}
                </tbody>
              </table>
            </div>
          </>
        )}

        <AdmissionSourcesV54 />
        <p style={{ fontSize: 13, color: '#586d67' }}>
          Ngành năng khiếu, khối Sức khỏe, Luật và phương thức TSA/HSA cần đối chiếu thêm điều kiện quy đổi trong đề án tuyển sinh chính thức của nhà trường.
        </p>
        <button type="button" onClick={() => setLegacy(true)} style={{ background: 'transparent', border: '1px solid #cddbd5', borderRadius: 9, padding: '7px 12px', fontSize: 13, color: '#39554d' }}>
          Tra cứu kế hoạch tuyển sinh các năm khác
        </button>
      </section>
    </main>
  )
}
