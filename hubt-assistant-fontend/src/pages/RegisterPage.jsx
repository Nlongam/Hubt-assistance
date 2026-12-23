import { useState } from 'react'
import { Link, Navigate, useNavigate } from 'react-router-dom'
import { Mail, LockKeyhole, UserRound, CheckCircle2 } from 'lucide-react'
import { useAuth } from '../context/AuthContext'
import { registerApi } from '../services/authApi'
import { AuthShell, Tabs, Field, Submit, Notice, PasswordStrength, passwordError, normalizeEmail, authError } from '../components/auth/AuthShell'

export default function RegisterPage(){
  const {login,isAuthenticated,initializing}=useAuth(), navigate=useNavigate()
  const [fullName,setFullName]=useState(''),[email,setEmail]=useState(''),[password,setPassword]=useState(''),[confirm,setConfirm]=useState('')
  const [busy,setBusy]=useState(false),[error,setError]=useState(''),[created,setCreated]=useState(false)
  if(!initializing&&isAuthenticated&&!created&&!busy) return <Navigate to="/" replace/>
  async function submit(e){
    e.preventDefault(); if(busy||created)return
    if(!fullName.trim())return setError('Vui lòng nhập họ và tên.')
    const invalid=passwordError(password)
    if(invalid)return setError(invalid)
    if(password!==confirm)return setError('Hai mật khẩu chưa khớp.')
    setBusy(true);setError('')
    const normalized=normalizeEmail(email)
    try{
      await registerApi(fullName.trim(),normalized,password)
      setCreated(true)
      try {
        await login({email:normalized,password,remember:false})
        navigate('/candidate/profile',{replace:true})
      }catch{
        navigate('/login',{replace:true,state:{email:normalized,registered:true}})
      }
    }catch(err){setError(authError(err,'Không tạo được tài khoản.'))}
    finally{setBusy(false)}
  }
  return <AuthShell mode="register">
    <Tabs mode="register"/>
    <div className="hauth-heading"><h2>Tạo tài khoản thí sinh</h2><p>Đăng ký để bắt đầu hồ sơ cá nhân và nhận gợi ý ngành học.</p></div>
    <form className="hauth-form" onSubmit={submit}>
      <Field label="Họ và tên" icon={UserRound} autoComplete="name" placeholder="Nguyễn Văn A" required maxLength={255} value={fullName} onChange={e=>setFullName(e.target.value)}/>
      <Field label="Email" icon={Mail} type="email" autoComplete="email" placeholder="email@example.com" required maxLength={255} value={email} onChange={e=>setEmail(e.target.value)}/>
      <Field label="Mật khẩu" icon={LockKeyhole} type="password" autoComplete="new-password" placeholder="Ít nhất 8 ký tự" required minLength={8} maxLength={72} value={password} onChange={e=>setPassword(e.target.value)}/>
      <PasswordStrength password={password}/>
      <Field label="Xác nhận mật khẩu" icon={LockKeyhole} type="password" autoComplete="new-password" placeholder="Nhập lại mật khẩu" required value={confirm} onChange={e=>setConfirm(e.target.value)}/>
      {confirm && confirm===password && <span className="hauth-match"><CheckCircle2 size={15}/> Mật khẩu đã khớp</span>}
      {confirm && confirm!==password && <span className="hauth-mismatch">Mật khẩu xác nhận chưa khớp.</span>}
      {error && <Notice error>{error}</Notice>}
      <Submit busy={busy} disabled={created} label="Tạo tài khoản" waiting={created?'Đang mở hồ sơ...':'Đang tạo tài khoản...'}/>
    </form>
    <div className="hauth-switch">Đã có tài khoản? <Link to="/login">Đăng nhập</Link></div>
  </AuthShell>
}
