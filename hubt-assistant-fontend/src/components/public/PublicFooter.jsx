import { Link } from 'react-router-dom'
import { Mail, MapPin, Phone } from 'lucide-react'
import logo from '../../assets/hubt-logo.png'

export default function PublicFooter() {
  return <footer className="ps-footer">
    <div className="ps-footer__cta">
      <div><span className="ps-cap">🎓</span><div><strong>Cùng HUBT kiến tạo tương lai của bạn</strong><small>Môi trường học tập hiện đại · Ngành học đa dạng · Cơ hội việc làm rộng mở</small></div></div>
      <Link to="/majors">Khám phá ngay</Link>
    </div>
    <div className="ps-footer__main">
      <div className="ps-footer__brand"><img src={logo} alt="HUBT" /><div><strong>TRƯỜNG ĐẠI HỌC KINH DOANH<br/>VÀ CÔNG NGHỆ HÀ NỘI</strong><small>Tri thức · Nhân văn · Hội nhập · Phát triển</small></div></div>
      <div><strong>Liên kết nhanh</strong><Link to="/">Trang chủ</Link><Link to="/admissions">Tuyển sinh</Link><Link to="/majors">Ngành học</Link></div>
      <div><strong>Hỗ trợ</strong><Link to="/candidate/disc">Trắc nghiệm DISC</Link><Link to="/candidate/recommendations">Gợi ý ngành</Link><Link to="/candidate/ai-chat">AI Chat</Link></div>
      <div><strong>Liên hệ</strong><span><MapPin size={14}/> 29A ngõ 124 Vĩnh Tuy, Hà Nội</span><span><Phone size={14}/> 024 3633 6507</span><span><Mail size={14}/> tuyensinh@hubt.edu.vn</span></div>
    </div>
    <div className="ps-footer__bottom">© 2026 HUBT Assistant · Dữ liệu tuyển sinh hiển thị từ hệ thống backend.</div>
  </footer>
}
