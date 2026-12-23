import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import { ArrowRight, UserRound, GraduationCap, BrainCircuit, Compass, CheckCircle2, Clock3, MessageCircle, AlertCircle } from 'lucide-react'
import { useAuth } from '../context/AuthContext'
import { getCandidateProfile } from '../services/candidateProfileApi'
import { getAcademicProfile } from '../services/candidateAcademicApi'
import { getLatestDiscResult } from '../services/candidateDiscApi'
import { getLatestRecommendations } from '../services/candidateRecommendationApi'
export default function CandidateOverviewPage(){
 const {user}=useAuth()
 const [data,setData]=useState(null),[error,setError]=useState('')
 const fields=['mathScore','literatureScore','foreignLanguageScore','physicsScore','chemistryScore']
 useEffect(()=>{let live=true;Promise.all([getCandidateProfile(),getAcademicProfile(),getLatestDiscResult(),getLatestRecommendations()]).then(([profile,academic,disc,rec])=>{if(live)setData({profile,academic,disc,rec})}).catch(e=>{if(live)setError(e?.response?.data?.message||'Chưa tải được hồ sơ. Vui lòng thử lại.')});return()=>{live=false}},[])
 const count=data?fields.filter(k=>data.academic?.[k]!=null&&data.academic[k]!=='').length:0
 const ready=!!data?.disc?.found, recReady=!!data?.rec?.ready&&!data?.rec?.stale
 const steps=[
  ['Hồ sơ cá nhân','Thông tin và mục tiêu nghề nghiệp','/candidate/profile',UserRound,Number(data?.profile?.profileCompletionPercent)>=100],
  ['Học tập','Hoàn thiện 5 điểm THPT','/candidate/academic',GraduationCap,count===5],
  ['Trắc nghiệm DISC','Khám phá xu hướng hành vi','/candidate/disc',BrainCircuit,ready],
  ['Gợi ý ngành','Xếp hạng ngành từ điểm học tập và DISC','/candidate/recommendations',Compass,recReady]
 ]
 const next=steps.find(x=>!x[4])
 return <main className="cw-page"><header className="cw-page-title"><h1>Tổng quan thí sinh</h1><p>Xin chào {user?.fullName||'bạn'}. Hoàn thiện hồ sơ từng bước để nhận tư vấn phù hợp.</p></header>
 {error?<div className="cw-error"><AlertCircle size={18}/>{error}</div>:!data?<div className="cw-card">Đang tải thông tin hồ sơ...</div>:<>
 <section className="cw-card cw-overview"><div><h2>Tiến độ hướng nghiệp</h2><p>{steps.filter(x=>x[4]).length}/4 bước đã hoàn thành</p></div><div className="cw-progress"><i style={{width:steps.filter(x=>x[4]).length/4*100+'%'}}/></div>
 <div className="cw-steps-grid">{steps.map(([title,detail,to,Icon,done])=><Link key={to} to={to} className="cw-step-card"><Icon size={23}/><strong>{title}</strong><p>{detail}</p><span className={done?'cw-done':'cw-pending'}>{done?<CheckCircle2 size={15}/>:<Clock3 size={15}/>} {done?'Hoàn thành':'Cần bổ sung'}</span><ArrowRight size={17}/></Link>)}</div>
 {next&&<Link to={next[2]} className="cw-primary">Tiếp tục: {next[0]} <ArrowRight size={16}/></Link>}
 </section>
 <div className="cw-overview-grid"><div className="cw-card"><h2>Phương pháp gợi ý ngành</h2><p>{data.rec?.modelStatus==='MODEL_LOADED'?'Mô hình Machine Learning đã được nạp.':'Hiện sử dụng điểm trọng số học lực + DISC. Mô hình thực nghiệm chỉ được nạp khi có dữ liệu gắn nhãn thực.'}</p><Link to="/candidate/recommendations" className="cw-text-link">Xem gợi ý <ArrowRight size={16}/></Link></div><div className="cw-card"><h2>Trợ lý tư vấn</h2><p>Đặt câu hỏi về ngành đào tạo, kết quả DISC, điểm chuẩn, học phí và gợi ý đã lưu.</p><Link className="cw-text-link" to="/candidate/ai-chat"><MessageCircle size={17}/> Bắt đầu trò chuyện</Link></div></div>
 </>}
 </main>
}
