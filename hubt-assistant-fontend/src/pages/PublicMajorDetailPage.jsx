import {
  ArrowLeft,
  ArrowRight,
  BadgeDollarSign,
  BookOpen,
  Briefcase,
  CalendarDays,
  CheckCircle2,
  GraduationCap,
  Layers3,
  Target,
} from 'lucide-react'
import {
  useEffect,
  useMemo,
  useState,
} from 'react'
import {
  Link,
  useParams,
  useSearchParams,
} from 'react-router-dom'
import {
  getPublicMajorDetail,
} from '../services/publicHomeApi'
import './PublicMajorDetailPage.v14.css'
import './HubtCatalogV49.css'
import {AdmissionFactsV54,AdmissionSourcesV54} from '../components/AdmissionFactsV54'

const money = new Intl.NumberFormat('vi-VN')

function safe(value, fallback = 'Đang cập nhật') {
  return value || fallback
}

export default function PublicMajorDetailPage() {
  const { majorId } = useParams()
  const [searchParams, setSearchParams] = useSearchParams()

  const [data, setData] = useState(null)
  const [years, setYears] = useState([])
  const [yearId, setYearId] = useState(
    searchParams.get('admissionYearId') || ''
  )
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')

  async function loadDetail(nextYearId = yearId) {
    setLoading(true)
    setError('')

    try {
      const detail = await getPublicMajorDetail(
        majorId,
        nextYearId || ''
      )

      setData(detail)

      const availableYears =
        detail?.availableYears ?? []
      setYears(availableYears)

      const selectedId =
        detail?.selectedAdmissionYear?.id || ''
      setYearId(selectedId)

      if (selectedId) {
        setSearchParams(
          { admissionYearId: selectedId },
          { replace: true }
        )
      } else {
        setSearchParams({}, { replace: true })
      }
    } catch (e) {
      setError(
        e?.response?.data?.message ||
          e?.message ||
          'Không tải được chi tiết ngành.'
      )
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    loadDetail(searchParams.get('admissionYearId') || '')
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [majorId])

  const major = data?.major || {}
  const plans = useMemo(() => data?.plans || [], [data])
  const selectedYear = data?.selectedAdmissionYear

  if (loading) {
    return (
      <main className="hubt-major-detail-page">
        <section className="hubt-major-detail-loading">
          Đang tải dữ liệu ngành...
        </section>
      </main>
    )
  }

  if (error) {
    return (
      <main className="hubt-major-detail-page">
        <div className="hubt-major-detail-topbar">
          <Link className="hubt-major-detail-back" to="/majors">
            <ArrowLeft />
            Quay lại danh sách ngành
          </Link>
        </div>

        <section className="hubt-major-detail-error">{error}</section>
      </main>
    )
  }

  const official=major.official
  if(official) return <main className="hc49 hc49-detail">
    <Link className="hc49-back" to="/majors"><ArrowLeft size={18}/> Tất cả ngành học</Link>
    <header className="hc49-hero"><div><div className="hc49-kicker"><GraduationCap size={19}/> {official.group} · {official.code}</div><h1>{official.name}</h1><p>{official.overview}</p><Link className="hc49-btn" to="/candidate/recommendations">Kiểm tra mức phù hợp <Target size={17}/></Link></div><div className="hc49-hero-aside"><GraduationCap size={36}/><strong>{official.semesters/2} năm</strong><span>Thời gian đào tạo tham khảo · {official.semesters} học kỳ</span></div></header>
    <div className="hc49-detail-stats"><article><CalendarDays size={22}/><small>Chỉ tiêu dự kiến 2026</small><b>{official.quota}</b></article><article><BadgeDollarSign size={22}/><small>Học phí / tín chỉ (tham khảo)</small><b>{money.format(official.tuitionPerCredit)} đ</b></article><article><BadgeDollarSign size={22}/><small>Học phí TB dự kiến / kỳ</small><b>{money.format(official.tuitionPerSemester)} đ</b></article></div>
    <section className="hc49-comparison"><h2>Điểm trúng tuyển và chi phí nhập học K31</h2><AdmissionFactsV54 official={official}/><AdmissionSourcesV54/></section>
    <div className="hc49-detail-columns"><section className="hc49-comparison"><h2>Tổ hợp xét tuyển năm 2026</h2><div className="hc49-combos hc49-large-combos">{official.combinations.map(c=><span key={c}>{c}</span>)}</div>{official.specialties&&<ul>{official.specialties.map(v=><li key={v}>{v}</li>)}</ul>}<h3>Phương thức xét tuyển</h3><ul>{official.methods?.map(v=><li key={v}>{v}</li>)}</ul><p>Điều kiện, phương thức và ngưỡng đầu vào còn phụ thuộc ngành, năm và quy định của trường. Không dùng điểm định hướng thay cho điểm xét tuyển.</p><a href={official.source} target="_blank" rel="noreferrer">Xem đề án tuyển sinh và danh mục môn <ArrowRight size={15}/></a><a href={official.cutoffSource} target="_blank" rel="noreferrer">Xem thông báo điểm trúng tuyển năm 2026 <ArrowRight size={15}/></a></section><section className="hc49-comparison"><h2>Định hướng nghề nghiệp</h2><p>{official.careers}.</p><p>{major.learningOutcomes||'Xem chương trình và chuẩn đầu ra tại website trường để biết nội dung đào tạo cụ thể.'}</p><small>Gợi ý nghề nghiệp tổng hợp, không phải cam kết việc làm.</small></section></div>
    <footer className="hc49-source">Nguồn chỉ tiêu, học phí bình quân và tổ hợp: thông tin tuyển sinh chính quy HUBT 2026 (19/05/2026). Chi phí kỳ I được đối chiếu riêng theo thông báo tháng 8. Không xác nhận còn đợt nhận hồ sơ. Điểm chuẩn không được suy ra từ dữ liệu định hướng.</footer>
    </main>
  return (
    <main className="hubt-major-detail-page">
      <div className="hubt-major-detail-topbar">
        <Link className="hubt-major-detail-back" to="/majors">
          <ArrowLeft />
          Quay lại danh sách ngành
        </Link>

        <label className="hubt-major-detail-year">
          <CalendarDays />
          <span>Năm tuyển sinh</span>
          <select
            value={yearId}
            onChange={(e) => loadDetail(e.target.value)}
          >
            {(years || []).map((year) => (
              <option key={year.id} value={year.id}>
                {year.year}
                {year.status ? ` · ${year.status}` : ''}
              </option>
            ))}
          </select>
        </label>
      </div>

      <section className="hubt-major-detail-hero">
        <div className="hubt-major-detail-hero__media">
          {major.thumbnailUrl ? (
            <img src={major.thumbnailUrl} alt={major.name || 'Ngành học'} />
          ) : (
            <div className="hubt-major-detail-hero__placeholder">
              <GraduationCap />
            </div>
          )}
          <div className="hubt-major-detail-hero__overlay" />
        </div>

        <div className="hubt-major-detail-hero__content">
          <div className="hubt-major-detail-code">{major.code || 'HUBT'}</div>

          <h1>{safe(major.displayTitle || major.name, 'Ngành đào tạo')}</h1>

          <p>
            {safe(
              major.description,
              'Khám phá thông tin đào tạo, định hướng nghề nghiệp và kế hoạch tuyển sinh của ngành tại HUBT.'
            )}
          </p>

          <div className="hubt-major-detail-meta">
            <span>
              <Layers3 />
              {safe(major.facultyName, 'Đang cập nhật khoa')}
            </span>
            <span>
              <GraduationCap />
              {safe(major.degreeLevel, 'BACHELOR')}
            </span>
            <span>
              <CalendarDays />
              {major.durationYears ? `${major.durationYears} năm` : 'Đang cập nhật thời gian'}
            </span>
          </div>
        </div>
      </section>

      <section className="hubt-major-detail-cards">
        <article className="hubt-major-detail-card">
          <div className="hubt-major-detail-card__icon">
            <BookOpen />
          </div>
          <div>
            <h3>Thông tin ngành</h3>
            <ul>
              <li>
                <b>Khoa:</b> {safe(major.facultyName)}
              </li>
              <li>
                <b>Bậc đào tạo:</b> {safe(major.degreeLevel, 'BACHELOR')}
              </li>
              <li>
                <b>Thời gian học:</b>{' '}
                {major.durationYears ? `${major.durationYears} năm` : 'Đang cập nhật'}
              </li>
              <li>
                <b>Nhóm ngành:</b> {safe(major.shortDescription)}
              </li>
            </ul>
          </div>
        </article>

        <article className="hubt-major-detail-card">
          <div className="hubt-major-detail-card__icon">
            <Briefcase />
          </div>
          <div>
            <h3>Định hướng nghề nghiệp</h3>
            <p>
              {safe(
                major.careerOpportunities || major.learningOutcomes,
                'Thông tin về chuẩn đầu ra, hướng nghề nghiệp và cơ hội phát triển của ngành sẽ được admin cập nhật trong khu vực quản trị.'
              )}
            </p>
          </div>
        </article>
      </section>

      <section className="hubt-major-plan-section">
        <div className="hubt-major-plan-section__head">
          <div>
            <span>KẾ HOẠCH TUYỂN SINH</span>
            <h2>Tuyển sinh theo năm</h2>
          </div>
          <p>
            {selectedYear?.year ? `Dữ liệu năm ${selectedYear.year}` : 'Dữ liệu tuyển sinh'}
          </p>
        </div>

        {plans.length ? (
          <div className="hubt-major-plan-grid">
            {plans.map((plan, index) => (
              <article className="hubt-major-plan-card" key={plan.id || index}>
                <div className="hubt-major-plan-card__top">
                  <div>
                    <strong>{plan.year || selectedYear?.year || 'Năm tuyển sinh'}</strong>
                    <span>
                      {plan.applicationOpen === false ? 'Tạm đóng nhận hồ sơ' : 'Đang mở nhận hồ sơ'}
                    </span>
                  </div>

                  <em className={plan.applicationOpen === false ? 'closed' : 'open'}>
                    <CheckCircle2 />
                    {plan.applicationOpen === false ? 'CLOSED' : 'OPEN'}
                  </em>
                </div>

                <div className="hubt-major-plan-stats">
                  <div>
                    <GraduationCap />
                    <small>Chỉ tiêu</small>
                    <b>{plan.totalQuota ?? '—'}</b>
                  </div>
                  <div>
                    <BadgeDollarSign />
                    <small>Học phí</small>
                    <b>
                      {plan.tuitionFee
                        ? `${money.format(Number(plan.tuitionFee))} đ`
                        : 'Đang cập nhật'}
                    </b>
                  </div>
                  <div>
                    <Target />
                    <small>Điểm dự kiến</small>
                    <b>{plan.expectedCutoff ?? '—'}</b>
                  </div>
                </div>

                {Array.isArray(plan.methods) && plan.methods.length > 0 ? (
                  <div className="hubt-major-plan-methods">
                    {plan.methods.map((method) => (
                      <span key={method.id || method.methodName}>
                        {method.methodName}
                        {method.minimumScore != null
                          ? ` · tối thiểu ${method.minimumScore}`
                          : ''}
                      </span>
                    ))}
                  </div>
                ) : (
                  <div className="hubt-major-plan-empty-text">
                    Chưa có phương thức xét tuyển chi tiết cho kế hoạch này.
                  </div>
                )}
              </article>
            ))}
          </div>
        ) : (
          <div className="hubt-major-plan-empty">
            <strong>Chưa có kế hoạch tuyển sinh cho năm đang chọn.</strong>
            <span>
              Ngành đã có trên hệ thống nhưng chưa được bổ sung kế hoạch tuyển sinh ở backend.
            </span>
          </div>
        )}
      </section>
    </main>
  )
}
