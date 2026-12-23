import {
  CheckCircle2,
  ClipboardCheck,
  ExternalLink,
  GraduationCap,
  Save,
  ShieldCheck,
  UserRound,
  Users,
  Wallet,
} from 'lucide-react'
import { useEffect, useMemo, useState } from 'react'
import { Link } from 'react-router-dom'
import { ProfileAvatarCard } from '../components/avatar/AvatarEditor'
import { useAuth } from '../context/AuthContext'
import {
  getCandidateProfile,
  updateCandidateProfile,
} from '../services/candidateProfileApi'

const PROVINCES = [
  ['01', 'Hà Nội'], ['02', 'TP. Hồ Chí Minh'], ['03', 'Hải Phòng'], ['04', 'Đà Nẵng'],
  ['05', 'Hà Giang'], ['06', 'Cao Bằng'], ['07', 'Lai Châu'], ['08', 'Lào Cai'],
  ['09', 'Tuyên Quang'], ['10', 'Lạng Sơn'], ['11', 'Bắc Kạn'], ['12', 'Thái Nguyên'],
  ['13', 'Yên Bái'], ['14', 'Sơn La'], ['15', 'Phú Thọ'], ['16', 'Vĩnh Phúc'],
  ['17', 'Quảng Ninh'], ['18', 'Bắc Giang'], ['19', 'Bắc Ninh'], ['21', 'Hải Dương'],
  ['22', 'Hưng Yên'], ['23', 'Hòa Bình'], ['24', 'Hà Nam'], ['25', 'Nam Định'],
  ['26', 'Thái Bình'], ['27', 'Ninh Bình'], ['28', 'Thanh Hóa'], ['29', 'Nghệ An'],
  ['30', 'Hà Tĩnh'], ['31', 'Quảng Bình'], ['32', 'Quảng Trị'], ['33', 'Thừa Thiên Huế'],
  ['34', 'Quảng Nam'], ['35', 'Quảng Ngãi'], ['36', 'Kon Tum'], ['37', 'Bình Định'],
  ['38', 'Gia Lai'], ['39', 'Phú Yên'], ['40', 'Đắk Lắk'], ['41', 'Khánh Hòa'],
  ['42', 'Lâm Đồng'], ['43', 'Bình Phước'], ['44', 'Bình Dương'], ['45', 'Ninh Thuận'],
  ['46', 'Tây Ninh'], ['47', 'Bình Thuận'], ['48', 'Đồng Nai'], ['49', 'Long An'],
  ['50', 'Đồng Tháp'], ['51', 'An Giang'], ['52', 'Bà Rịa - Vũng Tàu'], ['53', 'Tiền Giang'],
  ['54', 'Kiên Giang'], ['55', 'Cần Thơ'], ['56', 'Bến Tre'], ['57', 'Vĩnh Long'],
  ['58', 'Trà Vinh'], ['59', 'Sóc Trăng'], ['60', 'Bạc Liêu'], ['61', 'Cà Mau'],
  ['62', 'Điện Biên'], ['63', 'Đắk Nông'], ['64', 'Hậu Giang'],
]

const COMBINATIONS = [
  ['AUTO', 'Tự động chọn tổ hợp cao nhất theo điểm THPT'],
  ['A00', 'A00 (Toán, Vật lý, Hóa học)'],
  ['A01', 'A01 (Toán, Vật lý, Tiếng Anh)'],
  ['D01', 'D01 (Toán, Ngữ văn, Tiếng Anh)'],
  ['D07', 'D07 (Toán, Hóa học, Tiếng Anh)'],
  ['C01', 'C01 (Ngữ văn, Toán, Vật lý)'],
  ['C02', 'C02 (Ngữ văn, Toán, Hóa học)'],
  ['B00', 'B00 (Toán, Hóa học, Sinh học)'],
  ['C00', 'C00 (Ngữ văn, Lịch sử, Địa lý)'],
  ['H01', 'H01 (Toán, Ngữ văn, Vẽ mỹ thuật)'],
  ['V00', 'V00 (Toán, Vật lý, Vẽ mỹ thuật)'],
]

