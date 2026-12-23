import { useEffect, useMemo, useState } from 'react'
import { Link } from 'react-router-dom'
import {
  ArrowRight, Search, GraduationCap, Code2, BriefcaseBusiness, HeartPulse,
  Palette, Languages, Scale, BookOpen, ExternalLink, Check, X,
  Car, Cpu, Building2, Leaf,
} from 'lucide-react'
import { getPublicMajors } from '../services/publicHomeApi'
import './HubtCatalogV49.css'
import { AdmissionFactsV54, AdmissionSourcesV54 } from '../components/AdmissionFactsV54'
import { money2026, points2026 } from '../services/admission2026'

const fold = s => String(s ?? '').normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().replace(/đ/g, 'd')
const money = n => n == null ? '—' : new Intl.NumberFormat('vi-VN').format(n) + ' đ'

function iconFor(code, group) {
  if (code === '7480201') return Code2
  if (code === '7510205') return Car
  if (code === '7510203' || code === '7510301') return Cpu
  if (code === '7580201' || code === '7580106') return Building2
  if (code === '7510406' || code === '7850101') return Leaf
  return ({
    'Công nghệ & kỹ thuật': Cpu,
    'Kinh tế & kinh doanh': BriefcaseBusiness,
    'Sức khỏe': HeartPulse,
    'Sáng tạo & thiết kế': Palette,
    'Ngôn ngữ & du lịch': Languages,
    'Luật & quản lý công': Scale,
  }[group] || GraduationCap)
}

const toneFor = g => ({
  'Công nghệ & kỹ thuật': 'tech',
  'Kinh tế & kinh doanh': 'business',
  'Sức khỏe': 'health',
  'Sáng tạo & thiết kế': 'arts',
  'Ngôn ngữ & du lịch': 'language',
  'Luật & quản lý công': 'law',
}[g] || 'tech')

