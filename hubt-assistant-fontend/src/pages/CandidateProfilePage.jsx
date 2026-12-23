import {
  CheckCircle2,
  GraduationCap,
  MapPin,
  Save,
  Sparkles,
  UserRound,
} from 'lucide-react'
import { useEffect, useMemo, useState } from 'react'
import { ProfileAvatarCard } from '../components/avatar/AvatarEditor'
import {
  getCandidateProfile,
  updateCandidateProfile,
} from '../services/candidateProfileApi'

const blank = {
  candidateCode: '',
  identityNumber: '',
  schoolName: '',
  provinceCode: '',
  districtCode: '',
  graduationYear: '',
  educationLevel: 'THPT',
  careerGoal: '',
  preferredStudyLocation: '',
  profileCompletionPercent: 0,
}

export default function CandidateProfilePage() {
  const [form, setForm] = useState(blank)
  const [loading, setLoading] = useState(true)
  const [saving, setSaving] = useState(false)
  const [message, setMessage] = useState('')
  const [error, setError] = useState('')

  useEffect(() => {
    getCandidateProfile()
      .then((data) =>
        setForm({ ...blank, ...(data || {}) })
      )
      .catch((e) =>
        setError(
          e?.response?.data?.message ||
            'Không thể kết nối dữ liệu hồ sơ. Hãy đăng nhập lại và thử tiếp.'
        )
      )
      .finally(() => setLoading(false))
  }, [])

  const localCompletion = useMemo(() => {
    const keys = [
      'candidateCode',
      'identityNumber',
      'schoolName',
      'provinceCode',
      'districtCode',
      'graduationYear',
      'educationLevel',
      'careerGoal',
      'preferredStudyLocation',
    ]

    const filled = keys.filter((key) =>
      String(form?.[key] ?? '').trim()
    ).length

    return Math.round((filled / keys.length) * 100)
  }, [form])

  const completion = Number(
    form.profileCompletionPercent || localCompletion || 0
  )

  const change = (event) =>
    setForm((current) => ({
      ...current,
      [event.target.name]: event.target.value,
    }))

  async function save(event) {
    event.preventDefault()
    setSaving(true)
    setError('')
    setMessage('')

    try {
      const payload = {
        ...form,
        graduationYear: form.graduationYear
          ? Number(form.graduationYear)
          : null,
      }

      const data = await updateCandidateProfile(payload)

      setForm((current) => ({
        ...current,
        ...(data || {}),
      }))

      setMessage('Đã lưu hồ sơ thành công.')
    } catch (err) {
      setError(
        err?.response?.data?.message ||
          'Không thể lưu hồ sơ lúc này.'
      )
    } finally {
      setSaving(false)
    }
  }

  if (loading) {
    return (
      <main className="candidate-profile-page">
        <div className="candidate-profile-loading">
          Đang tải hồ sơ của bạn...
        </div>
      </main>
    )
  }

  return (
    <main className="candidate-profile-page">
      <section className="candidate-profile-hero">
        <div className="candidate-profile-hero__icon">
          <UserRound />
        </div>

        <div>
          <span>HỒ SƠ THÍ SINH</span>
          <h1>Hoàn thiện hồ sơ cá nhân</h1>
          <p>
            Thông tin này giúp DISC, Recommendation Engine và HUBT Assistant tư vấn sát với bạn hơn.
          </p>
        </div>

        <div className="candidate-profile-score">
          <strong>{completion}%</strong>
          <span>Hoàn thiện</span>
        </div>
      </section>

      <section className="candidate-profile-layout">
        <form className="candidate-profile-card" onSubmit={save}>
          <div className="candidate-profile-card__top">
            <ProfileAvatarCard />

            <div className="candidate-profile-bar">
              <i>
                <em style={{ width: `${completion}%` }} />
              </i>
              <b>{completion}%</b>
            </div>
          </div>

          <div className="candidate-profile-grid">
            <label>
              <span>Mã thí sinh</span>
              <input
                name="candidateCode"
                value={form.candidateCode || ''}
                onChange={change}
                placeholder="VD: TS20260001"
              />
            </label>

            <label>
              <span>CCCD/Giấy tờ</span>
              <input
                name="identityNumber"
                value={form.identityNumber || ''}
                onChange={change}
                placeholder="Nhập số giấy tờ"
              />
            </label>

            <label className="wide">
              <span>Trường THPT</span>
              <input
                name="schoolName"
                value={form.schoolName || ''}
                onChange={change}
                placeholder="Tên trường THPT của bạn"
              />
            </label>

            <label>
              <span>Mã tỉnh</span>
              <input
                name="provinceCode"
                value={form.provinceCode || ''}
                onChange={change}
                placeholder="VD: 01"
              />
            </label>

            <label>
              <span>Mã quận/huyện</span>
              <input
                name="districtCode"
                value={form.districtCode || ''}
                onChange={change}
                placeholder="Nhập mã quận/huyện"
              />
            </label>

            <label>
              <span>Năm tốt nghiệp</span>
              <input
                type="number"
                name="graduationYear"
                value={form.graduationYear || ''}
                onChange={change}
                min="2020"
                max="2035"
                placeholder="2026"
              />
            </label>

            <label>
              <span>Trình độ</span>
              <select
                name="educationLevel"
                value={form.educationLevel || 'THPT'}
                onChange={change}
              >
                <option value="THPT">THPT</option>
                <option value="GDTX">GDTX</option>
                <option value="OTHER">Khác</option>
              </select>
            </label>

            <label className="wide">
              <span>Mục tiêu nghề nghiệp</span>
              <textarea
                name="careerGoal"
                value={form.careerGoal || ''}
                onChange={change}
                placeholder="Ví dụ: Tôi muốn theo đuổi lĩnh vực công nghệ phần mềm, dữ liệu hoặc AI..."
              />
            </label>

            <label className="wide">
              <span>Khu vực mong muốn học</span>
              <input
                name="preferredStudyLocation"
                value={form.preferredStudyLocation || ''}
                onChange={change}
                placeholder="Ví dụ: Hà Nội"
              />
            </label>
          </div>

          {error && (
            <div className="candidate-profile-alert candidate-profile-alert--error">
              {error}
            </div>
          )}

          {message && (
            <div className="candidate-profile-alert candidate-profile-alert--success">
              <CheckCircle2 /> {message}
            </div>
          )}

          <div className="candidate-profile-actions">
            <button disabled={saving}>
              <Save />
              {saving ? 'Đang lưu...' : 'Lưu hồ sơ'}
            </button>
          </div>
        </form>
      </section>

    </main>
  )
}
