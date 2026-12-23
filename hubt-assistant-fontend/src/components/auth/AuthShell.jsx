import { useState } from 'react'
import { Link } from 'react-router-dom'
import { ArrowLeft, ArrowRight, BookOpen, Check, ChevronRight, Eye, EyeOff, GraduationCap, Home, LockKeyhole, ShieldCheck, Sparkles, Target, LoaderCircle } from 'lucide-react'
import logo from '../../assets/hubt-logo.png'
import campus from '../../assets/hubt-home-campus.jpg'
import './AuthFlow.css'

const content = {
  login: { eyebrow: 'Không gian tuyển sinh HUBT', title: <>Khám phá tương lai,<br/> <em>bắt đầu từ bạn.</em></>, blurb: 'Một nơi để tìm hiểu ngành học, khám phá bản thân và chuẩn bị cho bước tiếp theo.' },
  register: { eyebrow: 'Hành trình của bạn', title: <>Chọn ngành bằng<br/><em>hiểu biết, không phỏng đoán.</em></>, blurb: 'Tạo hồ sơ cá nhân để khám phá đặc điểm DISC, xem ngành học phù hợp và nhận tư vấn tuyển sinh.' },
  reset: { eyebrow: 'Bảo mật tài khoản', title: <>Quay lại hành trình<br/><em>của chính bạn.</em></>, blurb: 'Xác thực qua email để đặt lại mật khẩu và tiếp tục sử dụng hồ sơ tuyển sinh của bạn.' }
}

export function AuthShell({ mode, children }) {
  const info = content[mode]
  return <main className="hauth">
    <aside className="hauth-visual" style={{backgroundImage: 'linear-gradient(165deg,rgba(4,52,47,.92),rgba(5,67,52,.72) 58%,rgba(3,39,35,.96)),url("' + campus + '")'}}>
      <Link className="hauth-brand" to="/"><span className="hauth-logo"><img src={logo} alt="Logo HUBT"/></span><span><strong>HUBT Assistant</strong><small>Đại học Kinh doanh và Công nghệ Hà Nội</small></span></Link>
      <div className="hauth-visual-inner">
        <div className="hauth-visual-label"><span/> {info.eyebrow}</div>
        <h1>{info.title}</h1><p>{info.blurb}</p>
        <div className="hauth-path">
          {mode === 'reset' ? <>
            <Path icon={ShieldCheck} title="Xác thực email" detail="Nhận mã OTP bảo mật qua hộp thư" />
            <Path icon={LockKeyhole} title="Tạo mật khẩu mới" detail="Đổi mật khẩu sau khi xác thực" />
          </> : <>
            <Path icon={BookOpen} title="Khám phá ngành học" detail="Thông tin tuyển sinh và chương trình đào tạo"/>
            <Path icon={Target} title="Hiểu bản thân" detail="Hồ sơ học tập và đánh giá DISC"/>
            <Path icon={Sparkles} title="Định hướng cùng AI" detail="Gợi ý ngành và tư vấn theo hồ sơ"/>
          </>}
        </div>
      </div>
      <div className="hauth-visual-foot"><GraduationCap size={21}/><span>Tri thức hôm nay, kiến tạo tương lai.</span></div>
    </aside>
    <section className="hauth-main">
      <header className="hauth-top"><Link className="hauth-mobile" to="/"><img src={logo} alt="HUBT"/> HUBT Assistant</Link><Link className="hauth-home" to="/"><Home size={17}/> Trang chủ <ChevronRight size={15}/></Link></header>
      <div className="hauth-content" key={mode}>{children}</div>
      <footer className="hauth-footer"><ShieldCheck size={16}/> HUBT Assistant <span>·</span> Hệ thống tư vấn tuyển sinh <span>·</span> V4</footer>
    </section>
  </main>
}
function Path({icon: Icon, title, detail}) {
  return <div className="hauth-path-item"><span><Icon size={20}/></span><div><strong>{title}</strong><small>{detail}</small></div><ChevronRight size={16}/></div>
}
export function Tabs({ mode }) {
  return <nav aria-label="Tài khoản" className="hauth-tabs"><Link className={mode==='login'?'active':''} to="/login" aria-current={mode==='login'?'page':undefined}>Đăng nhập</Link><Link className={mode==='register'?'active':''} to="/register" aria-current={mode==='register'?'page':undefined}>Đăng ký</Link></nav>
}
export function Field({label, icon: Icon, type='text', children, ...props}) {
  const [visible,setVisible] = useState(false)
  return <label className="hauth-field"><span>{label}</span><span className="hauth-input">{Icon && <Icon size={19}/>}<input type={type==='password'&&visible?'text':type} {...props}/>{type==='password' && <button type="button" title={visible?'Ẩn mật khẩu':'Hiện mật khẩu'} aria-label={visible?'Ẩn mật khẩu':'Hiện mật khẩu'} aria-pressed={visible} onClick={()=>setVisible(s=>!s)}>{visible?<EyeOff size={19}/>:<Eye size={19}/>}</button>}</span>{children}</label>
}
export function Submit({busy, label, waiting, disabled=false}) {
  return <button type="submit" className="hauth-submit" disabled={busy||disabled}>{busy?<><LoaderCircle size={20} className="hauth-spin"/> {waiting}</>:<>{label}<ArrowRight size={19}/></>}</button>
}
export function Notice({ error, children }) {
  return <div className={'hauth-notice '+(error?'error':'info')} role={error?'alert':'status'}>{children}</div>
}
export function BackLogin() {
  return <Link className="hauth-back" to="/login"><ArrowLeft size={17}/> Quay lại đăng nhập</Link>
}
export const normalizeEmail = email => email.trim().toLowerCase()
export const passwordError = password => {
  if (password.length < 8) return 'Mật khẩu cần ít nhất 8 ký tự.'
  if (new TextEncoder().encode(password).length > 72) return 'Mật khẩu quá dài (tối đa 72 byte).'
  return ''
}
export function PasswordStrength({password}) {
  const checks = [password.length>=8, /[A-Z]/.test(password)&&/[a-z]/.test(password), /[0-9]/.test(password), /[^a-zA-Z0-9\s]/.test(password)]
  const count = checks.filter(Boolean).length
  return <div className="hauth-strength"><div className="hauth-strength-bars" aria-hidden="true">{checks.map((_,i)=><i key={i} className={password&&i<count?'filled':''}/>)}</div><span>{password?['Rất yếu','Yếu','Trung bình','Khá','Mạnh'][count]:'Độ mạnh mật khẩu'} · Nên dùng chữ hoa, chữ thường, số và ký tự đặc biệt.</span></div>
}
export function Steps({step}) {
  const labels=['Email','Mã OTP','Mật khẩu']
  return <ol className="hauth-steps" aria-label="Tiến trình đặt lại mật khẩu">{labels.map((label,i)=><li key={label} className={step>i?'done':step===i?'current':''} aria-current={step===i?'step':undefined}><span>{step>i?<Check size={16}/>:i+1}</span><small>{label}</small></li>)}</ol>
}
export function authError(error, fallback) {
  const body=error.response?.data
  const fields=body?.errors
  if(fields && Object.values(fields).length) return Object.values(fields).join(' · ')
  if(!error.response) return 'Không kết nối được hệ thống. Kiểm tra backend và thử lại.'
  if(error.response.status>=500) return body?.code==='MAIL_UNAVAILABLE' ? body.message : 'Hệ thống chưa xử lý được yêu cầu. Vui lòng thử lại hoặc liên hệ quản trị viên.'
  return body?.message || fallback
}
