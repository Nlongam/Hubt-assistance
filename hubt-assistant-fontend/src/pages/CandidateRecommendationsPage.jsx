import { useEffect, useRef, useState } from 'react'
import { Link } from 'react-router-dom'
import {
  ArrowRight, BrainCircuit, CheckCircle2, GraduationCap, RefreshCw,
  Compass, Info, AlertCircle, MessageCircle, Target, BarChart3,
  Heart, ExternalLink, Wallet, ShieldCheck, Calculator,
} from 'lucide-react'
import { generateRecommendations, getLatestRecommendations } from '../services/candidateRecommendationApi'
import './CandidateRecommendationsPage.v16.css'
import './HubtCatalogV49.css'
import { AdmissionFactsV54, AdmissionSourcesV54 } from '../components/AdmissionFactsV54'

const number = new Intl.NumberFormat('vi-VN', { maximumFractionDigits: 1 })
const scoreValue = value => value == null || !Number.isFinite(Number(value)) ? null : Math.max(0, Math.min(100, Number(value)))
const scoreText = value => scoreValue(value) === null ? 'Chưa có' : number.format(scoreValue(value))
const errorText = (e, fallback) => e?.response?.data?.message || fallback

function statusBadgeStyle(status) {
  if (status === 'SAFE') return { background: '#e6f7ef', color: '#08674b', border: '1px solid #a5dfc4' }
  if (status === 'FEASIBLE') return { background: '#fef6e4', color: '#8a5300', border: '1px solid #f4d38c' }
  return { background: '#fff1ef', color: '#a52e1d', border: '1px solid #f2beb6' }
}

function FitScore({ score, large = false }) {
  const value = scoreValue(score)
  return (
    <div className={'hr41-fit' + (large ? ' large' : '')} aria-label={value === null ? 'Chưa có điểm' : 'Điểm phù hợp ' + scoreText(value) + ' trên 100'} style={{ '--fit-value': (value ?? 0) + '%' }}>
      <div><strong>{value === null ? '—' : scoreText(value)}</strong><small>/ 100</small></div>
    </div>
  )
}

function ScoreBar({ label, value, tone = 'green' }) {
  const score = scoreValue(value)
  return (
    <div className="hr41-bar-row">
      <span>{label}</span>
      <div className="hr41-bar-track" aria-hidden="true"><i className={tone} style={{ width: (score ?? 0) + '%' }} /></div>
      <b>{score === null ? '—' : scoreText(score)}</b>
    </div>
  )
}

function ReadyCard({ title, detail, ready, Icon, to, label }) {
  return (
    <div className="hr41-ready-card">
      <div className="hr41-ready-icon"><Icon size={23} /></div>
      <div className="hr41-ready-detail">
        <h3>{title}</h3>
        <p>{detail}</p>
        <span className={'hr41-state ' + (ready ? 'done' : 'pending')}>
          {ready ? <CheckCircle2 size={15} /> : <span className="hr41-state-dot" />}
          {ready ? 'Đã hoàn thành' : 'Cần bổ sung'}
        </span>
      </div>
      <Link className="hr41-ready-link" to={to}>{ready ? 'Xem lại' : label}<ArrowRight size={15} /></Link>
    </div>
  )
}

function MethodNote({ data }) {
  const isML = data.algorithmType === 'MACHINE_LEARNING'
  const isHubt5P = data.modelName === 'HUBT_5P_PERSONALIZED_V5'
  const usedInterest = (data.recommendations || []).some(i => i.interestScore != null)
  return (
    <section className="hr41-method">
      <div className="hr41-method-icon"><Info size={20} /></div>
      <div className="hr41-method-copy">
        <strong>
          {isML
            ? 'Machine Learning · ' + data.modelName + ' + Đối chiếu HUBT-5P'
            : isHubt5P
            ? 'Bộ quy tắc cá nhân hóa sinh viên HUBT-5P (5 trụ cột)'
            : 'Phương pháp xếp hạng tham khảo'}
        </strong>
        <p>
          {isML
            ? 'Kết hợp 75% điểm dự báo mô hình ML nhãn thực với 25% đối chiếu tổ hợp, điểm chuẩn K31 và khung học phí HUBT.'
            : usedInterest
            ? '30% Học lực chuyên ngành + 25% Tổ hợp & Điểm chuẩn K31 + 20% DISC + 15% Sở thích & Mục tiêu nghề nghiệp + 10% Ngân sách & Định hướng HUBT.'
            : '35% Học lực chuyên ngành + 28% Tổ hợp & Điểm chuẩn K31 + 25% DISC + 12% Ngân sách & Định hướng HUBT (bổ sung sở thích để cá nhân hóa sâu hơn).'}
        </p>
        {(data.modelCoverageFallback || (!isML && data.modelStatus === 'MODEL_LOADED')) && (
          <p>Mô hình ML hiện chưa bao phủ toàn bộ 26 ngành; hệ thống dùng khung HUBT-5P thống nhất cho toàn danh mục.</p>
        )}
      </div>
    </section>
  )
}

