import AcademicProfileForm from '../components/public/AcademicProfileForm'
import { Link } from 'react-router-dom'
import { ArrowRight } from 'lucide-react'
export default function CandidateAcademicPage(){
 return <main className="cw-page"><header className="cw-page-title"><h1>Hồ sơ học tập</h1><p>Cập nhật năm môn THPT để làm dữ liệu đầu vào cho gợi ý ngành học.</p></header><AcademicProfileForm/><div className="cw-note"><div><strong>Bước tiếp theo</strong><p>Hoàn thành trắc nghiệm DISC để kết hợp năng lực học tập và xu hướng hành vi.</p></div><Link className="cw-primary" to="/candidate/disc">Làm bài DISC <ArrowRight size={16}/></Link></div></main>
}
