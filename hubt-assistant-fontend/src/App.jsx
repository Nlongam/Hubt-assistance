import { useEffect } from 'react'
import { Navigate, Route, Routes, useLocation } from 'react-router-dom'
import './admin-modules.css'
import './styles.css'
import './public-site.css'
import ProtectedRoute from './components/auth/ProtectedRoute'
import AdminLayout from './components/layout/AdminLayout'
import PublicLayout from './components/public/PublicLayout'
import HomePage from './pages/HomePage'
import PublicAdmissionsPage from './pages/PublicAdmissionsPage'
import PublicMajorsPage from './pages/PublicMajorsPage'
import PublicMajorDetailPage from './pages/PublicMajorDetailPage'
import CandidateWorkspace from './components/public/CandidateWorkspace'
import CandidateOverviewPage from './pages/CandidateOverviewPage'
import CandidateAcademicPage from './pages/CandidateAcademicPage'
import CandidateInterestsPage from './pages/CandidateInterestsPage'
import CandidateProfilePage from './pages/CandidateProfilePage'
import CandidateDiscPage from './pages/CandidateDiscPage'
import CandidateRecommendationsPage from './pages/CandidateRecommendationsPage'
import CandidateAiChatPage from './pages/CandidateAiChatPage'
import DashboardPage from './pages/DashboardPage'
import ForbiddenPage from './pages/ForbiddenPage'
import ForgotPasswordPage from './pages/ForgotPasswordPage'
import LoginPage from './pages/LoginPage'
import RegisterPage from './pages/RegisterPage'
import NotificationsPage from './pages/NotificationsPage'
import SystemPage from './pages/SystemPage'
import UsersPage from './pages/UsersPage'
import CandidatesPage from './pages/CandidatesPage'
import AdmissionsPage from './pages/AdmissionsPage'
import MajorsPage from './pages/MajorsPage'
import RecommendationsPage from './pages/RecommendationsPage'
import MatchingProfilesPage from './pages/MatchingProfilesPage'
import AiAssistantPage from './pages/AiAssistantPage'
import ReportsPage from './pages/ReportsPage'
import ResearchPage from './pages/ResearchPage'
import DiscAdminPage from './pages/DiscAdminPage'
import './HubtTheme.v46.css'
import './WorkspaceLayout.v53.css'

function RouteTitle(){
 const {pathname}=useLocation()
 useEffect(()=>{
  const titles=[
   ['/admin','Quản trị hệ thống · HUBT Assistant'],
   ['/candidate/profile','Hồ sơ chuẩn tuyển sinh · HUBT Assistant'],
   ['/candidate/academic','Hồ sơ học tập THPT · HUBT Assistant'],
   ['/candidate/interests','Sở thích & định hướng · HUBT Assistant'],
   ['/candidate/disc','Trắc nghiệm DISC · HUBT Assistant'],
   ['/candidate/recommendations','Gợi ý ngành HUBT-5P · HUBT Assistant'],
   ['/candidate/research','Nghiên cứu ML & HUBT-5P · HUBT Assistant'],
   ['/candidate/ai-chat','Trợ lý tuyển sinh AI · HUBT Assistant'],
   ['/candidate','Cổng hướng nghiệp · HUBT Assistant'],
   ['/admissions','Tra cứu tuyển sinh K31 2026 · HUBT Assistant'],
   ['/majors/','Chi tiết ngành đào tạo · HUBT Assistant'],
   ['/majors','Danh mục 26 ngành học HUBT · HUBT Assistant'],
   ['/login','Đăng nhập · HUBT Assistant'],
   ['/register','Đăng ký tài khoản · HUBT Assistant'],
   ['/forgot-password','Khôi phục mật khẩu · HUBT Assistant'],
  ]
  const hit=titles.find(([prefix])=>pathname.startsWith(prefix))
  document.title=hit?hit[1]:'HUBT Assistant — Tư vấn tuyển sinh & Định hướng ngành học'
 },[pathname])
 return null
}

export default function App(){
 return <><RouteTitle/><Routes>
  <Route element={<PublicLayout/>}>
   <Route index element={<HomePage/>}/>
   <Route path="/admissions" element={<PublicAdmissionsPage/>}/>
   <Route path="/majors" element={<PublicMajorsPage/>}/>
   <Route path="/majors/:majorId" element={<PublicMajorDetailPage/>}/>
   <Route path="/candidate" element={<ProtectedRoute requireAdmin={false} requireCandidate><CandidateWorkspace/></ProtectedRoute>}>
    <Route index element={<CandidateOverviewPage/>}/>
    <Route path="profile" element={<CandidateProfilePage/>}/>
    <Route path="academic" element={<CandidateAcademicPage/>}/>
    <Route path="interests" element={<CandidateInterestsPage/>}/>
    <Route path="disc" element={<CandidateDiscPage/>}/>
    <Route path="recommendations" element={<CandidateRecommendationsPage/>}/>
    <Route path="research" element={<ResearchPage/>}/>
    <Route path="ai-chat" element={<CandidateAiChatPage/>}/>
   </Route>
  </Route>

  <Route path="/login" element={<LoginPage/>}/>
  <Route path="/register" element={<RegisterPage/>}/>
  <Route path="/forgot-password" element={<ForgotPasswordPage/>}/>
  <Route path="/403" element={<ForbiddenPage/>}/>

  <Route element={<ProtectedRoute><AdminLayout/></ProtectedRoute>}>
   <Route path="/admin" element={<DashboardPage/>}/>
   <Route path="/admin/users" element={<UsersPage/>}/>
   <Route path="/admin/candidates" element={<CandidatesPage/>}/>
   <Route path="/admin/admissions" element={<AdmissionsPage/>}/>
   <Route path="/admin/majors" element={<MajorsPage/>}/>
   <Route path="/admin/disc" element={<DiscAdminPage/>}/>
   <Route path="/admin/research" element={<ResearchPage admin/>}/>
   <Route path="/admin/recommendations" element={<RecommendationsPage/>}/>
   <Route path="/admin/matching-profiles" element={<MatchingProfilesPage/>}/>
   <Route path="/admin/ai-assistant" element={<AiAssistantPage/>}/>
   <Route path="/admin/notifications" element={<NotificationsPage/>}/>
   <Route path="/admin/reports" element={<ReportsPage/>}/>
   <Route path="/admin/system" element={<SystemPage/>}/>
  </Route>
  <Route path="*" element={<Navigate to="/" replace/>}/>
 </Routes></>
}
