import { NavLink, Outlet, useLocation, Link } from 'react-router-dom'
import { LayoutDashboard, UserRound, GraduationCap, Heart, BrainCircuit, Compass, MessageCircle, FlaskConical, ShieldCheck } from 'lucide-react'
import { useEffect, useLayoutEffect, useRef } from 'react'
import { useAuth } from '../../context/AuthContext'
import './CandidateWorkspace.css'

const links = [
  ['/candidate', 'Tổng quan', LayoutDashboard, true],
  ['/candidate/profile', 'Hồ sơ', UserRound],
  ['/candidate/academic', 'Học tập', GraduationCap],
  ['/candidate/interests', 'Sở thích', Heart],
  ['/candidate/disc', 'DISC', BrainCircuit],
  ['/candidate/recommendations', 'Gợi ý ngành', Compass],
  ['/candidate/research', 'Nghiên cứu ML', FlaskConical],
  ['/candidate/ai-chat', 'Chat AI', MessageCircle],
]

export default function CandidateWorkspace() {
  const { isAdmin } = useAuth()
  const location = useLocation()
  const chat = location.pathname.startsWith('/candidate/ai-chat')
  const navigationRef = useRef(null)
  const contentRef = useRef(null)
  useLayoutEffect(() => {
    if (contentRef.current) contentRef.current.scrollTop = 0
  }, [location.pathname])
  useEffect(() => {
    const nav = navigationRef.current
    if (!nav) return
    const centerActive = () => {
      const active = nav.querySelector('.cw-link.active')
      if (active && nav.scrollWidth > nav.clientWidth) {
        const item = active.getBoundingClientRect(), viewport = nav.getBoundingClientRect()
        nav.scrollLeft += item.left - viewport.left - (viewport.width - item.width) / 2
      }
    }
    const frame = requestAnimationFrame(centerActive)
    const observer = typeof ResizeObserver !== 'undefined' ? new ResizeObserver(centerActive) : null
    observer?.observe(nav)
    return () => {cancelAnimationFrame(frame);observer?.disconnect()}
  }, [location.pathname])
  return (
    <div className={'cw-shell' + (chat ? ' cw-chat' : '')}>
      {!chat && <div className="cw-navigation">
        <nav aria-label="Chức năng thí sinh" className="cw-navigation-inner" ref={navigationRef}>
          {links.map(([to, label, Icon, end]) => (
            <NavLink key={to} to={to} end={!!end} className={({ isActive }) => 'cw-link' + (isActive ? ' active' : '')}>
              <Icon size={18} strokeWidth={1.8} aria-hidden="true" />
              <span>{label}</span>
            </NavLink>
          ))}
          {isAdmin && <Link to="/admin" className="cw-link"><ShieldCheck size={18} aria-hidden="true" /><span>Quản trị</span></Link>}
        </nav>
      </div>}
      <div className="cw-content" ref={contentRef} tabIndex={chat ? undefined : 0} role="region" aria-label="Nội dung trang"><Outlet /></div>
    </div>
  )
}
