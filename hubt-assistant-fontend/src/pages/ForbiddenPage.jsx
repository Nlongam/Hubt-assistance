import { ShieldX } from 'lucide-react'
import { Link } from 'react-router-dom'
export default function ForbiddenPage() { return <div className="simple-auth-page"><div className="simple-auth-card"><span className="simple-auth-icon danger"><ShieldX size={28} /></span><h1>403 — Không có quyền</h1><p>Tài khoản hiện tại không có vai trò SYSTEM_ADMIN để truy cập khu vực quản trị.</p><Link className="login-submit link-button" to="/login">Quay lại đăng nhập</Link></div></div> }