function HubtPersonalBadges({ item }) {
  if (!item?.bestCombination && !item?.tuitionFitLabel) return null
  return (
    <div style={{ display: 'flex', flexWrap: 'wrap', gap: 8, margin: '8px 0 6px' }}>
      {item.bestCombination && (
        <span style={{ ...statusBadgeStyle(item.admissionStatus), fontSize: 12.5, fontWeight: 650, padding: '4px 10px', borderRadius: 999, display: 'inline-flex', alignItems: 'center', gap: 5 }}>
          <ShieldCheck size={14} />
          Tổ hợp {item.bestCombination}: {number.format(item.combinationScore ?? 0)}đ vs chuẩn {number.format(item.cutoffReference ?? 0)}đ · {item.admissionLabel}
        </span>
      )}
      {item.tuitionFitLabel && (
        <span style={{ fontSize: 12.5, fontWeight: 600, padding: '4px 10px', borderRadius: 999, background: item.budgetWarning ? '#fff4e8' : '#eef6f3', color: item.budgetWarning ? '#9a4a00' : '#185443', border: '1px solid ' + (item.budgetWarning ? '#f3cfa0' : '#cde4da'), display: 'inline-flex', alignItems: 'center', gap: 5 }}>
          <Wallet size={13} /> {item.tuitionFitLabel}
        </span>
      )}
    </div>
  )
}

function MajorFacts({ item }) {
  const o = item.official
  if (!o) return <p className="hr41-explanation">Thông tin tuyển sinh chưa đối chiếu nguồn HUBT.</p>
  return (
    <>
      <HubtPersonalBadges item={item} />
      <div className="hr41-facts hc49-rec-facts">
        <span><GraduationCap size={16} /> {o.semesters / 2} năm</span>
        <span><Target size={16} /> {o.combinations.join(' · ')}</span>
        <a href={o.cutoffSource} target="_blank" rel="noreferrer">Thông báo điểm 2026 <ExternalLink size={13} /></a>
      </div>
      <AdmissionFactsV54 official={o} compact />
    </>
  )
}

function MajorRow({ item, index }) {
  return (
    <article className="hr41-major">
      <span className="hr41-rank">{item.rankPosition ?? index + 1}</span>
      <div className="hr41-major-info">
        <span className="hr41-code">{item.majorCode || 'Ngành đào tạo'}</span>
        <h3>{item.official?.name || item.majorName || 'Ngành đào tạo'}</h3>
        {item.facultyName && <p>{item.facultyName}</p>}
        <MajorFacts item={item} />
        <p className="hr41-explanation">{item.explanation || 'Điểm phù hợp tham khảo từ lần tính đã lưu.'}</p>
        {item.hubtStudentInsight && (
          <p style={{ margin: '4px 0 0', fontSize: 13, color: '#0b664c', fontWeight: 550 }}>{item.hubtStudentInsight}</p>
        )}
      </div>
      <div className="hr41-major-scores">
        <div className="hr41-inline-score"><strong>{scoreText(item.totalScore)}</strong><small>/100</small></div>
        <ScoreBar label="Học lực" value={item.academicScore} />
        <ScoreBar label="Tổ hợp K31" value={item.admissionCompatibilityScore} tone="blue" />
        <ScoreBar label="DISC" value={item.discScore} tone="blue" />
        {item.interestScore != null && <ScoreBar label="Sở thích" value={item.interestScore} />}
        {item.practicalFitScore != null && <ScoreBar label="Tài chính" value={item.practicalFitScore} />}
      </div>
      <Link className="hr41-open-major" to={'/majors/' + item.majorId}>Chi tiết <ArrowRight size={15} /></Link>
    </article>
  )
}

