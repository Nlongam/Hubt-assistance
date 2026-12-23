import { useState } from 'react'
import { Link, Navigate, useNavigate } from 'react-router-dom'
import { Mail, LockKeyhole, UserRound, CheckCircle2, GraduationCap, Users, Phone } from 'lucide-react'
import { useAuth } from '../context/AuthContext'
import { registerApi } from '../services/authApi'
import { AuthShell, Tabs, Field, Submit, Notice, PasswordStrength, passwordError, normalizeEmail, authError } from '../components/auth/AuthShell'

const ROLES = [
  {
    code: 'CANDIDATE',
    label: 'Học sinh / Thí sinh',
    Icon: GraduationCap,
    desc: 'Lưu hồ sơ THPT, làm trắc nghiệm DISC, nhận gợi ý 26 ngành HUBT và hỏi AI.',
  },
  {
    code: 'PARENT',
    label: 'Phụ huynh',
    Icon: Users,
    desc: 'Đồng hành chọn ngành cùng con, đối chiếu học phí – điểm chuẩn K31 và hỏi AI.',
  },
]

export default function RegisterPage() {
  const { login, isAuthenticated, initializing } = useAuth()
  const navigate = useNavigate()
  const [role, setRole] = useState('CANDIDATE')
  const [relationship, setRelationship] = useState('MOTHER')
  const [fullName, setFullName] = useState('')
  const [phone, setPhone] = useState('')
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [confirm, setConfirm] = useState('')
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')
  const [created, setCreated] = useState(false)

  if (!initializing && isAuthenticated && !created && !busy) return <Navigate to="/" replace />

  async function submit(e) {
    e.preventDefault()
    if (busy || created) return
    if (!fullName.trim()) return setError('Vui lòng nhập họ và tên.')
    const invalid = passwordError(password)
    if (invalid) return setError(invalid)
    if (password !== confirm) return setError('Hai mật khẩu chưa khớp.')
    setBusy(true)
    setError('')
    const normalized = normalizeEmail(email)
    try {
      await registerApi(fullName.trim(), normalized, password, role, phone, relationship)
      setCreated(true)
      try {
        await login({ email: normalized, password, remember: false })
        navigate('/candidate/profile', { replace: true })
      } catch {
        navigate('/login', { replace: true, state: { email: normalized, registered: true } })
      }
    } catch (err) {
      setError(authError(err, 'Không tạo được tài khoản.'))
    } finally {
      setBusy(false)
    }
  }

  return (
    <AuthShell mode="register">
      <Tabs mode="register" />
      <div className="hauth-heading">
        <h1>{role === 'PARENT' ? 'Tạo tài khoản phụ huynh' : 'Tạo tài khoản thí sinh'}</h1>
        <p>
          {role === 'PARENT'
            ? 'Đồng hành cùng con tra cứu điểm chuẩn, học phí K31 và nhận gợi ý ngành HUBT sát thực tế.'
            : 'Đăng ký để hoàn thiện bộ hồ sơ tuyển sinh HUBT và nhận gợi ý ngành cá nhân hóa.'}
        </p>
      </div>
      <form className="hauth-form" onSubmit={submit}>
        <div className="hauth-field">
          <span>Bạn là <span className="hauth-req">*</span></span>
          <div className="hauth-roles" role="radiogroup" aria-label="Chọn vai trò đăng ký">
            {ROLES.map(({ code, label, Icon, desc }) => (
              <button
                type="button"
                key={code}
                role="radio"
                aria-checked={role === code}
                className={'hauth-role-card' + (role === code ? ' active' : '')}
                onClick={() => setRole(code)}
              >
                <span className="hauth-role-card-head">
                  <Icon size={18} /> {label}
                </span>
                <small>{desc}</small>
              </button>
            ))}
          </div>
        </div>

        {role === 'PARENT' && (
          <label className="hauth-field">
            <span>Mối quan hệ với thí sinh</span>
            <select
              className="hauth-select"
              value={relationship}
              onChange={(e) => setRelationship(e.target.value)}
            >
              <option value="MOTHER">Mẹ của thí sinh</option>
              <option value="FATHER">Bố của thí sinh</option>
              <option value="GUARDIAN">Người giám hộ</option>
              <option value="OTHER">Người thân khác</option>
            </select>
          </label>
        )}

        <Field
          label={<>Họ và tên <span className="hauth-req">*</span></>}
          icon={UserRound}
          autoComplete="name"
          placeholder={role === 'PARENT' ? 'Ví dụ: Trần Thị B' : 'Ví dụ: Nguyễn Văn A'}
          required
          maxLength={255}
          value={fullName}
          onChange={(e) => setFullName(e.target.value)}
        />
        <Field
          label="Số điện thoại (tùy chọn)"
          icon={Phone}
          type="tel"
          autoComplete="tel"
          placeholder="0912 345 678"
          maxLength={20}
          value={phone}
          onChange={(e) => setPhone(e.target.value)}
        />
        <Field
          label={<>Email <span className="hauth-req">*</span></>}
          icon={Mail}
          type="email"
          autoComplete="email"
          placeholder="email@example.com"
          required
          maxLength={255}
          value={email}
          onChange={(e) => setEmail(e.target.value)}
        />
        <Field
          label={<>Mật khẩu <span className="hauth-req">*</span></>}
          icon={LockKeyhole}
          type="password"
          autoComplete="new-password"
          placeholder="Ít nhất 8 ký tự"
          required
          minLength={8}
          maxLength={72}
          value={password}
          onChange={(e) => setPassword(e.target.value)}
        />
        <PasswordStrength password={password} />
        <Field
          label={<>Xác nhận mật khẩu <span className="hauth-req">*</span></>}
          icon={LockKeyhole}
          type="password"
          autoComplete="new-password"
          placeholder="Nhập lại mật khẩu"
          required
          value={confirm}
          onChange={(e) => setConfirm(e.target.value)}
        />
        {confirm && confirm === password && (
          <span className="hauth-match"><CheckCircle2 size={15} /> Mật khẩu đã khớp</span>
        )}
        {confirm && confirm !== password && (
          <span className="hauth-mismatch">Mật khẩu xác nhận chưa khớp.</span>
        )}
        <p className="hauth-terms">
          Dữ liệu hồ sơ chỉ phục vụ tư vấn định hướng tuyển sinh HUBT; thông tin định danh cá nhân không được gửi ra nhà cung cấp AI.
        </p>
        {error && <Notice error>{error}</Notice>}
        <Submit
          busy={busy}
          disabled={created}
          label={role === 'PARENT' ? 'Tạo tài khoản phụ huynh' : 'Tạo tài khoản thí sinh'}
          waiting={created ? 'Đang mở hồ sơ...' : 'Đang tạo tài khoản...'}
        />
      </form>
      <div className="hauth-switch">
        Đã có tài khoản? <Link to="/login">Đăng nhập</Link>
      </div>
    </AuthShell>
  )
}