export default function PublicMajorsPage() {
  const [rows, setRows] = useState([])
  const [busy, setBusy] = useState(true)
  const [error, setError] = useState('')
  const [q, setQ] = useState('')
  const [group, setGroup] = useState('')
  const [combo, setCombo] = useState('')
  const [sort, setSort] = useState('name')
  const [selected, setSelected] = useState([])

  async function load() {
    setBusy(true)
    setError('')
    try { setRows(await getPublicMajors()) }
    catch (e) { setError(e?.response?.data?.message || 'Không tải được danh mục ngành học.') }
    finally { setBusy(false) }
  }
  useEffect(() => { load() }, [])

  const official = rows.filter(r => r.official)
  const groups = [...new Set(official.map(r => r.official.group))].sort((a, b) => a.localeCompare(b, 'vi'))
  const combos = [...new Set(official.flatMap(r => r.official.combinations))].sort()
  const items = useMemo(() => rows.filter(r => {
    const o = r.official
    return (!group || o?.group === group)
      && (!combo || o?.combinations.includes(combo))
      && fold([o?.name || r.majorName, r.majorCode, o?.overview, o?.group].join(' ')).includes(fold(q.trim()))
  }).sort((a, b) => sort === 'fee'
    ? (a.official?.firstSemesterFee ?? Infinity) - (b.official?.firstSemesterFee ?? Infinity)
    : sort === 'quota'
    ? (b.official?.quota ?? -1) - (a.official?.quota ?? -1)
    : (a.official?.name || a.majorName).localeCompare(b.official?.name || b.majorName, 'vi')), [rows, q, group, combo, sort])

  const comparison = rows.filter(r => selected.includes(r.majorId))
  function select(id) {
    setSelected(p => p.includes(id) ? p.filter(x => x !== id) : p.length < 3 ? [...p, id] : p)
  }

  return (
    <main className="hc49">
      <header className="hc49-hero">
        <div>
          <div className="hc49-kicker"><GraduationCap size={19} /> Tuyển sinh đại học chính quy · 2026</div>
          <h1>Khám phá 26 ngành học,<br /><em>tìm hướng đi của bạn.</em></h1>
          <p>Tra cứu tổ hợp xét tuyển, điểm chuẩn K31, thời gian đào tạo và học phí từng kỳ. Chọn tối đa 3 ngành để so sánh trực tiếp.</p>
          <Link className="hc49-btn" to="/candidate/recommendations">Gợi ý ngành HUBT-5P cho tôi <ArrowRight size={17} /></Link>
        </div>
        <div className="hc49-hero-aside">
          <BookOpen size={36} />
          <strong>{busy ? '…' : official.length}</strong>
          <span>Mã ngành chính quy K31 2026</span>
          {official[0] && <a href={official[0].official.source} target="_blank" rel="noreferrer">Thông tin tuyển sinh HUBT <ExternalLink size={14} /></a>}
        </div>
      </header>

      <section className="hc49-filter" style={{ gridTemplateColumns: 'minmax(220px, 1.8fr) minmax(150px, 1fr) minmax(150px, 1fr)' }}>
        <label className="hc49-search">
          <Search size={20} />
          <input aria-label="Tìm ngành" placeholder="Tìm tên ngành, mã ngành..." value={q} onChange={e => setQ(e.target.value)} />
          {q && <button type="button" aria-label="Xóa tìm kiếm" onClick={() => setQ('')}><X size={17} /></button>}
        </label>
        <label>
          <select aria-label="Tổ hợp xét tuyển" value={combo} onChange={e => setCombo(e.target.value)}>
            <option value="">Tất cả tổ hợp</option>
            {combos.map(c => <option key={c} value={c}>Tổ hợp {c}</option>)}
          </select>
        </label>
        <label>
          <select aria-label="Sắp xếp" value={sort} onChange={e => setSort(e.target.value)}>
            <option value="name">Sắp xếp: Tên A–Z</option>
            <option value="fee">Sắp xếp: Học phí thấp trước</option>
            <option value="quota">Sắp xếp: Chỉ tiêu cao trước</option>
          </select>
        </label>
      </section>

      <div className="hc49-chips" role="tablist" aria-label="Lọc theo nhóm lĩnh vực">
        <button type="button" className={!group ? 'active' : ''} onClick={() => setGroup('')}>Tất cả ({official.length})</button>
        {groups.map(g => (
          <button type="button" key={g} className={group === g ? 'active' : ''} onClick={() => setGroup(g)}>{g}</button>
        ))}
      </div>

      <div className="hc49-heading">
        <div>
          <h2>Danh mục ngành đào tạo</h2>
          <p>{busy ? 'Đang tải…' : items.length + ' ngành phù hợp bộ lọc'}</p>
        </div>
        {selected.length > 0 ? (
          <a href="#hubt-major-compare" style={{ fontWeight: 700, color: '#08795d', textDecoration: 'none', padding: '6px 12px', borderRadius: 999, background: '#e7f6ef', border: '1px solid #9fd8be' }}>
            Xem bảng so sánh ({selected.length}/3) ↓
          </a>
        ) : (
          <span style={{ fontSize: 13, color: '#5c726c' }}>Bấm “So sánh” trên thẻ ngành (tối đa 3)</span>
        )}
      </div>

      {error && <div role="alert" className="hc49-notice">{error} <button type="button" onClick={load}>Thử lại</button></div>}

      {busy ? (
        <div className="hc49-grid">{[0, 1, 2, 3, 4, 5].map(i => <div key={i} className="hc49-skeleton" />)}</div>
      ) : (
        <div className="hc49-grid">
          {items.map(r => {
            const o = r.official
            const Icon = iconFor(r.majorCode, o?.group)
            return (
              <article className={'hc49-card ' + toneFor(o?.group)} key={r.majorId}>
                <div className="hc49-card-top">
                  <div className="hc49-icon"><Icon size={25} /></div>
                  <span className="hc49-code">{r.majorCode}</span>
                  <button type="button" className={'hc49-compare ' + (selected.includes(r.majorId) ? 'active' : '')} onClick={() => select(r.majorId)} disabled={selected.length === 3 && !selected.includes(r.majorId)} title="Thêm vào bảng so sánh">
                    {selected.includes(r.majorId) ? <Check size={16} /> : null}
                    {selected.includes(r.majorId) ? 'Đã chọn' : 'So sánh'}
                  </button>
                </div>
                <div className="hc49-group">{o?.group || 'Ngành đào tạo HUBT'}</div>
                <h3>{o?.name || r.majorName}</h3>
                <p>{o?.overview || r.description || 'Thông tin ngành đang được cập nhật.'}</p>
                {o ? (
                  <>
                    <div className="hc49-data">
                      <div><small>Thời gian</small><b>{o.semesters / 2} năm</b></div>
                      <div><small>Chỉ tiêu 2026</small><b>{o.quota}</b></div>
                    </div>
                    <AdmissionFactsV54 official={o} compact />
                    <div className="hc49-combos">
                      {o.combinations.slice(0, 5).map(c => <span key={c}>{c}</span>)}
                      {o.combinations.length > 5 && <span title={o.combinations.slice(5).join(', ')}>+{o.combinations.length - 5} tổ hợp</span>}
                    </div>
                  </>
                ) : (
                  <div className="hc49-notice">Chưa có nguồn xác minh.</div>
                )}
                <Link className="hc49-card-link" to={'/majors/' + r.majorId}>Xem chi tiết ngành <ArrowRight size={18} /></Link>
              </article>
            )
          })}
        </div>
      )}

      {!busy && !error && !items.length && (
        <div className="hc49-notice">Không tìm thấy ngành phù hợp. <button type="button" onClick={() => { setQ(''); setGroup(''); setCombo('') }}>Xóa bộ lọc</button></div>
      )}

      {comparison.length > 0 && (
        <section id="hubt-major-compare" className="hc49-comparison">
          <div className="hc49-heading">
            <h2>So sánh ngành học ({comparison.length})</h2>
            <button type="button" onClick={() => setSelected([])}>Bỏ chọn tất cả</button>
          </div>
          <div className="hc49-tablewrap">
            <table>
              <thead>
                <tr>
                  <th>Tiêu chí</th>
                  {comparison.map(r => (
                    <th key={r.majorId}>
                      {r.official?.name || r.majorName}
                      <button type="button" aria-label="Bỏ chọn" onClick={() => select(r.majorId)}><X size={14} /></button>
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {[
                  ['Mã ngành', r => r.majorCode],
                  ['Thời gian', r => r.official ? r.official.semesters / 2 + ' năm' : '—'],
                  ['Chỉ tiêu dự kiến', r => r.official?.quota ?? '—'],
                  ['Học phí kỳ I K31', r => money2026(r.official?.firstSemesterFee)],
                  ['Tổng nhập học (gồm BHYT)', r => money2026(r.official?.initialPayment)],
                  ['Điểm THPT 2026*', r => points2026(r.official?.cutoffExam)],
                  ['Điểm học bạ 2026*', r => points2026(r.official?.cutoffTranscript)],
                  ['Học phí/tín chỉ', r => money(r.official?.tuitionPerCredit)],
                  ['Tổ hợp xét tuyển', r => r.official?.combinations.join(', ') || '—'],
                  ['Nghề nghiệp tham khảo', r => r.official?.careers || '—'],
                ].map(([title, format]) => (
                  <tr key={title}>
                    <th>{title}</th>
                    {comparison.map(r => <td key={r.majorId}>{format(r)}</td>)}
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </section>
      )}

      <AdmissionSourcesV54 />
      <div className="hc49-source">
        Chỉ tiêu và học phí theo thông báo tuyển sinh đại học chính quy HUBT năm 2026. {official[0] && <a href={official[0].official.cutoffSource} target="_blank" rel="noreferrer">Xem thông báo điểm trúng tuyển chính thức <ExternalLink size={14} /></a>}
      </div>
    </main>
  )
}