export default function CandidateRecommendationsPage() {
  const [data, setData] = useState(null)
  const [all, setAll] = useState(false)
  const [loading, setLoading] = useState(true)
  const [generating, setGenerating] = useState(false)
  const [error, setError] = useState('')
  const request = useRef(0)
  const busy = useRef(false)

  async function load() {
    const id = ++request.current
    setLoading(true)
    setError('')
    try {
      const response = await getLatestRecommendations()
      if (id === request.current) setData(response)
    } catch (e) {
      if (id === request.current) setError(errorText(e, 'Không tải được hồ sơ gợi ý ngành. Vui lòng thử lại.'))
    } finally {
      if (id === request.current) setLoading(false)
    }
  }

  useEffect(() => {
    load()
    return () => { request.current++ }
  }, [])

  const academicReady = data?.academicReady === true
  const discReady = data?.disc?.found === true
  const ready = academicReady && discReady
  const items = Array.isArray(data?.recommendations) ? data.recommendations : Array.isArray(data?.items) ? data.items : []
  const top = items[0]
  const rest = items.slice(1, all ? undefined : 6)
  const validScores = items.map(i => scoreValue(i.totalScore)).filter(v => v !== null)
  const average = validScores.length ? validScores.reduce((a, b) => a + b, 0) / validScores.length : null
  const combos = data?.combinationScores ? Object.entries(data.combinationScores).sort((a, b) => b[1] - a[1]) : []

  async function generate() {
    if (!ready || busy.current || loading) return
    busy.current = true
    setGenerating(true)
    setError('')
    const id = ++request.current
    try {
      const next = await generateRecommendations()
      if (id === request.current) setData(next)
    } catch (e) {
      if (id === request.current) setError(errorText(e, 'Không thể tạo kết quả. Vui lòng thử lại.'))
    } finally {
      busy.current = false
      if (id === request.current) setGenerating(false)
    }
  }

  return (
    <main className="hr41-page">
      <header className="hr41-header">
        <div>
          <h1>Gợi ý ngành học HUBT-5P</h1>
          <p>Xếp hạng cá nhân hóa 26 ngành HUBT từ học lực, điểm tổ hợp vs điểm chuẩn K31 2026, hành vi DISC, sở thích và ngân sách học phí.</p>
        </div>
        <button type="button" className="hr41-primary" disabled={!ready || loading || generating} onClick={generate}>
          <RefreshCw size={17} className={generating ? 'hr41-spin' : ''} />
          {generating ? 'Đang tính gợi ý…' : items.length ? 'Tính lại gợi ý' : 'Tính gợi ý HUBT-5P'}
        </button>
      </header>

      <div style={{ display: 'flex', flexWrap: 'wrap', gap: 10, marginBottom: 14 }}>
        <Link to="/candidate/research" className="hr41-secondary">
          <BarChart3 size={16} /> Xem khung quy tắc HUBT-5P &amp; Nghiên cứu ML <ArrowRight size={16} />
        </Link>
        <Link to="/candidate/profile" className="hr41-secondary">
          <Wallet size={16} /> Điều chỉnh ngân sách, phương thức &amp; điểm ưu tiên
        </Link>
      </div>

      {error && (
        <div role="alert" className="hr41-alert">
          <AlertCircle size={20} /><div>{error}</div>
          <button type="button" onClick={load} disabled={loading || generating} className="hr41-secondary">Tải lại</button>
        </div>
      )}

      {loading ? (
        <section className="hr41-panel hr41-loading"><RefreshCw size={22} className="hr41-spin" /> Đang tải hồ sơ và kết quả gợi ý…</section>
      ) : data ? (
        <>
          <section className="hr41-panel hr41-readiness">
            <div className="hr41-section-header">
              <div>
                <h2>Hồ sơ đầu vào HUBT-5P</h2>
                <p>Hoàn thiện điểm 5 môn THPT và DISC; bổ sung ngân sách học phí &amp; sở thích để hệ thống tối ưu theo hoàn cảnh của bạn.</p>
              </div>
              <span className={'hr41-count ' + (ready ? 'complete' : '')}>{Number(academicReady) + Number(discReady)} / 2 bắt buộc</span>
            </div>
            <div className="hr41-progress" role="progressbar" aria-label="Tiến độ hồ sơ đầu vào" aria-valuemin={0} aria-valuemax={2} aria-valuenow={Number(academicReady) + Number(discReady)}>
              <i style={{ width: (Number(academicReady) + Number(discReady)) * 50 + '%' }} />
            </div>
            <div className="hr41-input-grid">
              <ReadyCard title="Kết quả học tập THPT" detail={combos[0] ? `Tổ hợp mạnh nhất: ${combos[0][0]} (${number.format(combos[0][1])}đ)` : 'Toán, Ngữ văn, Tiếng Anh, Vật lý và Hóa học'} ready={academicReady} Icon={GraduationCap} to="/candidate/academic" label="Nhập điểm" />
              <ReadyCard title="Trắc nghiệm DISC" detail={discReady ? 'Hồ sơ hành vi ' + (data.disc?.profileCode || data.disc?.primaryType || 'đã lưu') : 'Hoàn thành bài đánh giá để lưu hồ sơ D, I, S, C'} ready={discReady} Icon={BrainCircuit} to="/candidate/disc" label="Làm DISC" />
              <ReadyCard title="Sở thích & Ngân sách" detail={data.interestLabels?.length ? data.interestLabels.join(', ') : 'Thêm lĩnh vực quan tâm & ngân sách học phí'} ready={data.interestCount > 0} Icon={Heart} to="/candidate/interests" label="Thêm sở thích" />
            </div>
            {combos.length > 0 && (
              <div style={{ marginTop: 14, display: 'flex', flexWrap: 'wrap', gap: 8, alignItems: 'center' }}>
                <span style={{ fontSize: 13, fontWeight: 650, color: '#2b4a42', display: 'inline-flex', alignItems: 'center', gap: 5 }}>
                  <Calculator size={15} /> Tổ hợp quy đổi:
                </span>
                {combos.slice(0, 4).map(([code, val], idx) => (
                  <span key={code} style={{ fontSize: 12.5, padding: '4px 10px', borderRadius: 999, background: idx === 0 ? '#08795d' : '#eef5f1', color: idx === 0 ? '#fff' : '#184336', fontWeight: 650 }}>
                    {code}: {number.format(val)}đ
                  </span>
                ))}
              </div>
            )}
          </section>

          {data.stale && (
            <div className="hr41-stale">
              <Info size={19} />
              <div>
                <strong>Hồ sơ hoặc bộ quy tắc HUBT-5P đã cập nhật.</strong>
                <p>Hãy bấm Tính lại để cập nhật điểm tổ hợp, độ an toàn K31 và học phí theo hồ sơ mới nhất.</p>
              </div>
              {ready && <button disabled={generating} className="hr41-secondary" onClick={generate}>Tính lại ngay</button>}
            </div>
          )}

          {!items.length ? (
            <section className="hr41-panel hr41-empty">
              <div className="hr41-empty-icon"><Compass size={30} /></div>
              <div className="hr41-empty-info">
                <h2>{ready ? 'Sẵn sàng xếp hạng 26 ngành HUBT' : 'Bạn chưa có kết quả gợi ý ngành'}</h2>
                <p>{ready ? 'Hệ thống đã có đủ điểm THPT và DISC. Bấm Tính gợi ý HUBT-5P để nhận xếp hạng chi tiết 5 trụ cột.' : 'Hoàn thiện các mục còn thiếu ở trên để hệ thống phân tích 26 ngành đào tạo của HUBT.'}</p>
                {ready ? (
                  <button className="hr41-primary" disabled={generating} onClick={generate}>{generating ? 'Đang tính…' : 'Tạo gợi ý HUBT-5P'} <ArrowRight size={17} /></button>
                ) : (
                  <Link className="hr41-secondary" to={academicReady ? '/candidate/disc' : '/candidate/academic'}>{academicReady ? 'Tiếp tục bài DISC' : 'Bổ sung điểm THPT'} <ArrowRight size={16} /></Link>
                )}
              </div>
            </section>
          ) : (
            <>
              <div className="hr41-summary">
                <div className="hr41-panel hr41-stat"><BarChart3 size={20} /><div><span>Số ngành HUBT đối chiếu</span><strong>{items.length}</strong></div></div>
                <div className="hr41-panel hr41-stat"><Target size={20} /><div><span>Điểm phù hợp trung bình</span><strong>{average === null ? '—' : scoreText(average)}<small>/100</small></strong></div></div>
                <div className="hr41-panel hr41-stat"><BrainCircuit size={20} /><div><span>Hồ sơ DISC hiện tại</span><strong>{data.disc?.profileCode || data.disc?.primaryType || '—'}</strong></div></div>
              </div>

              {top && (
                <section className="hr41-panel hr41-top">
                  <div className="hr41-top-main">
                    <span className="hr41-top-label"><Target size={15} /> Ngành xếp hạng cao nhất {data.stale ? '(lần tính trước)' : '· HUBT-5P'}</span>
                    <p className="hr41-code">{top.majorCode}</p>
                    <h2>{top.official?.name || top.majorName}</h2>
                    {top.facultyName && <p className="hr41-faculty">{top.facultyName}</p>}
                    <p>{top.explanation || 'Ngành đứng đầu danh sách xếp hạng tham khảo.'}</p>
                    {top.hubtStudentInsight && <p style={{ fontWeight: 600, color: '#075e46' }}>{top.hubtStudentInsight}</p>}
                    <MajorFacts item={top} />
                    <div className="hr41-actions">
                      <Link className="hr41-primary" to={'/majors/' + top.majorId}>Xem ngành <ArrowRight size={16} /></Link>
                      <Link className="hr41-secondary" to="/candidate/ai-chat"><MessageCircle size={16} /> Hỏi AI (đã đồng bộ hồ sơ)</Link>
                    </div>
                  </div>
                  <div className="hr41-top-score">
                    <FitScore score={top.totalScore} large />
                    <span>Điểm phù hợp HUBT-5P</span>
                    <div className="hr41-score-breakdown">
                      <ScoreBar label="Học lực" value={top.academicScore} />
                      <ScoreBar label="Tổ hợp K31" value={top.admissionCompatibilityScore} tone="blue" />
                      <ScoreBar label="DISC" value={top.discScore} tone="blue" />
                      {top.interestScore != null && <ScoreBar label="Sở thích" value={top.interestScore} />}
                      {top.practicalFitScore != null && <ScoreBar label="Tài chính" value={top.practicalFitScore} />}
                    </div>
                  </div>
                </section>
              )}

              {rest.length > 0 && (
                <section className="hr41-other">
                  <div className="hr41-section-header">
                    <div><h2>So sánh các ngành HUBT khác</h2><p>Xếp theo điểm phù hợp HUBT-5P giảm dần.</p></div>
                    <span className="hr41-count">{items.length - 1} ngành</span>
                  </div>
                  <div className="hr41-major-list">{rest.map((item, i) => <MajorRow key={item.id || item.majorId || i} item={item} index={i + 1} />)}</div>
                  {items.length > 6 && (
                    <button className="hr41-secondary" onClick={() => setAll(v => !v)}>
                      {all ? 'Thu gọn' : 'Xem toàn bộ ' + items.length + ' ngành'}
                    </button>
                  )}
                </section>
              )}
            </>
          )}

          <MethodNote data={data} />
          {items.length > 0 && <AdmissionSourcesV54 />}
          {items.length > 0 && (
            <div className="hr41-footnote">
              <Info size={17} />
              <span>Điểm phù hợp 0–100 là chỉ số định hướng cá nhân hóa (khác điểm trúng tuyển thang 30). Luôn đối chiếu đề án tuyển sinh chính thức của HUBT trước khi đăng ký nguyện vọng.</span>
            </div>
          )}
        </>
      ) : !error ? (
        <section className="hr41-panel hr41-loading">Chưa nhận được dữ liệu từ máy chủ.</section>
      ) : null}
    </main>
  )
}
