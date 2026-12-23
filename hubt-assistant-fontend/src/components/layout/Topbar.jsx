import { Bell, ChevronDown, LogOut, Menu, Search, UserRound } from 'lucide-react'
import { useEffect, useRef, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { useAuth } from '../../context/AuthContext'
import { useAvatar } from '../../context/AvatarContext'
import AccountAvatar from '../avatar/AccountAvatar'

export default function Topbar({ onToggleSidebar, onOpenMobile, unreadCount = 0 }) {
  const { user, logout } = useAuth()
  const { openEditor } = useAvatar()
  const navigate = useNavigate()
  const [open, setOpen] = useState(false)
  const menuRef = useRef(null)

  useEffect(() => {
    const close = (e) => { if (menuRef.current && !menuRef.current.contains(e.target)) setOpen(false) }
    document.addEventListener('mousedown', close)
    return () => document.removeEventListener('mousedown', close)
  }, [])

  const handleLogout = async () => { await logout(); navigate('/login', { replace: true }) }
  const initial = (user?.fullName || user?.email || 'A').trim().charAt(0).toUpperCase()

  return (
    <header className="topbar">
      <button className="topbar-menu desktop-menu" onClick={onToggleSidebar} aria-label="Thu gọn sidebar"><Menu size={22} /></button>
      <button className="topbar-menu mobile-menu" onClick={onOpenMobile} aria-label="Mở sidebar"><Menu size={22} /></button>
      <label className="global-search"><Search size={20} /><input type="search" placeholder="Tìm kiếm trong khu vực quản trị..." /></label>
      <div className="topbar-actions">
        <button className="notification-button" aria-label="Thông báo" onClick={() => navigate('/admin/notifications')}><Bell size={22} />{unreadCount > 0 ? <span>{unreadCount > 99 ? '99+' : unreadCount}</span> : null}</button>
        <div className="topbar-divider" />
        <div className="profile-menu" ref={menuRef}>
          <button className="admin-profile" onClick={() => setOpen((v) => !v)}><AccountAvatar className="admin-avatar"/><span className="admin-copy"><strong>{user?.fullName || 'Admin'}</strong><small>{user?.email || 'Quản trị hệ thống'}</small></span><ChevronDown size={17} /></button>
          {open ? <div className="profile-dropdown"><div className="dropdown-user"><AccountAvatar className="admin-avatar small"/><div><strong>{user?.fullName}</strong><small>{user?.roles?.join(', ')}</small></div></div><button onClick={() => { setOpen(false); openEditor() }}><UserRound size={16} /> Đổi ảnh đại diện</button><button onClick={() => navigate('/admin/system')}><UserRound size={16} /> Tài khoản / hệ thống</button><button className="danger" onClick={handleLogout}><LogOut size={16} /> Đăng xuất</button></div> : null}
        </div>
      </div>
    </header>
  )
}