const CHECKLIST_ITEMS = [
  ['cccd', 'Bản sao công chứng CCCD/CMND còn hiệu lực'],
  ['hocba', 'Bản sao công chứng Học bạ THPT (đủ 6 học kỳ)'],
  ['totnghiep', 'Bằng tốt nghiệp THPT hoặc Giấy chứng nhận tốt nghiệp tạm thời 2026'],
  ['ketquathi', 'Giấy chứng nhận kết quả thi THPT 2026 (hoặc phiếu điểm HSA/TSA)'],
  ['anhthe', 'Ảnh thẻ 3×4 / 4×6 nền trắng (chụp trong 6 tháng gần nhất)'],
  ['uutien', 'Giấy tờ minh chứng khu vực / đối tượng ưu tiên (nếu có)'],
  ['nangkhieu', 'Phiếu điểm thi năng khiếu Vẽ (nếu xét Kiến trúc / Thiết kế)'],
]

const blank = {
  fullName: '',
  email: '',
  phone: '',
  dateOfBirth: '',
  gender: 'UNDISCLOSED',
  candidateCode: '',
  identityNumber: '',
  schoolName: '',
  provinceCode: '01',
  districtCode: '',
  graduationYear: 2026,
  educationLevel: 'THPT',
  priorityArea: 'KV3',
  priorityObject: 'NONE',
  preferredAdmissionMethod: '100',
  preferredCombination: 'AUTO',
  tuitionBudgetTier: '8M_TO_12M',
  academicConductRank: 'KHA',
  hubtOrientation: 'UNDECIDED',
  careerGoal: '',
  preferredStudyLocation: 'Hà Nội',
  parentName: '',
  parentPhone: '',
  occupation: '',
  workplace: '',
  contactAddress: '',
  relationship: 'MOTHER',
  linkedCandidateCode: '',
  linkedCandidateName: '',
  admissionChecklist: {},
  profileCompletionPercent: 0,
}

function priorityBonusPreview(area, obj) {
  const a = { KV1: 0.75, KV2_NT: 0.5, KV2: 0.25, KV3: 0 }[area] ?? 0
  const o = { UT1: 2.0, UT2: 1.0, NONE: 0 }[obj] ?? 0
  return a + o
}

