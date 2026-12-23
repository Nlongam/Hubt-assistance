import { useEffect, useRef, useState } from 'react'
import { Link } from 'react-router-dom'
import { ArrowRight, BrainCircuit, CheckCircle2, GraduationCap, RefreshCw, Compass, Info, AlertCircle, MessageCircle, Target, WalletCards, BarChart3, Heart, ExternalLink } from 'lucide-react'
import { generateRecommendations, getLatestRecommendations } from '../services/candidateRecommendationApi'
import './CandidateRecommendationsPage.v16.css'
import './HubtCatalogV49.css'
import {AdmissionFactsV54,AdmissionSourcesV54} from '../components/AdmissionFactsV54'

const number = new Intl.NumberFormat('vi-VN', { maximumFractionDigits: 1 })
const money = new Intl.NumberFormat('vi-VN')
const scoreValue = value => value == null || !Number.isFinite(Number(value)) ? null : Math.max(0,Math.min(100,Number(value)))
const scoreText = value => scoreValue(value)===null?'Chưa có':number.format(scoreValue(value))
const errorText = (e,fallback) => e?.response?.data?.message || fallback

function FitScore({score,large=false}){
  const value=scoreValue(score)
  return <div className={'hr41-fit'+(large?' large':'')} aria-label={value===null?'Chưa có điểm':'Điểm phù hợp '+scoreText(value)+' trên 100'} style={{'--fit-value':(value??0)+'%'}}>
    <div><strong>{value===null?'—':scoreText(value)}</strong><small>/ 100</small></div>
  </div>
}

function ScoreBar({label,value,tone='green'}){
  const score=scoreValue(value)
  return <div className="hr41-bar-row"><span>{label}</span><div className="hr41-bar-track" aria-hidden="true"><i className={tone} style={{width:(score??0)+'%'}}/></div><b>{score===null?'—':scoreText(score)}</b></div>
}

function ReadyCard({title,detail,ready,Icon,to,label}){
  return <div className="hr41-ready-card">
    <div className="hr41-ready-icon"><Icon size={23}/></div>
    <div className="hr41-ready-detail"><h3>{title}</h3><p>{detail}</p><span className={'hr41-state '+(ready?'done':'pending')}>{ready?<CheckCircle2 size={15}/>:<span className="hr41-state-dot"/>}{ready?'Đã hoàn thành':'Cần bổ sung'}</span></div>
    <Link className="hr41-ready-link" to={to}>{ready?'Xem lại':label}<ArrowRight size={15}/></Link>
  </div>
}

function MethodNote({data}){
 const isML=data.algorithmType==='MACHINE_LEARNING'
 const old=data.modelName==='DISC_SIMILARITY'
 const usedInterest=(data.recommendations||[]).some(i=>i.interestScore!=null)
 return <section className="hr41-method"><div className="hr41-method-icon"><Info size={20}/></div><div className="hr41-method-copy"><strong>{isML?'Machine Learning · '+data.modelName:old?'Kết quả cũ chỉ dùng DISC':'Phương pháp xếp hạng tham khảo'}</strong>
 <p>{isML?'Điểm dự báo từ mô hình đã nạp; không dùng sở thích trong mô hình này.':old?'Tính lại để dùng phương pháp mới.':usedInterest?'50% học lực + 30% DISC + 20% sở thích. Trọng số định hướng chưa được kiểm định bằng nhãn thực tế HUBT.':'60% học lực + 40% DISC khi chưa có sở thích tham gia. Đây là cách tính trọng số tham khảo, không phải Machine Learning.'}</p>
 {(data.modelCoverageFallback||(!isML&&data.modelStatus==='MODEL_LOADED'))&&<p>Mô hình hiện chưa bao phủ toàn bộ ngành hoặc kết quả thuộc lần tính trước; tính trọng số tham khảo để không trộn hai phương pháp.</p>}
 {data.excludedMajorCount>0&&<p>{data.excludedMajorCount} ngành ngoài danh mục đã xác minh hoặc thiếu cấu hình không được xếp hạng.</p>}</div></section>
}
function MajorFacts({item}){
 const o=item.official
 if(!o)return <p className="hr41-explanation">Thông tin tuyển sinh chưa đối chiếu nguồn HUBT.</p>
 return <><div className="hr41-facts hc49-rec-facts"><span><GraduationCap size={16}/> {o.semesters/2} năm</span><span><Target size={16}/> {o.combinations.join(' · ')}</span><a href={o.cutoffSource} target="_blank" rel="noreferrer">Thông báo điểm 2026 <ExternalLink size={13}/></a></div><AdmissionFactsV54 official={o} compact/></>
}
function MajorRow({item,index}){
  return <article className="hr41-major">
    <span className="hr41-rank">{item.rankPosition??index+1}</span>
    <div className="hr41-major-info"><span className="hr41-code">{item.majorCode||'Ngành đào tạo'}</span><h3>{item.official?.name||item.majorName||'Ngành đào tạo'}</h3>{item.facultyName&&<p>{item.facultyName}</p>}
      <MajorFacts item={item}/><p className="hr41-explanation">{item.explanation||'Điểm phù hợp tham khảo từ lần tính đã lưu.'}</p>
    </div>
    <div className="hr41-major-scores"><div className="hr41-inline-score"><strong>{scoreText(item.totalScore)}</strong><small>/100</small></div><ScoreBar label="Học lực" value={item.academicScore}/><ScoreBar label="DISC" value={item.discScore} tone="blue"/>{item.interestScore!=null&&<ScoreBar label="Sở thích" value={item.interestScore}/>}</div>
    <Link className="hr41-open-major" to={'/majors/'+item.majorId}>Chi tiết <ArrowRight size={15}/></Link>
  </article>
}

