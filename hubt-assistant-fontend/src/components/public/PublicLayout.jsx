import {
  Outlet,
  useLocation,
} from 'react-router-dom'
import PublicHeader from './PublicHeader'
import PublicFooter from './PublicFooter'
import FloatingHubtBot from './FloatingHubtBot'
import PublicAnnouncementModal from './PublicAnnouncementModal'

export default function PublicLayout() {
  const location =
    useLocation()

  const pathname =
    location.pathname
      .replace(/\/+$/, '') ||
    '/'

  const isChat =
    pathname.startsWith(
      '/candidate/ai-chat'
    )

  const isWorkspace = pathname === '/candidate' || pathname.startsWith('/candidate/')

  const isHome =
    pathname === '/' ||
    pathname === '/home'

  return (
    <div className={`ps-site ${
      (isChat ? 'ps-site--chat ' : '') + (isWorkspace ? 'ps-site--workspace' : '') + (isHome ? ' ps-site--home' : '')
    }`}>
      <PublicHeader />

      {isHome && (
        <PublicAnnouncementModal />
      )}

      <Outlet />

      {!isWorkspace && (
        <PublicFooter />
      )}

      {!isWorkspace && <FloatingHubtBot />}
    </div>
  )
}
