import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import { ArrowRight, UserRound, GraduationCap, BrainCircuit, Compass, CheckCircle2, Clock3, MessageCircle, AlertCircle } from 'lucide-react'
import { useAuth } from '../context/AuthContext'
import { getCandidateProfile } from '../services/candidateProfileApi'
import { getAcademicProfile } from '../services/candidateAcademicApi'
import { getLatestDiscResult } from '../services/candidateDiscApi'
import { getLatestRecommendations } from '../services/candidateRecommendationApi'
export default function CandidateOverviewPage(){
 const {user,isParent}=useAuth()
 const [data,setData]=useState(null),[error,setError]=useState('')
 const fields=['mathScore','literatureScore','foreignLanguageScore','physicsScore','chemistryScore']
 useEffect(()=>{let live=true;Promise.all([getCandidateProfile(),getAcademicProfile().catch(()=>null),getLatestDiscResult(),getLatestRecommendations()]).then(([profile,academic,disc,rec])=>{if(live)setData({profile,academic,disc,rec})}).catch(e=>{if(live)setError(e?.response?.data?.message||'Chưa tải được hồ sơ. Vui lòng thử lại.')});return()=>{live=false}},[])
 const count=data?fields.filter(k=>data.academic?.[k]!=null&&data.academic[k]!=='').length:0
 const ready=!!data?.disc?.found, recReady=!!data?.rec?.ready&&!data?.rec?.stale
 const steps=[
  [isParent?'Hồ sơ phụ huynh & con':'Bộ hồ sơ chuẩn HUBT','Phương thức xét tuyển, ưu tiên & ngân sách','/candidate/profile',UserRound,Number(data?.profile?.profileCompletionPercent)>=80],
  [isParent?'Điểm học tập của con':'Học tập THPT','5 môn THPT & tự tính tổ hợp HUBT','/candidate/academic',GraduationCap,count===5],
  ['Trắc nghiệm DISC','Khám phá xu hướng hành vi nghề nghiệp','/candidate/disc',BrainCircuit,ready],
  ['Gợi ý ngành HUBT-5P','Xếp hạng 26 ngành theo điểm, DISC & học phí','/candidate/recommendations',Compass,recReady]
 ]
 const next=steps.find(x=>!x[4])
 return <main className="cw-page"><header className="cw-page-title"><h1>{isParent?'Tổng quan Phụ huynh':'Tổng quan Thí sinh'}</h1><p>Xin chào {user?.fullName||'bạn'}. {isParent?'Hoàn thiện thông tin học tập, ngân sách và DISC để đồng hành chọn ngành HUBT phù hợp cho con.':'Hoàn thiện hồ sơ chuẩn từng bước để mở khóa gợi ý 26 ngành HUBT-5P và AI Chat đồng bộ.'}</p></header>
 {error?<div className="cw-error"><AlertCircle size={18}/>{error}</div>:!data?<div className="cw-card">Đang tải thông tin hồ sơ...</div>:<>
 <section className="cw-card cw-overview"><div><h2>Tiến độ hướng nghiệp</h2><p>{steps.filter(x=>x[4]).length}/4 bước đã hoàn thành</p></div><div className="cw-progress"><i style={{width:steps.filter(x=>x[4]).length/4*100+'%'}}/></div>
 <div className="cw-steps-grid">{steps.map(([title,detail,to,Icon,done])=><Link key={to} to={to} className="cw-step-card"><Icon size={23}/><strong>{title}</strong><p>{detail}</p><span className={done?'cw-done':'cw-pending'}>{done?<CheckCircle2 size={15}/>:<Clock3 size={15}/>} {done?'Hoàn thành':'Cần bổ sung'}</span><ArrowRight size={17}/></Link>)}</div>
 {next&&<Link to={next[2]} className="cw-primary">Tiếp tục: {next[0]} <ArrowRight size={16}/></Link>}
 </section>
 <div className="cw-overview-grid"><div className="cw-card"><h2>Khung gợi ý cá nhân hóa HUBT-5P</h2><p>{data.rec?.modelStatus==='MODEL_LOADED'?'Mô hình Machine Learning kết hợp ràng buộc tổ hợp & học phí HUBT-5P đang hoạt động.':'Kết hợp 5 trụ cột: Học lực chuyên ngành, Điểm tổ hợp vs chuẩn K31, DISC, Sở thích & Ngân sách học phí HUBT.'}</p><Link to="/candidate/recommendations" className="cw-text-link">Xem gợi ý ngành <ArrowRight size={16}/></Link></div><div className="cw-card"><h2>Trợ lý AI đồng bộ hồ sơ</h2><p>AI đã kết nối sẵn điểm THPT, DISC và Top 5 ngành HUBT-5P ẩn danh — hỏi ngắn gọn mà nhận tư vấn sát thực tế.</p><Link className="cw-text-link" to="/candidate/ai-chat"><MessageCircle size={17}/> Bắt đầu trò chuyện</Link></div></div>
 </>}
 </main>
}
