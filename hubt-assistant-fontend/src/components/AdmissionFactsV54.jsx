import { ExternalLink } from 'lucide-react'
import { money2026, points2026, FEE_SOURCE, CUT_SOURCE, CUT_TRANSCRIPTION, CUT_CROSSCHECK } from '../services/admission2026'
import './AdmissionFactsV54.css'

export function AdmissionFactsV54({ official: o, compact = false }) {
  if (!o || o.firstSemesterFee == null) return <div className="ad54-missing">Chưa có dữ liệu K31 đã đối chiếu.</div>
  return (
    <div className={'ad54-facts' + (compact ? ' compact' : '')}>
      <div><small>Học phí kỳ I</small><strong>{money2026(o.firstSemesterFee)}</strong></div>
      <div><small>Điểm thi THPT 2026*</small><strong>{points2026(o.cutoffExam)} / 30</strong></div>
      {!compact && (
        <>
          <div><small>Điểm học bạ 2026*</small><strong>{points2026(o.cutoffTranscript)} / 30</strong></div>
          <div><small>Tổng nộp nhập học (gồm BHYT)</small><strong>{money2026(o.initialPayment)}</strong></div>
        </>
      )}
    </div>
  )
}

export function AdmissionSourcesV54() {
  return (
    <div className="ad54-sources">
      <span>* Điểm trúng tuyển đợt 1 năm 2026, tổng hợp từ thông báo chính thức 120/TB-KDCN; học phí kỳ I theo thông báo 119/TB-BGH (tổng nhập học gồm các khoản phí đầu khóa và BHYT).</span>
      <div>
        <a href={FEE_SOURCE} target="_blank" rel="noreferrer">Thông báo học phí K31 <ExternalLink size={13} /></a>
        <a href={CUT_SOURCE} target="_blank" rel="noreferrer">Điểm trúng tuyển HUBT <ExternalLink size={13} /></a>
        <a href={CUT_TRANSCRIPTION} target="_blank" rel="noreferrer">Bản lưu thông báo <ExternalLink size={13} /></a>
        <a href={CUT_CROSSCHECK} target="_blank" rel="noreferrer">Tra cứu đối chiếu <ExternalLink size={13} /></a>
      </div>
    </div>
  )
}
