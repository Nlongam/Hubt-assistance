import {
  ArrowRight, ArrowUpRight, BrainCircuit, CalendarDays, Check, Circle,
  Compass, Flag, GraduationCap, LoaderCircle, MessageCircle, Search,
  Send, UserRound, BookOpen, AlertCircle, RefreshCw
} from 'lucide-react'
import { useEffect, useMemo, useRef, useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { useAuth } from '../context/AuthContext'
import { getPublicHome, getPublicMajors, normalizeMajor, searchPublicAdmissions } from '../services/publicHomeApi'
import { getCandidateProfile } from '../services/candidateProfileApi'
import { getLatestRecommendations } from '../services/candidateRecommendationApi'
import { createChatSession, sendChatMessage } from '../services/chatApi'
import { getOfficialHubtNews } from '../services/officialNewsApi'
import campus from '../assets/home-v45/campus.webp'
import './HomePage.v45.css'

const steps = [
  { label: 'Hồ sơ', action: 'Hoàn thiện hồ sơ', to: '/candidate/profile', Icon: UserRound },
  { label: 'Học tập', action: 'Cập nhật điểm học tập', to: '/candidate/academic', Icon: GraduationCap },
  { label: 'DISC', action: 'Làm bài DISC', to: '/candidate/disc', Icon: BrainCircuit },
  { label: 'Gợi ý ngành', action: 'Xem gợi ý ngành', to: '/candidate/recommendations', Icon: Compass },
]
const formatNum = new Intl.NumberFormat('vi-VN')
const errorText = (e, fallback) => e?.response?.data?.message || fallback
const majorKey = m => String(m.majorId || m.id || m.code || m.name)
const majorHref = m => m.majorId ? '/majors/' + encodeURIComponent(m.majorId) : '/majors'
const objectList = v => Array.isArray(v) ? v : []
function uniqueMajors(items) {
  const map = new Map()
  for (const row of objectList(items)) {
    if (!row) continue
    const item = { ...row, ...normalizeMajor(row) }
    const key = majorKey(item)
    if (!map.has(key)) map.set(key, item)
  }
  return [...map.values()]
}
function imageKind(m) {
  const name = String(m.originalName || m.name || '').toLowerCase()
  const code = String(m.code || '')
  if (code.startsWith('748') || name.includes('công nghệ thông tin') || name.includes('khoa học dữ liệu')) return 'it'
  if (code.startsWith('738') || name.includes('luật')) return 'law'
  if (code.startsWith('772') || name.includes('dược') || name.includes('điều dưỡng')) return 'pharmacy'
  if (code.startsWith('734') || name.includes('kinh doanh') || name.includes('marketing')) return 'business'
  return 'generic'
}
function MajorCard({ major }) {
  const [imageError, setImageError] = useState(false)
  const url = major.imageUrl || major.thumbnailUrl
  const kind = imageKind(major)
  return (
    <Link to={majorHref(major)} className="h45-major-card">
      <div className={'h45-major-photo h45-photo-'+kind}>
        {url && !imageError ? <img src={url} alt={major.name || 'Ngành đào tạo HUBT'} loading="lazy" onError={()=>setImageError(true)}/> : kind==='generic' ? <GraduationCap size={38} strokeWidth={1.4}/> : null}
      </div>
      <div className="h45-major-body">
        <h3>{major.name}</h3>
        <p>{major.code && major.code!=='—' ? 'Mã ngành: '+major.code : 'Mã ngành đang cập nhật'}</p>
        <span>Xem ngành <ArrowRight size={17}/></span>
      </div>
    </Link>
  )
}

function usePublicHome() {
  const [state, setState] = useState({ loading:true, home:{}, majors:[], error:'' })
  const [reload, setReload] = useState(0)
  useEffect(() => {
    let live=true, busy=false
    async function fetchHome(initial=false) {
      if (busy || !live) return
      busy=true
      if(initial) setState(old=>({...old,loading:true,error:''}))
      try {
        const [hResult,mResult]=await Promise.allSettled([getPublicHome(),getPublicMajors()])
        if(!live) return
        const home=hResult.status==='fulfilled' ? (hResult.value || {}) : null
        const catalog=mResult.status==='fulfilled' ? objectList(mResult.value) : null
        const featured=objectList(home?.featuredMajors)
        let majorRows=featured.length?featured:catalog
        // Catalog fallback supports older backends that expose only admission search.
        if(majorRows===null) {
          try { majorRows=(await searchPublicAdmissions({size:12})).content }
          catch { majorRows=null }
        }
        if(!live) return
        setState(old=>({
          loading:false,
          home:home??old.home,
          majors:majorRows===null?old.majors:uniqueMajors(majorRows).sort((a,b)=>Number(a.displayOrder??999)-Number(b.displayOrder??999)),
          error:home===null&&majorRows===null?'Không tải được dữ liệu tuyển sinh. Vui lòng thử lại.':home===null?'Chưa tải được bộ lọc tuyển sinh; bạn vẫn có thể tra cứu theo tên ngành.':majorRows===null?'Chưa tải được danh sách ngành.':''
        }))
      } finally {busy=false; if(live) setState(old=>({...old,loading:false}))}
    }
    fetchHome(true)
    const refresh=()=>{if(document.visibilityState==='visible')fetchHome()}
    const timer=window.setInterval(refresh,90000)
    window.addEventListener('focus',refresh)
    return ()=>{live=false;window.clearInterval(timer);window.removeEventListener('focus',refresh)}
  },[reload])
  return {...state, refresh:()=>setReload(v=>v+1)}
}

function useJourney(auth) {
  const candidate=auth.isAuthenticated && auth.isPortalUser
  const account=auth.user?.userId || auth.user?.email || ''
  const [state,setState]=useState({account:'',loading:false,done:[],error:''})
  const [retry,setRetry]=useState(0)
  useEffect(()=>{
    if(!candidate) return
    let live=true, busy=false
    async function load(initial=false){
      if(!live||busy)return
      busy=true
      if(initial)setState({account,loading:true,done:[],error:''})
      const [profile, rec] = await Promise.allSettled([getCandidateProfile(),getLatestRecommendations()])
      if(live){
        const p=profile.status==='fulfilled'?profile.value:null
        const r=rec.status==='fulfilled'?rec.value:null
        const done=[
          profile.status==='fulfilled'?(Number(p?.profileCompletionPercent)>=100):null,
          rec.status==='fulfilled'?r?.academicReady===true:null,
          rec.status==='fulfilled'?r?.disc?.found===true:null,
          rec.status==='fulfilled'?r?.ready===true&&r?.stale!==true&&r?.academicReady===true&&r?.disc?.found===true:null,
        ]
        setState({account,loading:false,done,error:done.some(v=>v===null)?'Một phần tiến độ chưa tải được.':''})
      }
      busy=false
    }
    load(true)
    const focus=()=>{if(document.visibilityState==='visible')load()}
    window.addEventListener('focus',focus)
    return()=>{live=false;window.removeEventListener('focus',focus)}
  },[candidate,account,retry])
  const loading=auth.initializing||(candidate&&(state.account!==account||state.loading))
  const done=candidate&&!loading?state.done:steps.map(()=>false)
  const known=candidate&&!loading&&done.length===4&&done.every(x=>x!==null)
  const nextIndex=known?done.findIndex(x=>!x):-1
  const next=nextIndex>=0?steps[nextIndex]:null
  return {candidate,loading,done,known,next,nextIndex,complete:known?done.filter(Boolean).length:0,error:candidate&&!loading?state.error:'',retry:()=>setRetry(v=>v+1)}
}

function JourneyCard({auth,journey}) {
  const isAdminOnly=auth.isAuthenticated&&auth.isAdmin&&!auth.isPortalUser
  const next=journey.next
  const href=auth.initializing?'/candidate':isAdminOnly?'/admin':!auth.isAuthenticated?'/register':next?.to||'/candidate'
  return (
    <section className="h45-tool h45-journey" aria-label="Hành trình hướng nghiệp">
      <div className="h45-tool-heading">
        <div className="h45-heading-icon"><Flag size={22}/></div><h2>Hành trình của bạn</h2>
        {journey.known&&<span className="h45-journey-count"><strong>{journey.complete}/4</strong> bước hoàn thành</span>}
      </div>
      {journey.loading ? <div className="h45-journey-loading" role="status"><LoaderCircle size={19} className="h45-spin"/> Đang kiểm tra tiến độ hồ sơ…</div> : <>
        <div className="h45-progress" role="progressbar" aria-label="Tiến độ hành trình" aria-valuemin={0} aria-valuemax={4} aria-valuenow={journey.known?journey.complete:undefined}>
          <span style={{width:(journey.known?journey.complete*25:0)+'%'}}/>
        </div>
        <ol className="h45-journey-steps">{steps.map((step,i)=>{
          const complete=journey.done[i]===true, current=journey.known&&journey.nextIndex===i
          const Icon=complete?Check:current?Circle:step.Icon
          const to=auth.isAuthenticated?isAdminOnly?'/admin':step.to:'/login'
          return <li className={complete?'done':current?'current':''} key={step.label}><Link to={to} state={!auth.isAuthenticated?{from:{pathname:step.to}}:undefined} aria-label={step.label+(complete?' — đã hoàn thành':current?' — bước tiếp theo':'')}><span className="h45-step-icon"><Icon size={17} strokeWidth={2.1}/></span><span>{step.label}</span></Link></li>
        })}</ol>
        {journey.error?<div className="h45-journey-error"><span>{journey.error}</span><button type="button" onClick={journey.retry}><RefreshCw size={15}/> Thử lại</button></div>:
          <Link className="h45-text-link" to={href}>{isAdminOnly?'Vào trang quản trị':!auth.isAuthenticated?'Bắt đầu hành trình':next?next.action:journey.known?'Xem tổng quan hồ sơ':'Kiểm tra hồ sơ'} <ArrowRight size={19}/></Link>}
      </>}
    </section>
  )
}

function SearchCard({home,loading,error,refresh}) {
  const navigate=useNavigate()
  const [keyword,setKeyword]=useState(''),[year,setYear]=useState(''),[method,setMethod]=useState('')
  const [preview,setPreview]=useState({loading:false,rows:[],error:''})
  const hasQuery=Boolean(keyword.trim()||year||method)
  const years=objectList(home.admissionYears), methods=objectList(home.admissionMethods)
  const query=useMemo(()=>({keyword:keyword.trim(),admissionYearId:year,admissionMethodId:method,size:6}),[keyword,year,method])
  useEffect(()=>{
    let live=true
    if(!hasQuery){setPreview({loading:false,rows:[],error:''});return}
    setPreview({loading:true,rows:[],error:''})
    const timer=window.setTimeout(async()=>{
      try {
        const result=await searchPublicAdmissions(query)
        if(live)setPreview({loading:false,rows:uniqueMajors(result?.content),error:''})
      }catch(e){if(live)setPreview({loading:false,rows:[],error:errorText(e,'Không tải được kết quả xem trước.')})}
    },350)
    return()=>{live=false;window.clearTimeout(timer)}
  },[query,hasQuery])
  const onSearch=e=>{
    e.preventDefault()
    const params=new URLSearchParams()
    if(query.keyword)params.set('keyword',query.keyword)
    if(year)params.set('year',year)
    if(method)params.set('method',method)
    navigate('/admissions'+(params.size?'?'+params.toString():''))
  }
  return (
    <section className="h45-tool h45-search" aria-label="Tra cứu ngành học">
      <div className="h45-tool-heading"><div className="h45-heading-icon"><Search size={23}/></div><h2>Tra cứu ngành học</h2></div>
      <form onSubmit={onSearch} className="h45-search-form">
        <label className="h45-search-input"><Search size={19}/><input aria-label="Tên ngành hoặc mã ngành" value={keyword} onChange={e=>setKeyword(e.target.value)} placeholder="Nhập tên ngành, mã ngành…"/>{keyword&&<button type="button" onClick={()=>setKeyword('')} aria-label="Xóa từ khóa">×</button>}</label>
        <div className="h45-filters">
          <label><span>Năm tuyển sinh</span><select value={year} onChange={e=>setYear(e.target.value)} disabled={loading&&!years.length}><option value="">Tất cả năm</option>{years.map(y=><option key={y.id} value={y.id}>{y.year}</option>)}</select></label>
          <label><span>Phương thức xét tuyển</span><select value={method} onChange={e=>setMethod(e.target.value)} disabled={loading&&!methods.length}><option value="">Tất cả phương thức</option>{methods.map(m=><option key={m.id} value={m.id}>{m.name}</option>)}</select></label>
          <button className="h45-btn primary" type="submit"><Search size={18}/> Tìm kiếm</button>
        </div>
        {hasQuery&&<div className="h45-preview" aria-live="polite">
          {preview.loading?<div className="h45-preview-state"><LoaderCircle size={17} className="h45-spin"/> Đang tra cứu…</div>:preview.error?<div className="h45-preview-state h45-error"><AlertCircle size={17}/>{preview.error}</div>:!preview.rows.length?<div className="h45-preview-state">Không tìm thấy kế hoạch tuyển sinh phù hợp.</div>:<>
            <div className="h45-preview-caption">Kết quả xem trước</div>
            {preview.rows.slice(0,4).map(m=><Link to={majorHref(m)} key={majorKey(m)}><span><strong>{m.name}</strong><small>{m.code}{m.expectedCutoff!=null?' · Điểm dự kiến '+m.expectedCutoff:''}</small></span><ArrowRight size={17}/></Link>)}
          </>}
          <button type="submit" className="h45-text-link">Xem trang tra cứu <ArrowRight size={17}/></button>
        </div>}
      </form>
      {error&&<div className="h45-inline-error"><AlertCircle size={16}/><span>{error}</span><button onClick={refresh} type="button">Tải lại</button></div>}
    </section>
  )
}

function HomeAssistant({auth}) {
  const navigate=useNavigate()
  const [text,setText]=useState(''),[messages,setMessages]=useState([]),[busy,setBusy]=useState(false),[error,setError]=useState('')
  const session=useRef(null),lock=useRef(false),epoch=useRef(0)
  const account=auth.user?.userId||auth.user?.email||''
  useEffect(()=>{epoch.current++;session.current=null;lock.current=false;setMessages([]);setText('');setBusy(false);setError('');return()=>{epoch.current++}},[account])
  async function send(event){
    event.preventDefault()
    const question=text.trim()
    if(!question||lock.current||auth.initializing)return
    if(!auth.isAuthenticated){navigate('/login',{state:{from:{pathname:'/candidate/ai-chat'}}});return}
    if(!auth.isPortalUser){navigate('/candidate/ai-chat');return}
    const version=epoch.current
    lock.current=true;setBusy(true);setError('')
    try{
      if(!session.current){
        const created=await createChatSession()
        if(version!==epoch.current)return
        if(!created?.id)throw new Error('Không tạo được phiên chat')
        session.current=created.id
      }
      const reply=await sendChatMessage(session.current,question)
      if(version!==epoch.current)return
      setMessages(old=>[...old,{question,answer:String(reply?.content||'Máy chủ chưa trả về nội dung trả lời.')}].slice(-4))
      setText('')
    }catch(e){if(version===epoch.current)setError(errorText(e,'Chưa gửi được câu hỏi. Vui lòng thử lại.'))}
    finally{if(version===epoch.current){lock.current=false;setBusy(false)}}
  }
  return (
    <section className="h45-assistant">
      <div className="h45-assistant-title"><div className="h45-heading-icon"><MessageCircle size={24}/></div><h2>Hỏi HUBT Assistant</h2></div>
      <form onSubmit={send} className="h45-ask-form"><input value={text} maxLength={1000} aria-label="Câu hỏi tư vấn" onChange={e=>setText(e.target.value)} placeholder="Ngành nào phù hợp với điểm và DISC của tôi?" disabled={busy}/><button type="submit" aria-label="Gửi câu hỏi" title="Gửi câu hỏi" disabled={busy||!text.trim()||auth.initializing}>{busy?<LoaderCircle className="h45-spin" size={21}/>:<Send size={21}/>}</button></form>
      {(messages.length>0||busy||error)&&<div className="h45-ask-results" aria-live="polite">
        {messages.map((m,i)=><div key={i} className="h45-ask-turn"><div className="h45-ask-question"><strong>Bạn</strong><p>{m.question}</p></div><div className="h45-ask-answer"><strong>HUBT Assistant</strong><p>{m.answer}</p></div></div>)}
        {busy&&<div className="h45-preview-state"><LoaderCircle className="h45-spin" size={18}/> Đang gửi câu hỏi…</div>}
        {error&&<div role="alert" className="h45-error">{error}</div>}
        {messages.length>0&&<Link to="/candidate/ai-chat" className="h45-text-link">Mở lịch sử trò chuyện <ArrowRight size={18}/></Link>}
      </div>}
    </section>
  )
}

function OfficialNews() {
  const [items,setItems]=useState([])
  useEffect(()=>{let live=true;getOfficialHubtNews().then(data=>{if(live)setItems(objectList(data?.items))}).catch(()=>{});return()=>{live=false}},[])
  const safeItems=items.filter(item=>typeof item?.url==='string'&&/^https?:\/\//i.test(item.url)&&item.title).slice(0,3)
  if(!safeItems.length)return null
  return <section className="h45-news h45-section">
    <header className="h45-section-head"><div><h2>Tin tức tuyển sinh</h2><p>Thông tin từ nhà trường</p></div><a href="https://hubt.edu.vn/" target="_blank" rel="noreferrer" className="h45-text-link">Website HUBT <ArrowUpRight size={17}/></a></header>
    <div className="h45-news-grid">{safeItems.map((item,i)=><a href={item.url} target="_blank" rel="noreferrer" key={item.id||i} className="h45-news-card"><span><CalendarDays size={16}/>{item.date||item.category||'Thông tin nhà trường'}</span><h3>{item.title}</h3>{item.summary&&<p>{item.summary}</p>}<strong>Đọc thông tin <ArrowUpRight size={16}/></strong></a>)}</div>
  </section>
}

export default function HomePage(){
  const auth=useAuth(), data=usePublicHome(), journey=useJourney(auth)
  const admin=auth.isAuthenticated&&auth.isAdmin&&!auth.isPortalUser
  const actionTo=admin?'/admin':!auth.isAuthenticated&&!auth.initializing?'/register':journey.next?.to||'/candidate'
  const actionLabel=admin?'Trang quản trị':!auth.isAuthenticated&&!auth.initializing?'Bắt đầu hành trình':'Tiếp tục hành trình'
  return (
    <main className="h45-home">
      <section className="h45-hero h45-enter">
        <div className="h45-hero-copy">
          <span className="h45-hero-label"><i/> Tư vấn tuyển sinh HUBT · K31 2026</span>
          <h1>Hiểu mình,<br/><em>chọn đúng ngành.</em></h1>
          <p>Khám phá 26 ngành đào tạo HUBT phù hợp từ điểm tổ hợp THPT, kết quả DISC, ngân sách gia đình và mục tiêu nghề nghiệp.</p>
          <div className="h45-hero-actions"><Link className="h45-btn primary" to={actionTo}>{actionLabel}<ArrowRight size={20}/></Link><Link className="h45-btn secondary" to="/admissions"><Search size={20}/>Tra cứu tuyển sinh</Link></div>
        </div>
        <div className="h45-hero-photo"><img src={campus} alt="Trường Đại học Kinh doanh và Công nghệ Hà Nội"/></div>
      </section>
      <div className="h45-tools h45-enter delay1">
        <SearchCard home={data.home} loading={data.loading} error={data.error} refresh={data.refresh}/>
        <JourneyCard auth={auth} journey={journey}/>
      </div>
      <section className="h45-section h45-enter delay2" aria-label="Khám phá ngành đào tạo">
        <header className="h45-section-head"><h2>Khám phá ngành đào tạo</h2><Link className="h45-text-link" to="/majors">Xem tất cả ngành <ArrowRight size={19}/></Link></header>
        <div className="h45-majors-grid">
          {data.loading&&!data.majors.length?[0,1,2,3].map(i=><div key={i} className="h45-major-skeleton" aria-hidden="true"/>):data.majors.length?data.majors.slice(0,4).map(major=><MajorCard key={majorKey(major)} major={major}/>):<div className="h45-empty"><GraduationCap size={28}/><div><strong>Chưa có ngành đào tạo để hiển thị</strong><p>Dữ liệu sẽ tự cập nhật khi quản trị viên công bố ngành.</p></div><button type="button" className="h45-text-link" onClick={data.refresh}>Tải lại <RefreshCw size={16}/></button></div>}
        </div>
      </section>
      <div className="h45-enter delay3"><HomeAssistant auth={auth}/></div>
      <OfficialNews/>
    </main>
  )
}
