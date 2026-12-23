import { useCallback, useEffect, useLayoutEffect, useRef, useState } from 'react'
import { Outlet, useLocation } from 'react-router-dom'
import Sidebar from './Sidebar'
import Topbar from './Topbar'
import { getUnreadCount } from '../../services/adminDashboardApi'

export default function AdminLayout() {
  const [collapsed, setCollapsed] = useState(false)
  const [mobileOpen, setMobileOpen] = useState(false)
  const [unreadCount, setUnreadCount] = useState(0)
  const location = useLocation()
  const contentRef = useRef(null)
  useLayoutEffect(() => {
    if (contentRef.current) contentRef.current.scrollTop = 0
  }, [location.pathname])

  const refreshUnread = useCallback(async () => {
    try { setUnreadCount(await getUnreadCount()) } catch { setUnreadCount(0) }
  }, [])

  useEffect(() => {
    refreshUnread()
    const id = setInterval(refreshUnread, 60000)
    return () => clearInterval(id)
  }, [refreshUnread])

  return (
    <div className={`app-shell ${collapsed ? 'sidebar-collapsed' : ''}`}>
      <Sidebar collapsed={collapsed} mobileOpen={mobileOpen} onNavigate={() => setMobileOpen(false)} unreadCount={unreadCount} />
      <div className="app-main">
        <Topbar onToggleSidebar={() => setCollapsed((v) => !v)} onOpenMobile={() => setMobileOpen(true)} unreadCount={unreadCount} />
        <main className="page-content" ref={contentRef} tabIndex={0} aria-label="Nội dung quản trị"><Outlet context={{ refreshUnread }} /></main>
      </div>
      {mobileOpen ? <button className="mobile-overlay" aria-label="Đóng menu" onClick={() => setMobileOpen(false)} /> : null}
    </div>
  )
}