export default function CandidateProfilePage() {
  const { isParent, refreshUser } = useAuth()
  const [form, setForm] = useState(blank)
  const [loading, setLoading] = useState(true)
  const [saving, setSaving] = useState(false)
  const [message, setMessage] = useState('')
  const [error, setError] = useState('')

  useEffect(() => {
    getCandidateProfile()
      .then((data) =>
        setForm({
          ...blank,
          ...(data || {}),
          admissionChecklist: data?.admissionChecklist && typeof data.admissionChecklist === 'object'
            ? data.admissionChecklist
            : {},
        })
      )
      .catch((e) =>
        setError(
          e?.response?.data?.message ||
            'Không thể kết nối dữ liệu hồ sơ. Hãy đăng nhập lại và thử tiếp.'
        )
      )
      .finally(() => setLoading(false))
  }, [])

  const parentMode = isParent || form.accountRole === 'PARENT'

  const localCompletion = useMemo(() => {
    const keys = parentMode
      ? ['fullName', 'phone', 'relationship', 'schoolName', 'provinceCode', 'graduationYear', 'preferredAdmissionMethod', 'tuitionBudgetTier', 'hubtOrientation', 'careerGoal']
      : ['fullName', 'phone', 'dateOfBirth', 'identityNumber', 'schoolName', 'provinceCode', 'graduationYear', 'priorityArea', 'preferredAdmissionMethod', 'tuitionBudgetTier', 'academicConductRank', 'careerGoal']
    const filled = keys.filter((key) => {
      const val = String(form?.[key] ?? '').trim()
      return val && val !== 'UNDISCLOSED'
    }).length
    return Math.round((filled / keys.length) * 100)
  }, [form, parentMode])

  const completion = Math.round(Number(form.profileCompletionPercent || localCompletion || 0))
  const bonus = priorityBonusPreview(form.priorityArea, form.priorityObject)
  const checklistDone = CHECKLIST_ITEMS.filter(([k]) => Boolean(form.admissionChecklist?.[k])).length

  const change = (event) =>
    setForm((current) => ({
      ...current,
      [event.target.name]: event.target.value,
    }))

  const toggleDoc = (key) =>
    setForm((current) => ({
      ...current,
      admissionChecklist: {
        ...(current.admissionChecklist || {}),
        [key]: !current.admissionChecklist?.[key],
      },
    }))

  async function save(event) {
    event.preventDefault()
    setSaving(true)
    setError('')
    setMessage('')
    try {
      const payload = {
        ...form,
        graduationYear: form.graduationYear ? Number(form.graduationYear) : null,
      }
      const data = await updateCandidateProfile(payload)
      setForm((current) => ({
        ...current,
        ...(data || {}),
        admissionChecklist: data?.admissionChecklist || current.admissionChecklist || {},
      }))
      refreshUser?.().catch(() => {})
      setMessage('Đã lưu bộ hồ sơ chuẩn tuyển sinh HUBT. Hệ thống gợi ý ngành và AI Chat đã được đồng bộ.')
    } catch (err) {
      setError(err?.response?.data?.message || 'Không thể lưu hồ sơ lúc này.')
    } finally {
      setSaving(false)
    }
  }

  if (loading) {
    return (
      <main className="candidate-profile-page">
        <div className="candidate-profile-loading">Đang tải bộ hồ sơ tuyển sinh HUBT...</div>
      </main>
    )
  }

  return (
    <main className="candidate-profile-page">
      <section className="candidate-profile-hero">
        <div className="candidate-profile-hero__icon">
          {parentMode ? <Users /> : <UserRound />}
        </div>

        <div>
          <span>{parentMode ? 'HỒ SƠ PHỤ HUYNH & THÍ SINH · HUBT K31' : 'BỘ HỒ SƠ CHUẨN TUYỂN SINH · HUBT K31 2026'}</span>
          <h1>{parentMode ? 'Hồ sơ đồng hành cùng thí sinh' : 'Hoàn thiện bộ hồ sơ tuyển sinh chuẩn'}</h1>
          <p>
            Đồng bộ trực tiếp phương thức xét tuyển (100/200/402/405/406), điểm ưu tiên Bộ GD&amp;ĐT và khung học phí K31 cho bộ quy tắc HUBT-5P và AI Chat.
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

          <h2 style={{ margin: '8px 0 12px', fontSize: 17, display: 'flex', alignItems: 'center', gap: 8 }}>
            <UserRound size={18} /> 1. Thông tin tài khoản &amp; liên hệ
          </h2>
          <div className="candidate-profile-grid">
            <label>
              <span>Họ và tên</span>
              <input name="fullName" value={form.fullName || ''} onChange={change} placeholder="Nhập họ và tên đầy đủ" />
            </label>
            <label>
              <span>Email đăng nhập</span>
              <input value={form.email || ''} readOnly style={{ background: '#f3f6f4', color: '#5c6f69' }} />
            </label>
            <label>
              <span>Số điện thoại</span>
              <input name="phone" value={form.phone || ''} onChange={change} placeholder="VD: 0912345678" />
            </label>
            <label>
              <span>Mã hồ sơ hệ thống</span>
              <input value={form.candidateCode || 'Tự động tạo'} readOnly style={{ background: '#f3f6f4', color: '#5c6f69' }} />
            </label>
            {!parentMode && (
              <>
                <label>
                  <span>Ngày sinh</span>
                  <input type="date" name="dateOfBirth" value={form.dateOfBirth || ''} onChange={change} />
                </label>
                <label>
                  <span>Giới tính</span>
                  <select name="gender" value={form.gender || 'UNDISCLOSED'} onChange={change}>
                    <option value="UNDISCLOSED">Chưa chọn</option>
                    <option value="MALE">Nam</option>
                    <option value="FEMALE">Nữ</option>
                    <option value="OTHER">Khác</option>
                  </select>
                </label>
                <label>
                  <span>Số CCCD (9–12 chữ số)</span>
                  <input name="identityNumber" value={form.identityNumber || ''} onChange={change} placeholder="VD: 001208012345" />
                </label>
                <label>
                  <span>Họ tên &amp; SĐT phụ huynh liên hệ</span>
                  <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 8 }}>
                    <input name="parentName" value={form.parentName || ''} onChange={change} placeholder="Họ tên phụ huynh" />
                    <input name="parentPhone" value={form.parentPhone || ''} onChange={change} placeholder="SĐT phụ huynh" />
                  </div>
                </label>
              </>
            )}
          </div>

          {parentMode && (
            <>
              <h2 style={{ margin: '24px 0 12px', fontSize: 17, display: 'flex', alignItems: 'center', gap: 8 }}>
                <Users size={18} /> 2. Thông tin Phụ huynh &amp; Liên kết tài khoản con
              </h2>
              <div className="candidate-profile-grid">
                <label>
                  <span>Mối quan hệ với thí sinh</span>
                  <select name="relationship" value={form.relationship || 'MOTHER'} onChange={change}>
                    <option value="MOTHER">Mẹ của thí sinh</option>
                    <option value="FATHER">Bố của thí sinh</option>
                    <option value="GUARDIAN">Người giám hộ</option>
                    <option value="OTHER">Người thân khác</option>
                  </select>
                </label>
                <label>
                  <span>Mã thí sinh của con (tùy chọn để liên kết)</span>
                  <input name="linkedCandidateCode" value={form.linkedCandidateCode || ''} onChange={change} placeholder="VD: TS20260001" />
                </label>
                <label>
                  <span>Nghề nghiệp phụ huynh</span>
                  <input name="occupation" value={form.occupation || ''} onChange={change} placeholder="VD: Kỹ sư, Kinh doanh..." />
                </label>
                <label>
                  <span>Nơi công tác</span>
                  <input name="workplace" value={form.workplace || ''} onChange={change} placeholder="Tên cơ quan / đơn vị" />
                </label>
                <label className="wide">
                  <span>Địa chỉ liên hệ</span>
                  <input name="contactAddress" value={form.contactAddress || ''} onChange={change} placeholder="Số nhà, phường/xã, quận/huyện, tỉnh/TP" />
                </label>
              </div>
              {form.linkedCandidateName && (
                <p style={{ margin: '8px 0 0', fontSize: 13, color: '#08795d', fontWeight: 600 }}>
                  Đã liên kết tài khoản thí sinh: {form.linkedCandidateName} ({form.linkedCandidateCode})
                </p>
              )}
            </>
          )}

          <h2 style={{ margin: '24px 0 12px', fontSize: 17, display: 'flex', alignItems: 'center', gap: 8 }}>
            <GraduationCap size={18} /> {parentMode ? '3. Thông tin học tập THPT của con & Ưu tiên' : '2. Thông tin THPT & Ưu tiên xét tuyển (Bộ GD&ĐT)'}
          </h2>
          <div className="candidate-profile-grid">
            <label className="wide">
              <span>Trường THPT</span>
              <input name="schoolName" value={form.schoolName || ''} onChange={change} placeholder="VD: THPT Việt Đức, THPT Nguyễn Gia Thiều..." />
            </label>
            <label>
              <span>Tỉnh / Thành phố (mã Bộ GD&amp;ĐT)</span>
              <select name="provinceCode" value={form.provinceCode || '01'} onChange={change}>
                {PROVINCES.map(([code, name]) => (
                  <option key={code} value={code}>{code} – {name}</option>
                ))}
              </select>
            </label>
            <label>
              <span>Quận / Huyện</span>
              <input name="districtCode" value={form.districtCode || ''} onChange={change} placeholder="VD: Hai Bà Trưng, Cầu Giấy..." />
            </label>
            <label>
              <span>Năm tốt nghiệp THPT</span>
              <input type="number" name="graduationYear" value={form.graduationYear || ''} onChange={change} min="2020" max="2035" placeholder="2026" />
            </label>
            <label>
              <span>Hệ đào tạo THPT</span>
              <select name="educationLevel" value={form.educationLevel || 'THPT'} onChange={change}>
                <option value="THPT">THPT chính quy</option>
                <option value="GDTX">Giáo dục thường xuyên (GDTX)</option>
                <option value="OTHER">Khác</option>
              </select>
            </label>
            <label>
              <span>Khu vực ưu tiên</span>
              <select name="priorityArea" value={form.priorityArea || 'KV3'} onChange={change}>
                <option value="KV3">KV3 (Không cộng điểm – nội thành)</option>
                <option value="KV2">KV2 (+0,25 điểm)</option>
                <option value="KV2_NT">KV2-NT (+0,50 điểm – nông thôn)</option>
                <option value="KV1">KV1 (+0,75 điểm – miền núi, khó khăn)</option>
              </select>
            </label>
            <label>
              <span>Đối tượng ưu tiên</span>
              <select name="priorityObject" value={form.priorityObject || 'NONE'} onChange={change}>
                <option value="NONE">Không thuộc diện ưu tiên (0 điểm)</option>
                <option value="UT2">Nhóm UT2 – ĐT05 đến ĐT07 (+1,0 điểm)</option>
                <option value="UT1">Nhóm UT1 – ĐT01 đến ĐT04 (+2,0 điểm)</option>
              </select>
            </label>
            <label>
              <span>Xếp loại học lực lớp 12 (dùng xét ngưỡng Y–Dược)</span>
              <select name="academicConductRank" value={form.academicConductRank || 'KHA'} onChange={change}>
                <option value="GIOI">Giỏi (đủ điều kiện ngưỡng Y khoa / RHM / Dược học)</option>
                <option value="KHA">Khá (đủ điều kiện ngưỡng Điều dưỡng &amp; các ngành khác)</option>
                <option value="TRUNG_BINH">Trung bình</option>
              </select>
            </label>
            <label>
              <span>Điểm ưu tiên dự kiến (thang 30)</span>
              <input
                readOnly
                value={bonus > 0 ? `+${bonus.toFixed(2)} điểm (giảm dần từ 22,5đ theo quy chế Bộ GD&ĐT)` : '0 điểm (KV3 / Không ưu tiên)'}
                style={{ background: '#edf7f2', color: '#075a45', fontWeight: 600 }}
              />
            </label>
          </div>

          <h2 style={{ margin: '24px 0 12px', fontSize: 17, display: 'flex', alignItems: 'center', gap: 8 }}>
            <Wallet size={18} /> {parentMode ? '4. Định hướng xét tuyển HUBT & Tài chính gia đình' : '3. Định hướng xét tuyển HUBT K31 & Ngân sách học phí'}
          </h2>
          <div className="candidate-profile-grid">
            <label>
              <span>Phương thức xét tuyển ưu tiên (HUBT 2026)</span>
              <select name="preferredAdmissionMethod" value={form.preferredAdmissionMethod || '100'} onChange={change}>
                <option value="100">100 – Xét điểm thi tốt nghiệp THPT</option>
                <option value="200">200 – Xét kết quả học tập THPT (Học bạ)</option>
                <option value="402">402 – Xét điểm ĐGNL (HSA – ĐHQGHN / TSA – ĐHBK)</option>
                <option value="405">405 – Điểm thi THPT kết hợp thi năng khiếu Vẽ</option>
                <option value="406">406 – Học bạ THPT kết hợp thi năng khiếu Vẽ</option>
              </select>
            </label>
            <label>
              <span>Tổ hợp xét tuyển mục tiêu</span>
              <select name="preferredCombination" value={form.preferredCombination || 'AUTO'} onChange={change}>
                {COMBINATIONS.map(([code, label]) => (
                  <option key={code} value={code}>{label}</option>
                ))}
              </select>
            </label>
            <label>
              <span>Khung ngân sách học phí dự kiến / học kỳ</span>
              <select name="tuitionBudgetTier" value={form.tuitionBudgetTier || '8M_TO_12M'} onChange={change}>
                <option value="UNDER_8M">Dưới 8 triệu/kỳ (Kinh tế, Luật, Ngôn ngữ, Thiết kế, Du lịch)</option>
                <option value="8M_TO_12M">8 – 12 triệu/kỳ (thêm CNTT, Kỹ thuật, Xây dựng, Kiến trúc)</option>
                <option value="12M_TO_20M">12 – 20 triệu/kỳ (thêm Dược học, Điều dưỡng ~15,8tr)</option>
                <option value="FLEXIBLE">Linh hoạt trên 20 triệu/kỳ (gồm Y khoa ~39,7tr, RHM ~49,9tr)</option>
              </select>
            </label>
            <label>
              <span>Nhóm định hướng đào tạo tại HUBT</span>
              <select name="hubtOrientation" value={form.hubtOrientation || 'UNDECIDED'} onChange={change}>
                <option value="UNDECIDED">Chưa cố định – muốn hệ thống gợi ý mở</option>
                <option value="TECH_ENGINEERING">Công nghệ &amp; kỹ thuật ứng dụng (CNTT, Ô tô, Cơ-điện tử...)</option>
                <option value="PRACTICAL_BUSINESS">Kinh tế, quản trị &amp; tài chính (QTKD, Kế toán, Ngân hàng...)</option>
                <option value="LANGUAGE_TOURISM">Ngôn ngữ &amp; du lịch (Anh, Trung, Nga, Lữ hành)</option>
                <option value="HEALTH_CARE">Khối Sức khỏe (Y khoa, Răng-Hàm-Mặt, Dược, Điều dưỡng)</option>
                <option value="LAW_PUBLIC">Luật kinh tế &amp; quản lý nhà nước</option>
                <option value="CREATIVE_DESIGN">Kiến trúc, Đồ họa &amp; Thiết kế nội thất</option>
              </select>
            </label>
            <label className="wide">
              <span>Mục tiêu nghề nghiệp mong muốn</span>
              <textarea
                name="careerGoal"
                value={form.careerGoal || ''}
                onChange={change}
                placeholder="Ví dụ: Em muốn làm lập trình phần mềm / phân tích dữ liệu, hoặc kinh doanh xuất nhập khẩu, hoặc dược sĩ..."
              />
            </label>
            <label className="wide">
              <span>Khu vực mong muốn học tập</span>
              <input name="preferredStudyLocation" value={form.preferredStudyLocation || ''} onChange={change} placeholder="Ví dụ: Hà Nội (cơ sở Vĩnh Tuy / Từ Sơn)" />
            </label>
          </div>

          <div style={{ marginTop: 24, padding: 18, borderRadius: 14, border: '1px solid #d9e6df', background: '#f7fbf9' }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 12, flexWrap: 'wrap', marginBottom: 12 }}>
              <div>
                <h2 style={{ margin: 0, fontSize: 16, display: 'flex', alignItems: 'center', gap: 8 }}>
                  <ClipboardCheck size={18} color="#08795d" /> Danh mục giấy tờ Bộ hồ sơ chuẩn HUBT 2026
                </h2>
                <p style={{ margin: '4px 0 0', fontSize: 13, color: '#586d67' }}>
                  Đánh dấu các giấy tờ đã chuẩn bị ({checklistDone}/{CHECKLIST_ITEMS.length} mục) để đối chiếu khi nộp hồ sơ xét tuyển/nhập học thật.
                </p>
              </div>
              <a
                href="https://tuyensinh.hubt.edu.vn/"
                target="_blank"
                rel="noreferrer"
                style={{ fontSize: 13, fontWeight: 650, color: '#08795d', display: 'inline-flex', alignItems: 'center', gap: 5 }}
              >
                Cổng Tuyển sinh HUBT <ExternalLink size={14} />
              </a>
            </div>
            <div style={{ display: 'grid', gap: 8 }}>
              {CHECKLIST_ITEMS.map(([key, label]) => (
                <label
                  key={key}
                  style={{
                    display: 'flex', alignItems: 'center', gap: 10, padding: '8px 12px',
                    borderRadius: 10, background: form.admissionChecklist?.[key] ? '#eaf7f1' : '#fff',
                    border: '1px solid ' + (form.admissionChecklist?.[key] ? '#a9dcc5' : '#e2eae5'),
                    cursor: 'pointer', fontWeight: 500, fontSize: 13.5,
                  }}
                >
                  <input
                    type="checkbox"
                    checked={Boolean(form.admissionChecklist?.[key])}
                    onChange={() => toggleDoc(key)}
                    style={{ width: 17, height: 17, accentColor: '#08795d', margin: 0 }}
                  />
                  <span>{label}</span>
                </label>
              ))}
            </div>
          </div>

          {error && (
            <div className="candidate-profile-alert candidate-profile-alert--error">{error}</div>
          )}
          {message && (
            <div className="candidate-profile-alert candidate-profile-alert--success">
              <CheckCircle2 /> {message}
            </div>
          )}

          <div className="candidate-profile-actions" style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: 12 }}>
            <div style={{ display: 'flex', gap: 14, flexWrap: 'wrap', fontSize: 13.5 }}>
              <Link to="/candidate/academic" style={{ color: '#08795d', fontWeight: 650 }}>→ Cập nhật điểm 5 môn THPT</Link>
              <Link to="/candidate/recommendations" style={{ color: '#08795d', fontWeight: 650 }}>→ Xem gợi ý ngành HUBT-5P</Link>
            </div>
            <button disabled={saving}>
              <Save />
              {saving ? 'Đang lưu...' : 'Lưu bộ hồ sơ chuẩn'}
            </button>
          </div>
          <p style={{ margin: '12px 0 0', fontSize: 12, color: '#647973', display: 'flex', alignItems: 'center', gap: 6 }}>
            <ShieldCheck size={14} /> Thông tin định danh (Họ tên, CCCD, SĐT, Email) được giữ riêng trong hệ thống; AI Chat chỉ dùng điểm số, DISC, tổ hợp và ngân sách ẩn danh.
          </p>
        </form>
      </section>
    </main>
  )
}
