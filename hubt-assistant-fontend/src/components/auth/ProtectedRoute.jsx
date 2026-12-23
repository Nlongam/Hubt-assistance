import { useState } from 'react'
import { Navigate, Link, useLocation, useNavigate } from 'react-router-dom'
import { ShieldCheck, LogOut, UserRoundPlus, ArrowRight } from 'lucide-react'
import { useAuth } from '../../context/AuthContext'
import './RoleGate.css'

function CandidateRoleGate() {
  const {user, isAdmin, logout, refreshUser}=useAuth()
  const navigate=useNavigate(), location=useLocation()
  const [busy,setBusy]=useState(false)
  async function switchAccount(register=false){
    if(busy)return
    setBusy(true)
    try {await logout()}
    finally{navigate(register?'/register':'/login',{replace:true,state:register?undefined:{from:{pathname:location.pathname}}});setBusy(false)}
  }
  return <section className="hubt-role-gate">
    <div className="hubt-role-card">
      <div className="hubt-role-icon"><ShieldCheck size={32}/></div>
      <h1>Chức năng dành cho thí sinh &amp; phụ huynh</h1>
      <p>Bạn đang đăng nhập bằng tài khoản <strong>{user?.fullName || user?.email || 'hiện tại'}</strong>, chưa có quyền Thí sinh hoặc Phụ huynh.</p>
      <p>Để nhập hồ sơ học tập, làm bài DISC, xem gợi ý ngành HUBT-5P và trò chuyện AI theo hồ sơ, hãy đăng nhập bằng tài khoản Thí sinh hoặc Phụ huynh.</p>
      <div className="hubt-role-actions">
        <button type="button" disabled={busy} className="hubt-role-primary" onClick={()=>switchAccount(false)}><LogOut size={18}/> {busy?'Đang chuyển tài khoản...':'Đổi sang tài khoản Thí sinh / Phụ huynh'}</button>
        <button type="button" disabled={busy} className="hubt-role-secondary" onClick={()=>switchAccount(true)}><UserRoundPlus size={18}/> Đăng ký tài khoản mới</button>
        <button type="button" disabled={busy} className="hubt-role-text" onClick={refreshUser}>Kiểm tra lại quyền tài khoản</button>
        <Link to={isAdmin?'/admin':'/'} className="hubt-role-text">{isAdmin?'Về trang quản trị':'Về trang chủ'} <ArrowRight size={16}/></Link>
      </div>
    </div>
  </section>
}

export default function ProtectedRoute({ children, requireAdmin = true, requireCandidate = false }) {
  const { initializing, isAuthenticated, isAdmin, isPortalUser } = useAuth()
  const location = useLocation()
  if (initializing) {
    return <div className="auth-loading"><span className="spinner" /><p>Đang xác thực phiên đăng nhập...</p></div>
  }
  if (!isAuthenticated) return <Navigate to="/login" state={{ from: location }} replace />
  if (requireAdmin && !isAdmin) return <Navigate to="/403" replace />
  // Never mount private portal pages for admin-only roles (prevents repeated 403 requests).
  if (requireCandidate && !isPortalUser) return <CandidateRoleGate />
  return children
}
