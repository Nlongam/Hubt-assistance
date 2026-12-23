import { useState } from 'react'
import { Link, Navigate, useLocation, useNavigate } from 'react-router-dom'
import { Mail, LockKeyhole, UserRoundPlus } from 'lucide-react'
import { useAuth } from '../context/AuthContext'
import { AuthShell, Tabs, Field, Submit, Notice, normalizeEmail, authError } from '../components/auth/AuthShell'

export default function LoginPage() {
  const {login, isAuthenticated, isAdmin, initializing}=useAuth()
  const location=useLocation(), navigate=useNavigate()
  const requested=location.state?.from?.pathname
  const target=typeof requested==='string' && requested.startsWith('/') && !requested.startsWith('//') && !['/login','/register','/forgot-password'].includes(requested)?requested:null
  const [email,setEmail]=useState(location.state?.email||'')
  const [password,setPassword]=useState('')
  const [remember,setRemember]=useState(false)
  const [busy,setBusy]=useState(false), [error,setError]=useState('')
  if(!initializing && isAuthenticated) return <Navigate to={target || (isAdmin?'/admin':'/')} replace/>
  async function submit(event) {
    event.preventDefault()
    if(busy) return
    setBusy(true); setError('')
    try {const user=await login({email:normalizeEmail(email),password,remember}); navigate(target|| (user.roles?.includes('SYSTEM_ADMIN')?'/admin':'/'),{replace:true})}
    catch(e){setError(authError(e,'Email hoặc mật khẩu không đúng.'))}
    finally{setBusy(false)}
  }
  return <AuthShell mode="login">
    <Tabs mode="login"/>
    <div className="hauth-heading"><h2>Chào mừng trở lại</h2><p>Đăng nhập để tiếp tục hồ sơ và hành trình định hướng ngành học.</p></div>
    {location.state?.resetDone && <Notice>Mật khẩu đã được cập nhật. Hãy đăng nhập bằng mật khẩu mới.</Notice>}
    {location.state?.registered && <Notice>Tài khoản đã được tạo. Bạn có thể đăng nhập ngay.</Notice>}
    <form className="hauth-form" onSubmit={submit}>
      <Field label="Email" icon={Mail} type="email" autoComplete="username" placeholder="email@example.com" required value={email} onChange={e=>setEmail(e.target.value)}/>
      <Field label="Mật khẩu" icon={LockKeyhole} type="password" autoComplete="current-password" placeholder="Nhập mật khẩu" required value={password} onChange={e=>setPassword(e.target.value)}/>
      <div className="hauth-options"><label><input type="checkbox" checked={remember} onChange={e=>setRemember(e.target.checked)}/> Ghi nhớ đăng nhập</label><Link to="/forgot-password" state={{email}}>Quên mật khẩu?</Link></div>
      {error && <Notice error>{error}</Notice>}
      <Submit busy={busy} label="Đăng nhập" waiting="Đang xác thực..."/>
    </form>
    <div className="hauth-register-cta">
      <span>Bạn chưa có tài khoản?</span>
      <Link to="/register" className="hauth-register-button"><UserRoundPlus size={19}/> Đăng ký tài khoản mới</Link>
    </div>
  </AuthShell>
}
