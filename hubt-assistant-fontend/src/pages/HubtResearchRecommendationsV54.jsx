import {useEffect,useRef,useState} from 'react'
import {Link} from 'react-router-dom'
import {RefreshCw,ArrowRight,Info,GraduationCap} from 'lucide-react'
import {getLatestRecommendations,generateRecommendations} from '../services/candidateRecommendationApi'
import {recommendedItems,OFFICIAL_MAJOR_COUNT,points2026} from '../services/admission2026'
import {AdmissionFactsV54,AdmissionSourcesV54} from '../components/AdmissionFactsV54'

export default function HubtResearchRecommendationsV54(){
 const [data,setData]=useState(null),[busy,setBusy]=useState(true),[error,setError]=useState(''),[all,setAll]=useState(false)
 const req=useRef(0),lock=useRef(false)
 async function load(generate=false){
  if(lock.current)return
  lock.current=true;const id=++req.current;setBusy(true);setError('')
  if(generate)setData(null)
  try{const next=await (generate?generateRecommendations():getLatestRecommendations());if(id===req.current)setData(next)}
  catch(e){if(id===req.current){setData(null);setError(e?.response?.data?.message||'Không lấy được gợi ý từ backend. Vui lòng thử lại.')}}
  finally{if(id===req.current){lock.current=false;setBusy(false)}}
 }
 useEffect(()=>{load();return()=>{req.current++;lock.current=false}},[])
 const ready=data?.academicReady===true&&data?.disc?.found===true
 const items=recommendedItems(data)
 const verified=items.filter(item=>item.official?.firstSemesterFee!=null)
 const complete=verified.length===items.length&&verified.length>0
 const stale=data?.stale===true
 const ml=data?.algorithmType==='MACHINE_LEARNING'
 return <section className="ml42-panel">
  <div className="ml42-section-head"><div><h2>Gợi ý ngành HUBT theo hồ sơ</h2><p>Đây là kết quả từ cùng API với trang Gợi ý ngành, không phải mô hình DEMO. Sử dụng dữ liệu đã lưu.</p></div><GraduationCap size={25}/></div>
  <div className="ml42-form-buttons"><button type="button" className="ml42-btn primary" disabled={busy||!ready} onClick={()=>load(true)}><RefreshCw size={17}/>{busy?'Đang tải…':'Tính gợi ý mới nhất'}</button><button type="button" className="ml42-btn" disabled={busy} onClick={()=>load(false)}>Tải kết quả đã lưu</button><Link className="ml42-btn" to="/candidate/recommendations">Gợi ý ngành đầy đủ <ArrowRight size={15}/></Link></div>
  {error&&<div className="ml42-warning" role="alert">{error}</div>}
  {!busy&&data&&!ready&&<div className="ml42-notice"><Info size={19}/><div>Hoàn thành <Link to="/candidate/academic">điểm học tập</Link> và <Link to="/candidate/disc">DISC</Link> trước khi tính gợi ý.</div></div>}
  {!busy&&data&&stale&&<div className="ml42-notice"><Info size={19}/><div>Hồ sơ hoặc phương pháp đã thay đổi. Bấm Tính gợi ý mới nhất để cập nhật; không hiển thị kết quả cũ như kết quả hiện tại.</div></div>}
  {!busy&&data&&!stale&&ready&&items.length===0&&<p className="ml42-muted">Chưa có kết quả. Bấm Tính gợi ý mới nhất để xếp hạng.</p>}
  {!busy&&data&&!stale&&ready&&items.length>0&&!complete&&<div className="ml42-warning">Kết quả có ngành chưa đối chiếu được danh mục HUBT K31. Hãy tính lại hoặc kiểm tra backend V4.9; không thay bằng mã DEMO.</div>}
  {!busy&&ready&&!stale&&complete&&<>
   <div className="rp51-result-source"><Info size={16}/> {verified.length}/{OFFICIAL_MAJOR_COUNT} ngành có kết quả · {ml?'ML '+data.modelName:(verified.some(i=>i.interestScore!=null)?'50% học lực + 30% DISC + 20% sở thích':'60% học lực + 40% DISC')} {data.generatedAt?' · '+new Date(data.generatedAt).toLocaleString('vi-VN'):''}</div>
   <div className="ad54-research-list">{verified.slice(0,all?undefined:3).map((item,i)=><article key={item.majorId} className="ad54-research-row"><span className="ad54-rank">{item.rankPosition??i+1}</span><div><h3>{item.official.name}</h3><p>Mã ngành: {item.majorCode}</p><AdmissionFactsV54 official={item.official} compact/><p>{item.explanation}</p><Link className="ad54-link" to={'/majors/'+item.majorId}>Chi tiết ngành <ArrowRight size={14}/></Link></div><div className="ad54-fit">{points2026(item.totalScore)}<small>điểm phù hợp /100</small></div></article>)}</div>
   {verified.length>3&&<button className="ml42-btn" type="button" onClick={()=>setAll(v=>!v)}>{all?'Thu gọn':'Xem toàn bộ '+verified.length+' ngành'}</button>}
   <p className="ml42-muted">Điểm phù hợp 0–100 khác điểm trúng tuyển 0–30; không chứng minh cơ hội đỗ. {ml?'Phương pháp theo backend đang hoạt động.':'Trọng số định hướng, chưa kiểm định bằng nhãn thực HUBT.'}</p><AdmissionSourcesV54/>
  </>}
 </section>
}