export default function CandidateRecommendationsPage(){
  const [data,setData]=useState(null)
  const [all,setAll]=useState(false)
  const [loading,setLoading]=useState(true)
  const [generating,setGenerating]=useState(false)
  const [error,setError]=useState('')
  const request=useRef(0),busy=useRef(false)
  async function load(){
    const id=++request.current
    setLoading(true);setError('')
    try{const response=await getLatestRecommendations();if(id===request.current)setData(response)}
    catch(e){if(id===request.current)setError(errorText(e,'Không tải được hồ sơ gợi ý ngành. Vui lòng thử lại.'))}
    finally{if(id===request.current)setLoading(false)}
  }
  useEffect(()=>{load();return()=>{request.current++}},[])
  const academicReady=data?.academicReady===true
  const discReady=data?.disc?.found===true
  const ready=academicReady&&discReady
  const items=Array.isArray(data?.recommendations)?data.recommendations:Array.isArray(data?.items)?data.items:[]
  const top=items[0],rest=items.slice(1,all?undefined:6)
  const validScores=items.map(i=>scoreValue(i.totalScore)).filter(v=>v!==null)
  const average=validScores.length?validScores.reduce((a,b)=>a+b,0)/validScores.length:null
  async function generate(){
    if(!ready||busy.current||loading)return
    busy.current=true;setGenerating(true);setError('')
    const id=++request.current
    try{const next=await generateRecommendations();if(id===request.current)setData(next)}
    catch(e){if(id===request.current)setError(errorText(e,'Không thể tạo kết quả. Vui lòng thử lại.'))}
    finally{busy.current=false;if(id===request.current)setGenerating(false)}
  }
  return <main className="hr41-page">
    <header className="hr41-header">
      <div><h1>Gợi ý ngành học</h1><p>Xếp hạng ngành HUBT từ học lực, DISC và sở thích cá nhân; đối chiếu thông tin tuyển sinh 2026.</p></div>
      <button type="button" className="hr41-primary" disabled={!ready||loading||generating} onClick={generate}><RefreshCw size={17} className={generating?'hr41-spin':''}/>{generating?'Đang tính gợi ý…':items.length?'Tính lại gợi ý':'Tính gợi ý'}</button>
    </header>
    <Link to="/candidate/research" className="hr41-secondary" style={{alignSelf:"flex-start",marginBottom:12}}><BarChart3 size={16}/> Xem nghiên cứu Machine Learning và chạy thử hồi quy tuyến tính <ArrowRight size={16}/></Link>
    {error&&<div role="alert" className="hr41-alert"><AlertCircle size={20}/><div>{error}</div><button type="button" onClick={load} disabled={loading||generating} className="hr41-secondary">Tải lại</button></div>}
    {loading?<section className="hr41-panel hr41-loading"><RefreshCw size={22} className="hr41-spin"/> Đang tải hồ sơ và kết quả gợi ý…</section>:data?<>

      <section className="hr41-panel hr41-readiness">
        <div className="hr41-section-header"><div><h2>Hồ sơ đầu vào</h2><p>Hoàn thiện điểm học tập và DISC; thêm sở thích để kết quả sát định hướng của bạn hơn.</p></div><span className={'hr41-count '+(ready?'complete':'')}>{Number(academicReady)+Number(discReady)} / 2 hoàn thành</span></div>
        <div className="hr41-progress" role="progressbar" aria-label="Tiến độ hồ sơ đầu vào" aria-valuemin={0} aria-valuemax={2} aria-valuenow={Number(academicReady)+Number(discReady)}><i style={{width:(Number(academicReady)+Number(discReady))*50+'%'}}/></div>
        <div className="hr41-input-grid">
          <ReadyCard title="Kết quả học tập THPT" detail="Toán, Ngữ văn, Tiếng Anh, Vật lý và Hóa học" ready={academicReady} Icon={GraduationCap} to="/candidate/academic" label="Nhập điểm"/>
          <ReadyCard title="Trắc nghiệm DISC" detail={discReady?'Hồ sơ hành vi '+(data.disc?.profileCode||data.disc?.primaryType||'đã lưu'):'Hoàn thành bài đánh giá để lưu hồ sơ D, I, S, C'} ready={discReady} Icon={BrainCircuit} to="/candidate/disc" label="Làm DISC"/>
          <ReadyCard title="Sở thích (không bắt buộc)" detail={data.interestLabels?.length?data.interestLabels.join(', '):'Chưa có lĩnh vực quan tâm'} ready={data.interestCount>0} Icon={Heart} to="/candidate/interests" label="Thêm sở thích"/>
        </div>
      </section>

      {data.stale&&<div className="hr41-stale"><Info size={19}/><div><strong>Cần tính lại theo hồ sơ hoặc phiên bản mới.</strong><p>Danh sách dưới đây thuộc lần tính trước. Hãy tính lại để nhận kết quả mới.</p></div>{ready&&<button disabled={generating} className="hr41-secondary" onClick={generate}>Tính lại</button>}</div>}

      {!items.length?<section className="hr41-panel hr41-empty">
        <div className="hr41-empty-icon"><Compass size={30}/></div><div className="hr41-empty-info"><h2>{ready?'Sẵn sàng nhận gợi ý ngành':'Bạn chưa có kết quả gợi ý ngành'}</h2><p>{ready?'Hệ thống đã có đủ dữ liệu đầu vào. Bấm Tính gợi ý để xếp hạng các ngành đang được cấu hình.':'Hoàn thiện các mục còn thiếu ở trên. Kết quả phù hợp sẽ xuất hiện tại đây sau khi hệ thống tính điểm.'}</p>
        {ready?<button className="hr41-primary" disabled={generating} onClick={generate}>{generating?'Đang tính…':'Tạo gợi ý ngay'} <ArrowRight size={17}/></button>:<Link className="hr41-secondary" to={academicReady?'/candidate/disc':'/candidate/academic'}>{academicReady?'Tiếp tục bài DISC':'Bổ sung điểm THPT'} <ArrowRight size={16}/></Link>}</div>
      </section>:<>
        <div className="hr41-summary">
          <div className="hr41-panel hr41-stat"><BarChart3 size={20}/><div><span>Số ngành được hiển thị</span><strong>{items.length}</strong></div></div>
          <div className="hr41-panel hr41-stat"><Target size={20}/><div><span>Điểm phù hợp trung bình</span><strong>{average===null?'—':scoreText(average)}<small>/100</small></strong></div></div>
          <div className="hr41-panel hr41-stat"><BrainCircuit size={20}/><div><span>Hồ sơ DISC hiện tại</span><strong>{data.disc?.profileCode||data.disc?.primaryType||'—'}</strong></div></div>
        </div>
        {top&&<section className="hr41-panel hr41-top">
          <div className="hr41-top-main"><span className="hr41-top-label"><Target size={15}/> Ngành xếp hạng cao nhất {data.stale?'(lần tính trước)':''}</span><p className="hr41-code">{top.majorCode}</p><h2>{top.official?.name||top.majorName}</h2>{top.facultyName&&<p className="hr41-faculty">{top.facultyName}</p>}<p>{top.explanation||'Ngành đứng đầu danh sách xếp hạng tham khảo.'}</p><MajorFacts item={top}/>
          <div className="hr41-actions"><Link className="hr41-primary" to={'/majors/'+top.majorId}>Xem ngành <ArrowRight size={16}/></Link><Link className="hr41-secondary" to="/candidate/ai-chat"><MessageCircle size={16}/> Hỏi AI</Link></div></div>
          <div className="hr41-top-score"><FitScore score={top.totalScore} large/><span>Điểm phù hợp tham khảo</span><div className="hr41-score-breakdown"><ScoreBar label="Học lực" value={top.academicScore}/><ScoreBar label="DISC" value={top.discScore} tone="blue"/>{top.interestScore!=null&&<ScoreBar label="Sở thích" value={top.interestScore}/>}</div></div>
        </section>}
        {rest.length>0&&<section className="hr41-other"><div className="hr41-section-header"><div><h2>So sánh các ngành khác</h2><p>Xếp theo điểm phù hợp giảm dần.</p></div><span className="hr41-count">{items.length-1} ngành</span></div><div className="hr41-major-list">{rest.map((item,i)=><MajorRow key={item.id||item.majorId||i} item={item} index={i+1}/>)}</div>{items.length>6&&<button className="hr41-secondary" onClick={()=>setAll(v=>!v)}>{all?"Thu gọn":"Xem toàn bộ "+items.length+" ngành"}</button>}</section>}
      </>}
      <MethodNote data={data}/>
      {items.length>0&&<AdmissionSourcesV54/>}
      {items.length>0&&<div className="hr41-footnote"><Info size={17}/><span>Điểm 0–100 là thông tin hỗ trợ định hướng, không phải điểm chuẩn hoặc xác suất trúng tuyển. Hãy đối chiếu chương trình đào tạo, điều kiện tuyển sinh và sở thích trước khi quyết định.</span></div>}
    </>:!error?<section className="hr41-panel hr41-loading">Chưa nhận được dữ liệu từ máy chủ.</section>:null}
  </main>
}
