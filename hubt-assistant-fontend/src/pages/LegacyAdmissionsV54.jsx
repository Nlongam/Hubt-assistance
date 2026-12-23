import {
  ArrowRight,
  CalendarDays,
  Filter,
  GraduationCap,
  Search,
  Sparkles,
  Target,
  WalletCards,
} from 'lucide-react'
import { useEffect, useState } from 'react'
import { Link, useSearchParams } from 'react-router-dom'
import {
  getPublicHome,
  normalizeMajor,
  searchPublicAdmissions,
} from '../services/publicHomeApi'
import './PublicAdmissionsPage.v15.css'

const nf = new Intl.NumberFormat('vi-VN')

function money(value) {
  const n = Number(value || 0)
  return n ? `${nf.format(n)} đ` : 'Đang cập nhật'
}

export default function PublicAdmissionsPage() {
  const [params] = useSearchParams()
  const [meta, setMeta] = useState({ admissionYears: [], admissionMethods: [] })
  const [query, setQuery] = useState({
    keyword: params.get('keyword') || '',
    admissionYearId: params.get('year') || '',
    admissionMethodId: params.get('method') || '',
    minCutoff: '',
    maxCutoff: '',
  })
  const [data, setData] = useState({ content: [], totalElements: 0 })
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')

  async function load(next = query) {
    setLoading(true)
    setError('')

    try {
      setData(await searchPublicAdmissions({ ...next, size: 18 }))
    } catch (e) {
      setError(e?.response?.data?.message || 'Không thể tải dữ liệu tuyển sinh.')
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    getPublicHome().then(setMeta).catch(() => {})
    load(query)
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])

  return (
    <main className="hubt-admission-page">
      <section className="hubt-admission-hero">
        <div>
          <span className="hubt-admission-kicker"><Sparkles /> TUYỂN SINH HUBT</span>
          <h1>Tra cứu tuyển sinh <em>nhanh và rõ ràng</em></h1>
          <p>
            Tìm ngành, phương thức xét tuyển, học phí, chỉ tiêu và mức điểm dự kiến
            từ dữ liệu đang được quản trị trên HUBT Assistant.
          </p>
        </div>

        <div className="hubt-admission-hero__badge">
          <GraduationCap />
          <strong>Dữ liệu tuyển sinh</strong>
          <span>Cập nhật từ backend HUBT</span>
        </div>
      </section>

      <section className="hubt-admission-filter">
        <div className="hubt-admission-filter__head">
          <div>
            <Filter />
            <span>
              <strong>Bộ lọc tra cứu</strong>
              <small>Thu hẹp kết quả theo nhu cầu của bạn</small>
            </span>
          </div>

          <button
            type="button"
            className="hubt-admission-reset"
            onClick={() => {
              const reset = {
                keyword: '',
                admissionYearId: '',
                admissionMethodId: '',
                minCutoff: '',
                maxCutoff: '',
              }
              setQuery(reset)
              load(reset)
            }}
          >
            Đặt lại
          </button>
        </div>

        <form
          className="hubt-admission-filter__grid"
          onSubmit={(e) => {
            e.preventDefault()
            load()
          }}
        >
          <label className="field keyword">
            <span>Từ khóa</span>
            <div className="field-control has-icon">
              <Search />
              <input
                value={query.keyword}
                onChange={(e) => setQuery({ ...query, keyword: e.target.value })}
                placeholder="Tên ngành hoặc mã ngành..."
              />
            </div>
          </label>

          <label className="field year">
            <span>Năm tuyển sinh</span>
            <select
              value={query.admissionYearId}
              onChange={(e) => setQuery({ ...query, admissionYearId: e.target.value })}
            >
              <option value="">Tất cả năm</option>
              {(meta.admissionYears || []).map((x) => (
                <option key={x.id} value={x.id}>{x.year}</option>
              ))}
            </select>
          </label>

          <label className="field method">
            <span>Phương thức</span>
            <select
              value={query.admissionMethodId}
              onChange={(e) => setQuery({ ...query, admissionMethodId: e.target.value })}
            >
              <option value="">Tất cả phương thức</option>
              {(meta.admissionMethods || []).map((x) => (
                <option key={x.id} value={x.id}>{x.name}</option>
              ))}
            </select>
          </label>

          <label className="field score">
            <span>Điểm từ</span>
            <input
              type="number"
              step="0.1"
              value={query.minCutoff}
              onChange={(e) => setQuery({ ...query, minCutoff: e.target.value })}
              placeholder="0"
            />
          </label>

          <label className="field score">
            <span>Đến</span>
            <input
              type="number"
              step="0.1"
              value={query.maxCutoff}
              onChange={(e) => setQuery({ ...query, maxCutoff: e.target.value })}
              placeholder="30"
            />
          </label>

          <button className="hubt-admission-submit" type="submit">
            <Search />
            Tìm kiếm
          </button>
        </form>
      </section>

      <section className="hubt-admission-results">
        <div className="hubt-admission-results__head">
          <div>
            <span>KẾT QUẢ</span>
            <h2>{loading ? 'Đang tải...' : `${data.totalElements || 0} kế hoạch tuyển sinh`}</h2>
          </div>
          <p>Dữ liệu phù hợp với bộ lọc hiện tại</p>
        </div>

        {error && <div className="hubt-admission-error">{error}</div>}

        <div className="hubt-admission-grid">
          {loading
            ? Array.from({ length: 6 }).map((_, i) => (
                <div className="hubt-admission-skeleton" key={i} />
              ))
            : (data.content || []).map((raw, i) => {
                const m = normalizeMajor(raw)

                return (
                  <article className="hubt-admission-card" key={m.id || m.majorId || i}>
                    <div className="hubt-admission-card__top">
                      <div className="hubt-admission-card__icon"><GraduationCap /></div>
                      <div>
                        <small>{m.code || 'HUBT'}</small>
                        <h3>{m.name || 'Ngành đào tạo'}</h3>
                        <p>{m.faculty || m.program || 'Trường Đại học Kinh doanh và Công nghệ Hà Nội'}</p>
                      </div>
                    </div>

                    <div className="hubt-admission-card__stats">
                      <div>
                        <CalendarDays />
                        <span>Năm tuyển sinh</span>
                        <b>{m.year || '—'}</b>
                      </div>
                      <div>
                        <WalletCards />
                        <span>Học phí</span>
                        <b>{money(m.tuitionFee)}</b>
                      </div>
                      <div>
                        <Target />
                        <span>Điểm dự kiến</span>
                        <b>{m.expectedCutoff ?? '—'}</b>
                      </div>
                    </div>

                    <div className="hubt-admission-card__bottom">
                      <span className={m.applicationOpen ? 'open' : 'closed'}>
                        {m.applicationOpen ? 'Đang nhận hồ sơ' : 'Tạm đóng'}
                      </span>

                      <Link to={`/majors/${m.majorId || m.id}`}>
                        Xem chi tiết <ArrowRight />
                      </Link>
                    </div>
                  </article>
                )
              })}
        </div>
      </section>
    </main>
  )
}
