import {
  LogOut,
  ChevronDown, LayoutDashboard, GraduationCap, BrainCircuit, Heart, FlaskConical, ShieldCheck, Compass, MessageCircle,
  Menu,
  Search,
  UserRound,
  UserRoundPlus,
  X,
} from 'lucide-react'
import {
  Link,
  NavLink,
  useLocation,
} from 'react-router-dom'
import { useEffect, useRef, useState } from 'react'
import { useAuth } from '../../context/AuthContext'
import { useAvatar } from '../../context/AvatarContext'
import AccountAvatar from '../avatar/AccountAvatar'
import logo from '../../assets/hubt-logo.png'
import './PublicHeaderAuth.css'

const nav = [
  ['/', 'Trang chủ'],
  ['/admissions', 'Tuyển sinh'],
  ['/majors', 'Ngành học'],
  ['/candidate/disc', 'DISC'],
  ['/candidate/recommendations', 'Gợi ý ngành'],
  ['/candidate/ai-chat', 'AI Chat'],
]

export default function PublicHeader() {
  const [open, setOpen] = useState(false)
  const [accountOpen, setAccountOpen] = useState(false)
  const accountRef = useRef(null), accountButton = useRef(null)

  const {
    isAuthenticated,
    isAdmin,
    isPortalUser,
    isParent,
    user,
    logout,
  } = useAuth()

  const { openEditor } = useAvatar()
  const location = useLocation()

  const inWorkspace = location.pathname === '/candidate' || location.pathname.startsWith('/candidate/')
  const visibleNav = inWorkspace ? nav.filter(([path]) => !path.startsWith('/candidate/')) : nav

  useEffect(()=>{setOpen(false);setAccountOpen(false)},[location.pathname])
  useEffect(()=>{
    if(!accountOpen)return
    const outside=e=>{if(!accountRef.current?.contains(e.target))setAccountOpen(false)}
    const escape=e=>{if(e.key==='Escape'){setAccountOpen(false);accountButton.current?.focus()}}
    document.addEventListener('pointerdown',outside);document.addEventListener('keydown',escape)
    return()=>{document.removeEventListener('pointerdown',outside);document.removeEventListener('keydown',escape)}
  },[accountOpen])
  const isActive = (path) =>
    path === '/'
      ? location.pathname === '/'
      : location.pathname.startsWith(path)

  return (
    <header className="ps-header">
      <div className="ps-header__inner">
        <Link
          to="/"
          className="ps-brand"
          onClick={() => setOpen(false)}
        >
          <span className="ps-brand__logo">
            <img src={logo} alt="HUBT" />
          </span>

          <span className="ps-brand__copy">
            <strong>HUBT Assistant</strong>
            <small>
              Trường Đại học Kinh doanh và Công nghệ Hà Nội
            </small>
          </span>
        </Link>

        <button
          className="ps-mobile-menu"
          onClick={() => setOpen((v) => !v)}
          aria-label={open ? "Đóng menu" : "Mở menu"}
          aria-expanded={open}
        >
          {open ? <X /> : <Menu />}
        </button>

        <nav className={`ps-nav ${open ? 'is-open' : ''}`}>
          {visibleNav.map(([to, label]) => (
            <NavLink
              key={to}
              to={to}
              onClick={() => setOpen(false)}
              className={isActive(to) ? 'active' : ''}
            >
              {label}
            </NavLink>
          ))}
          {!isAuthenticated && <NavLink to="/register" className="ps-register-mobile" onClick={() => setOpen(false)}>Đăng ký tài khoản</NavLink>}
        </nav>

        <div className={`ps-header__actions ${!isAuthenticated ? "ps-header__actions--guest" : ""}`}>
          <Link
            to="/admissions"
            className="ps-icon-btn"
            aria-label="Tìm kiếm"
          >
            <Search size={19} />
          </Link>

          {!isAuthenticated ? (
            <>
              <Link to="/login" className="ps-login-btn">
                <UserRound size={17} />
                Đăng nhập
              </Link>
              <Link to="/register" className="ps-register-btn">
                <UserRoundPlus size={17} />
                Đăng ký
              </Link>
            </>
          ) : (
            <div className="h45-account" ref={accountRef}>
              <button type="button" ref={accountButton} className="h45-account-toggle" aria-expanded={accountOpen} aria-controls="h45-account-menu" aria-label="Menu tài khoản" onClick={()=>setAccountOpen(v=>!v)}>
                <AccountAvatar className="ps-profile-avatar"/>
                <span className="ps-profile-copy"><strong>{user?.fullName||'Tài khoản'}</strong>{isParent&&<small style={{display:'block',fontSize:11,color:'#08795d',fontWeight:600}}>Phụ huynh</small>}</span><ChevronDown size={15}/>
              </button>
              {accountOpen&&<div className="h45-account-panel" id="h45-account-menu" aria-label="Tài khoản">
                {isPortalUser&&[
                  ['/candidate', isParent ? 'Tổng quan phụ huynh' : 'Tổng quan', LayoutDashboard],
                  ['/candidate/profile', isParent ? 'Hồ sơ phụ huynh & con' : 'Hồ sơ tuyển sinh', UserRound],
                  ['/candidate/academic', isParent ? 'Điểm học tập của con' : 'Học tập', GraduationCap],
                  ['/candidate/interests','Sở thích',Heart],
                  ['/candidate/disc','Trắc nghiệm DISC',BrainCircuit],
                  ['/candidate/recommendations','Gợi ý ngành HUBT',Compass],
                  ['/candidate/research','Nghiên cứu ML',FlaskConical],
                  ['/candidate/ai-chat','Chat AI',MessageCircle],
                ].map(([to,label,Icon])=><Link to={to} key={to} onClick={()=>setAccountOpen(false)}><Icon size={17}/>{label}</Link>)}
                {isAdmin&&<Link to="/admin" onClick={()=>setAccountOpen(false)}><ShieldCheck size={17}/>Trang quản trị</Link>}
                <button type="button" onClick={()=>{setAccountOpen(false);openEditor()}}><UserRound size={17}/>Đổi ảnh đại diện</button>
                <button type="button" onClick={()=>{setAccountOpen(false);logout()}}><LogOut size={17}/>Đăng xuất</button>
              </div>}
            </div>

          )}
        </div>
      </div>
    </header>
  )
}
