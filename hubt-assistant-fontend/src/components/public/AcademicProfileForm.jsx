import { useEffect, useMemo, useState } from 'react'
import { Link } from 'react-router-dom'
import { Calculator, GraduationCap, Save } from 'lucide-react'
import { getAcademicProfile, saveAcademicProfile } from '../../services/candidateAcademicApi'

const fields = [
  ['mathScore', 'Toán'],
  ['literatureScore', 'Ngữ văn'],
  ['foreignLanguageScore', 'Tiếng Anh'],
  ['physicsScore', 'Vật lý'],
  ['chemistryScore', 'Hóa học'],
]
const optionalFields = [
  ['averageScore', 'ĐTB cả năm lớp 12 (tùy chọn)'],
  ['naturalScienceScore', 'Điểm KHTN / Sinh học (tùy chọn)'],
  ['socialScienceScore', 'Điểm KHXH / Sử-Địa (tùy chọn)'],
  ['technologyScore', 'Tin học / Công nghệ (tùy chọn)'],
]

const empty = Object.fromEntries([...fields, ...optionalFields].map(([k]) => [k, '']))

export default function AcademicProfileForm() {
  const [form, setForm] = useState(empty)
  const [saved, setSaved] = useState(null)
  const [busy, setBusy] = useState(true)
  const [error, setError] = useState('')
  const [message, setMessage] = useState('')

  useEffect(() => {
    let active = true
    getAcademicProfile()
      .then((data) => {
        if (active) {
          setSaved(data)
          setForm(Object.fromEntries([...fields, ...optionalFields].map(([k]) => [k, data?.[k] ?? ''])))
        }
      })
      .catch((e) => {
        if (active && e?.response?.status !== 404) {
          setError(e?.response?.data?.message || 'Không tải được điểm học tập.')
        }
      })
      .finally(() => {
        if (active) setBusy(false)
      })
    return () => { active = false }
  }, [])

  const combos = useMemo(() => {
    const m = Number(form.mathScore), l = Number(form.literatureScore), e = Number(form.foreignLanguageScore),
      p = Number(form.physicsScore), c = Number(form.chemistryScore)
    const ok = [form.mathScore, form.literatureScore, form.foreignLanguageScore, form.physicsScore, form.chemistryScore]
      .every((v) => v !== '' && Number.isFinite(Number(v)) && Number(v) >= 0 && Number(v) <= 10)
    if (!ok) return []
    return [
      ['A00', 'Toán – Lý – Hóa', m + p + c],
      ['A01', 'Toán – Lý – Anh', m + p + e],
      ['D01', 'Toán – Văn – Anh', m + l + e],
      ['D07', 'Toán – Hóa – Anh', m + c + e],
      ['C01', 'Văn – Toán – Lý', l + m + p],
      ['C02', 'Văn – Toán – Hóa', l + m + c],
    ].sort((a, b) => b[2] - a[2])
  }, [form])

  async function save(e) {
    e.preventDefault()
    setError('')
    setMessage('')
    const scores = Object.fromEntries(fields.map(([k]) => [k, form[k] === '' ? null : Number(form[k])]))
    if (Object.values(scores).some((v) => v === null || !Number.isFinite(v) || v < 0 || v > 10)) {
      setError('Nhập đủ 5 môn chính (Toán, Ngữ văn, Tiếng Anh, Vật lý, Hóa học) từ 0 đến 10.')
      return
    }
    const optScores = {}
    for (const [k] of optionalFields) {
      if (form[k] === '' || form[k] == null) {
        optScores[k] = null
      } else {
        const n = Number(form[k])
        if (!Number.isFinite(n) || n < 0 || n > 10) {
          setError('Điểm các môn bổ sung phải nằm trong khoảng 0 đến 10.')
          return
        }
        optScores[k] = n
      }
    }
    if (optScores.averageScore == null) {
      const avg = Object.values(scores).reduce((a, b) => a + b, 0) / 5
      optScores.averageScore = Math.round(avg * 100) / 100
    }
    setBusy(true)
    try {
      const result = await saveAcademicProfile({ ...scores, ...optScores })
      setSaved(result)
      setMessage('Đã lưu hồ sơ học tập. Điểm tổ hợp HUBT và AI Chat đã tự động cập nhật.')
    } catch (err) {
      setError(err?.response?.data?.message || 'Không lưu được điểm học tập.')
    } finally {
      setBusy(false)
    }
  }

  return (
    <form className="candidate-profile-card" onSubmit={save} style={{ marginTop: 24 }}>
      <div className="candidate-profile-card__top">
        <div>
          <span>HỒ SƠ HỌC TẬP CHUẨN HUBT</span>
          <h2><GraduationCap size={22} /> Điểm 5 môn cốt lõi &amp; tổ hợp xét tuyển</h2>
          <p>Nhập điểm thực tế (thang 0–10). Hệ thống tự tính điểm tổ hợp HUBT (A00, A01, D01, D07, C01, C02) đối chiếu điểm chuẩn K31 2026.</p>
        </div>
      </div>

      <div className="candidate-profile-grid">
        {fields.map(([key, label]) => (
          <label key={key}>
            <span>{label} *</span>
            <input
              type="number"
              required
              min="0"
              max="10"
              step="0.01"
              placeholder="0 – 10"
              value={form[key]}
              onChange={(e) => setForm((old) => ({ ...old, [key]: e.target.value }))}
            />
          </label>
        ))}
      </div>

      <h3 style={{ margin: '18px 0 10px', fontSize: 14.5, color: '#39524c' }}>Điểm bổ sung (tùy chọn – tăng độ sát khi tư vấn AI)</h3>
      <div className="candidate-profile-grid">
        {optionalFields.map(([key, label]) => (
          <label key={key}>
            <span>{label}</span>
            <input
              type="number"
              min="0"
              max="10"
              step="0.01"
              placeholder="Không bắt buộc"
              value={form[key]}
              onChange={(e) => setForm((old) => ({ ...old, [key]: e.target.value }))}
            />
          </label>
        ))}
      </div>

      {combos.length > 0 && (
        <div style={{ marginTop: 18, padding: 14, borderRadius: 12, background: '#f2f9f5', border: '1px solid #cde5d8' }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: 7, fontWeight: 700, fontSize: 13.5, color: '#075a45', marginBottom: 10 }}>
            <Calculator size={16} /> Tổ hợp xét tuyển HUBT mạnh nhất từ điểm hiện tại (chưa cộng ưu tiên)
          </div>
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(145px, 1fr))', gap: 8 }}>
            {combos.map(([code, subjects, total], idx) => (
              <div
                key={code}
                style={{
                  padding: '8px 10px', borderRadius: 10,
                  background: idx === 0 ? '#08795d' : '#fff',
                  color: idx === 0 ? '#fff' : '#16302a',
                  border: '1px solid ' + (idx === 0 ? '#08795d' : '#d8e6df'),
                }}
              >
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'baseline' }}>
                  <strong>{code}</strong>
                  <b style={{ fontSize: 15 }}>{total.toFixed(2)} đ</b>
                </div>
                <small style={{ fontSize: 11.5, opacity: idx === 0 ? 0.9 : 0.72 }}>{subjects}</small>
              </div>
            ))}
          </div>
        </div>
      )}

      {error && <div role="alert" className="candidate-profile-alert candidate-profile-alert--error">{error}</div>}
      {message && <div role="status" className="candidate-profile-alert candidate-profile-alert--success">{message}</div>}

      <div className="candidate-profile-actions" style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: 12 }}>
        <div style={{ display: 'flex', gap: 14, flexWrap: 'wrap', fontSize: 13.5 }}>
          <Link to="/candidate/recommendations" style={{ color: '#08795d', fontWeight: 650 }}>→ Xem gợi ý ngành HUBT-5P</Link>
          <Link to="/candidate/ai-chat" style={{ color: '#08795d', fontWeight: 650 }}>→ Hỏi AI theo điểm vừa lưu</Link>
        </div>
        <button disabled={busy}><Save /> {busy ? 'Đang xử lý...' : 'Lưu điểm học tập'}</button>
      </div>
    </form>
  )
}
