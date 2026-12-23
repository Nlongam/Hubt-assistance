import { Bell, Bot, Boxes, BrainCircuit, ChartNoAxesCombined, GraduationCap, Home, Lightbulb, Settings, UserRound, UsersRound, BookOpenCheck } from 'lucide-react'
import { NavLink } from 'react-router-dom'
import logo from '../../assets/hubt-logo.png'

const navigation = [
  { to: '/admin', label: 'Tổng quan', icon: Home, end: true },
  { to: '/admin/users', label: 'Người dùng', icon: UsersRound },
  { to: '/admin/candidates', label: 'Thí sinh', icon: UserRound },
  { to: '/admin/admissions', label: 'Tuyển sinh', icon: GraduationCap },
  { to: '/admin/majors', label: 'Ngành học', icon: Boxes },
  { to: '/admin/disc', label: 'Quản trị DISC', icon: BrainCircuit },
  { to: '/admin/recommendations', label: 'Gợi ý ngành', icon: Lightbulb },
  { to: '/admin/matching-profiles', label: 'Trọng số ngành', icon: BrainCircuit },
  { to: '/admin/ai-assistant', label: 'AI Assistant', icon: Bot },
  { to: '/admin/notifications', label: 'Thông báo', icon: Bell, useUnread: true },
  { to: '/admin/research', label: 'Nghiên cứu ML', icon: ChartNoAxesCombined },
  { to: '/admin/reports', label: 'Báo cáo', icon: ChartNoAxesCombined },
  { to: '/admin/system', label: 'Hệ thống', icon: Settings },
]

export default function Sidebar({ collapsed, mobileOpen, onNavigate, unreadCount = 0 }) {
  return (
    <aside className={`sidebar ${collapsed ? 'collapsed' : ''} ${mobileOpen ? 'mobile-open' : ''}`}>
      <div className="sidebar-brand"><img src={logo} alt="HUBT" className="brand-logo" /><div className="brand-copy"><strong>HUBT Assistant</strong><span>Trường Đại học</span><span>Kinh doanh và Công nghệ Hà Nội</span></div></div>
      <nav className="sidebar-nav" aria-label="Điều hướng quản trị">
        {navigation.map(({ to, label, icon: Icon, useUnread, end }) => (
          <NavLink key={to} to={to} end={end} onClick={onNavigate} className={({ isActive }) => `nav-item ${isActive ? 'active' : ''}`} title={collapsed ? label : undefined}>
            <Icon size={21} strokeWidth={1.9} /><span className="nav-label">{label}</span>{useUnread && unreadCount > 0 ? <span className="nav-badge">{unreadCount > 99 ? '99+' : unreadCount}</span> : null}
          </NavLink>
        ))}
      </nav>
      <div className="sidebar-future-card"><div className="future-icon"><BookOpenCheck size={28} /></div><strong>Vì tương lai<br />thế hệ mới</strong><p>Kết nối tri thức<br />Dẫn lối thành công</p><div className="future-building" aria-hidden="true" /></div>
    </aside>
  )
}
