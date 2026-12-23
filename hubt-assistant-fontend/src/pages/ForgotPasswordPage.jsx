import { useEffect, useRef, useState } from 'react'
import { useLocation, useNavigate } from 'react-router-dom'
import { Mail, LockKeyhole, CheckCircle2, ArrowLeft, KeyRound } from 'lucide-react'
import { forgotPasswordApi, verifyResetOtpApi, resetPasswordApi } from '../services/authApi'
import { AuthShell, Field, Submit, Notice, BackLogin, Steps, PasswordStrength, passwordError, normalizeEmail, authError } from '../components/auth/AuthShell'

export default function ForgotPasswordPage(){
  const location=useLocation(),navigate=useNavigate()
  const [email,setEmail]=useState(location.state?.email||''),[step,setStep]=useState(0)
  const [otp,setOtp]=useState(''),[token,setToken]=useState(''),[password,setPassword]=useState(''),[confirm,setConfirm]=useState('')
  const [error,setError]=useState(''),[busy,setBusy]=useState(false),[resendUntil,setResendUntil]=useState(0),[sessionUntil,setSessionUntil]=useState(0),[now,setNow]=useState(Date.now())
  const otpRef=useRef(null)
  useEffect(()=>{if(step!==1 && step!==2)return; const id=setInterval(()=>setNow(Date.now()),1000);return()=>clearInterval(id)},[step])
  useEffect(()=>{if(step===1)otpRef.current?.focus()},[step])
  const cooldown=Math.max(0,Math.ceil((resendUntil-now)/1000))
  const remaining=Math.max(0,Math.ceil((sessionUntil-now)/1000))
  function restart(){setStep(0);setOtp('');setToken('');setPassword('');setConfirm('');setError('');setSessionUntil(0)}
  async function send(e){e?.preventDefault();if(busy || (step===1&&cooldown))return
    setBusy(true);setError('')
    try{const normalized=normalizeEmail(email);await forgotPasswordApi(normalized);setEmail(normalized);setOtp('');setNow(Date.now());setResendUntil(Date.now()+60000);setStep(1);otpRef.current?.focus()}
    catch(err){setError(authError(err,'Không gửi được yêu cầu.'))}finally{setBusy(false)}
  }
  async function verify(e){e.preventDefault();if(busy||otp.length!==6)return
    setBusy(true);setError('')
    try{const result=await verifyResetOtpApi(email,otp);if(!result?.resetToken)throw new Error('Missing reset token');setToken(result.resetToken);setOtp('');setNow(Date.now());setSessionUntil(Date.now()+Number(result.expiresIn||600)*1000);setStep(2)}
    catch(err){setError(authError(err,'Mã OTP không hợp lệ.'))}finally{setBusy(false)}
  }
  async function reset(e){e.preventDefault();if(busy)return
    if(!remaining){setError('Phiên đặt lại đã hết hạn. Vui lòng yêu cầu mã mới.');return}
    const invalid=passwordError(password)
    if(invalid)return setError(invalid)
    if(password!==confirm)return setError('Hai mật khẩu chưa khớp.')
    setBusy(true);setError('')
    try{await resetPasswordApi(token,password,confirm);setToken('');setPassword('');setConfirm('');setStep(3)}
    catch(err){setError(authError(err,'Không đặt lại được mật khẩu.'))}finally{setBusy(false)}
  }
  return <AuthShell mode="reset">
    <Steps step={step}/>
    {step===0 && <>
      <div className="hauth-heading"><h2>Quên mật khẩu?</h2><p>Nhập email liên kết với tài khoản để nhận mã xác thực.</p></div>
      <form className="hauth-form" onSubmit={send}>
        <Field label="Email tài khoản" icon={Mail} type="email" autoComplete="email" placeholder="email@example.com" value={email} required onChange={e=>setEmail(e.target.value)}/>
        {error&&<Notice error>{error}</Notice>}
        <Submit busy={busy} label="Gửi mã xác thực" waiting="Đang gửi yêu cầu..."/>
      </form><BackLogin/>
    </>}
    {step===1 && <>
      <div className="hauth-heading"><h2>Nhập mã xác thực</h2><p>Nếu email <strong>{email}</strong> có tài khoản, hệ thống sẽ gửi mã OTP. Hãy kiểm tra cả thư rác.</p></div>
      <form className="hauth-form" onSubmit={verify}>
        <label className="hauth-field"><span>Mã OTP 6 chữ số</span><div className="hauth-otp-wrap"><input ref={otpRef} aria-label="Mã OTP 6 chữ số" autoComplete="one-time-code" inputMode="numeric" pattern="[0-9]{6}" maxLength={6} value={otp} onChange={e=>setOtp(e.target.value.replace(/\D/g,'').slice(0,6))} required/><div className="hauth-otp-cells" aria-hidden="true">{Array.from({length:6},(_,i)=><span key={i} className={i===otp.length?'current':''}>{otp[i]||'·'}</span>)}</div></div></label>
        {error&&<Notice error>{error}</Notice>}
        <Submit busy={busy} disabled={otp.length!==6} label="Xác thực mã" waiting="Đang xử lý..."/>
      </form>
      <div className="hauth-options hauth-resend"><button type="button" disabled={busy} onClick={restart}><ArrowLeft size={16}/> Đổi email</button><button type="button" disabled={!!cooldown||busy} onClick={send}>{cooldown?'Gửi lại sau '+cooldown+'s':'Gửi lại mã'}</button></div>
    </>}
    {step===2 && <>
      <div className="hauth-heading"><h2>Tạo mật khẩu mới</h2><p>Mã OTP đã được xác thực. Phiên còn {Math.floor(remaining/60)}:{String(remaining%60).padStart(2,'0')}.</p></div>
      <form className="hauth-form" onSubmit={reset}>
        <Field label="Mật khẩu mới" type="password" icon={KeyRound} autoComplete="new-password" placeholder="Ít nhất 8 ký tự" required minLength={8} maxLength={72} value={password} onChange={e=>setPassword(e.target.value)}/>
        <PasswordStrength password={password}/>
        <Field label="Xác nhận mật khẩu" type="password" icon={LockKeyhole} autoComplete="new-password" required placeholder="Nhập lại mật khẩu" value={confirm} onChange={e=>setConfirm(e.target.value)}/>
        {error&&<Notice error>{error}</Notice>}
        {!remaining&&<Notice error>Phiên xác thực đã hết hạn. Hãy yêu cầu mã mới.</Notice>}
        <Submit busy={busy} disabled={!remaining} label="Đổi mật khẩu" waiting="Đang cập nhật..."/>
      </form><button type="button" className="hauth-back" onClick={restart} disabled={busy}>Yêu cầu mã mới</button>
    </>}
    {step===3 && <div className="hauth-success"><div><CheckCircle2 size={44}/></div><h2>Đổi mật khẩu thành công</h2><p>Bạn có thể sử dụng mật khẩu mới để đăng nhập vào HUBT Assistant.</p><button className="hauth-submit" onClick={()=>navigate('/login',{replace:true,state:{email,resetDone:true}})}>Đăng nhập ngay</button></div>}
  </AuthShell>
}
