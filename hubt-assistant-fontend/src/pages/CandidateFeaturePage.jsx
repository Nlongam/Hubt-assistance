import { ArrowLeft, Bot, BrainCircuit, ClipboardList, UserRound } from 'lucide-react'
import { Link } from 'react-router-dom'
import { useAuth } from '../context/AuthContext'

const featureMap = {
  disc: { icon: BrainCircuit, title: 'Trắc nghiệm DISC', text: 'Khu vực làm bài DISC dành cho thí sinh đã đăng nhập.' },
  recommendations: { icon: ClipboardList, title: 'Gợi ý ngành', text: 'Kết quả matching sẽ được cá nhân hóa từ hồ sơ, học lực, sở thích và DISC.' },
  'ai-chat': { icon: Bot, title: 'AI Assistant', text: 'Trợ lý AI sử dụng dữ liệu tuyển sinh và ngữ cảnh cá nhân để hỗ trợ tư vấn.' },
  profile: { icon: UserRound, title: 'Hồ sơ thí sinh', text: 'Hoàn thiện hồ sơ để Recommendation Engine có đủ dữ liệu tính mức phù hợp.' },
}

export default function CandidateFeaturePage({ type }) {
  const { user } = useAuth()
  const config = featureMap[type] || featureMap.profile
  const Icon = config.icon
  return <div className="candidate-feature-page">
    <div className="candidate-feature-card">
      <div className="candidate-feature-icon"><Icon size={30} /></div>
      <span>HUBT ASSISTANT</span>
      <h1>{config.title}</h1>
      <p>{config.text}</p>
      <div className="candidate-feature-user">Đang đăng nhập: <strong>{user?.fullName || user?.email}</strong></div>
      <Link to="/"><ArrowLeft size={17} /> Về trang chủ</Link>
    </div>
  </div>
}
