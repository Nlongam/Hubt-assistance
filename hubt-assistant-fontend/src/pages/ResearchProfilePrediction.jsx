import {useEffect,useRef,useState} from 'react'
import {Link} from 'react-router-dom'
import {FlaskConical, Play, RefreshCw, UserRound, CheckCircle2, Info} from 'lucide-react'
import apiClient from '../services/apiClient'
import {getAcademicProfile} from '../services/candidateAcademicApi'
import {getLatestDiscResult} from '../services/candidateDiscApi'
import {EXAMPLE,blank,savedProfile,validFields} from './researchProfileData'
import './ResearchProfilePrediction.css'

const marksLabels=['Toán','Ngữ văn','Tiếng Anh','Vật lý','Hóa học']
const discLabels=['D – Quyết đoán','I – Ảnh hưởng','S – Kiên định','C – Chính xác']
const majors={DEMO_IT:'Công nghệ thông tin',DEMO_DATA:'Khoa học dữ liệu',DEMO_ACCOUNTING:'Kế toán',DEMO_BUSINESS:'Quản trị kinh doanh',DEMO_MARKETING:'Marketing',DEMO_ENGLISH:'Ngôn ngữ Anh',DEMO_LAW:'Luật kinh tế',DEMO_PHARMACY:'Dược học'}
const fmt=(v,n=2)=>Number.isFinite(Number(v))&&v!==null?Number(v).toLocaleString('vi-VN',{maximumFractionDigits:n}):'—'
const submitTime=v=>{if(!v)return '';const d=new Date(v);return Number.isNaN(d.getTime())?'':d.toLocaleString('vi-VN')}
const errorText=(e,fallback)=>e?.response?.data?.message||fallback

export default function ResearchProfilePrediction({admin=false}){
 const [mode,setMode]=useState(admin?'sample':'profile')
 const [values,setValues]=useState(admin?[...EXAMPLE]:blank)
 const [profile,setProfile]=useState(null),[loading,setLoading]=useState(!admin),[predicting,setPredicting]=useState(false)
 const [result,setResult]=useState(null),[error,setError]=useState('')
 const request=useRef(0),locked=useRef(false)
 const isProfile=!admin&&mode==='profile'
 const busy=loading||predicting
 const total=values.slice(5).reduce((a,b)=>a+Number(b),0)
 const valid=validFields(values)
 const base='/api/v1/'+(admin?'admin':'candidate')+'/research'
 async function fetchProfile(){
  const [a,d]=await Promise.allSettled([getAcademicProfile(),getLatestDiscResult()])
  const p=savedProfile(a.status==='fulfilled'?a.value:null,d.status==='fulfilled'?d.value:null)
  const issues=[]
  if(a.status==='rejected')issues.push(errorText(a.reason,'Không tải được điểm học tập.'))
  if(d.status==='rejected'&&d.reason?.response?.status!==404)issues.push(errorText(d.reason,'Không tải được kết quả DISC.'))
  if(!p.academicReady)issues.push('Bạn cần lưu đủ 5 điểm THPT.')
  if(!p.discReady)issues.push('Bạn cần kết quả DISC đã nộp, hợp lệ.')
  return {p,issues}
 }
 async function loadProfile(){
  if(admin||locked.current)return
  const id=++request.current
  setMode('profile');setLoading(true);setValues(blank());setProfile(null);setError('');setResult(null)
  try{
   const {p,issues}=await fetchProfile()
   if(id!==request.current)return
   setValues(p.values);setProfile(p);setError(issues.join(' '))
  }catch(e){if(id===request.current)setError(errorText(e,'Không lấy được hồ sơ mới nhất.'))}
  finally{if(id===request.current)setLoading(false)}
 }
 useEffect(()=>{if(!admin)loadProfile();return()=>{request.current++;locked.current=false}},[admin])
 function useExample(){
  if(locked.current)return
  ++request.current;setMode('sample');setValues([...EXAMPLE]);setProfile(null);setResult(null);setError('');setLoading(false)
 }
 function handleEdit(i,value){
  setValues(previous=>previous.map((a,j)=>j===i?value:a));setResult(null);setError('')
 }
 async function predict(e){
  e.preventDefault()
  if(locked.current||busy||!valid)return
  locked.current=true;const id=++request.current
  setPredicting(true);setError('');setResult(null)
  try{
   let next=values
   if(isProfile){
    // Refresh again at submit: the request must not use results from an older DISC attempt.
    const {p,issues}=await fetchProfile()
    if(id!==request.current)return
    setValues(p.values);setProfile(p);next=p.values
    if(issues.length||!validFields(next)){setError(issues.join(' ')||'Dữ liệu hồ sơ chưa hợp lệ.');return}
   }
   const r=await apiClient.post(base+'/demo-predict',{marks:next.slice(0,5).map(Number),disc:next.slice(5).map(Number)})
   if(id!==request.current)return
   const data=r?.data?.data??r?.data
   if(data?.datasetKind!=='SYNTHETIC_DEMO'||!Array.isArray(data?.predictions))throw new Error('Unexpected demo response')
   setResult({data,source:isProfile?'Hồ sơ cá nhân mới nhất':'Hồ sơ mẫu / nhập thử'})
  }catch(e){if(id===request.current)setError(errorText(e,'Không chạy được dự báo mô phỏng. Kiểm tra kết nối backend.'))}
  finally{if(id===request.current){locked.current=false;setPredicting(false)}}
 }
 function field(label,i,max){
  return <label key={label}>{label}<input type="number" min="0" max={max} step="any" value={values[i]} readOnly={isProfile} disabled={busy} placeholder="Chưa có" onChange={e=>handleEdit(i,e.target.value)} required/></label>
 }
 return <section className="ml42-panel ml46-prediction-panel rp51-panel">
  <div className="ml42-section-head"><div><h2>Chạy thử Hồi quy tuyến tính</h2><p>Dùng hồ sơ đã lưu hoặc số mẫu để thử mô hình mô phỏng THPT + DISC. Không lưu mới hồ sơ, không phải mô hình VNU hoặc kết quả tư vấn tuyển sinh chính thức.</p></div><FlaskConical size={25}/></div>
  <div className="rp51-source">
   <div className="rp51-source-main"><div className="rp51-icon">{isProfile?<UserRound size={22}/>:<FlaskConical size={22}/>}</div><div><strong>{isProfile?'Hồ sơ cá nhân đã lưu':'Hồ sơ mẫu / nhập thử'}</strong><p>{isProfile?loading?'Đang lấy điểm THPT và kết quả DISC mới nhất…':profile?.academicReady&&profile?.discReady?'Đã đồng bộ từ hồ sơ. Dữ liệu sẽ được kiểm tra lại khi bấm Chạy dự báo.':'Dữ liệu chưa đầy đủ; không tự điền số mẫu.':'Các số dưới đây có thể chỉnh sửa để thực nghiệm. Không phải hồ sơ cá nhân.'}</p></div></div>
   <div className="rp51-source-actions">{!admin&&<button type="button" className={'ml42-btn '+(isProfile?'primary':'')} disabled={busy} onClick={loadProfile}><RefreshCw size={16}/> Lấy hồ sơ mới nhất</button>}<button type="button" disabled={busy} className="ml42-btn" onClick={useExample}>{isProfile?'Dùng hồ sơ mẫu':'Khôi phục mẫu'}</button></div>
  </div>
  {isProfile&&profile&&<div className="rp51-checks"><div><CheckCircle2 size={17}/><span>Hồ sơ học tập: <b>{profile.academicReady?'Đã lưu':'Cần bổ sung'}</b>{profile.academicVersion!=null?' · Phiên bản '+profile.academicVersion:''}</span><Link to="/candidate/academic">Cập nhật điểm</Link></div><div><CheckCircle2 size={17}/><span>DISC: <b>{profile.discReady?(profile.profileCode||'Đã lưu'):'Chưa có kết quả hợp lệ'}</b>{submitTime(profile.submittedAt)?' · Nộp lúc '+submitTime(profile.submittedAt):''}</span><Link to="/candidate/disc">Xem DISC</Link></div></div>}
  {error&&<div role="alert" className="ml42-warning rp51-error">{error}</div>}
  <div className="ml42-predict"><form onSubmit={predict}>
   <h3>Điểm học tập (0–10)</h3><div className="ml42-inputs">{marksLabels.map((l,i)=>field(l,i,10))}</div>
   <h3>Tỷ trọng DISC (%)</h3><div className="ml42-inputs disc">{discLabels.map((l,i)=>field(l,i+5,100))}</div>
   <p className={Math.abs(total-100)>.05?'ml42-invalid':'ml42-muted'}>Tổng DISC: {fmt(total,2)}% (xấp xỉ 100%; có thể lệch 0,01% do làm tròn).</p>
   {isProfile&&<p className="ml42-muted">Muốn thay đổi các chỉ số này, hãy cập nhật điểm học tập hoặc nộp bài DISC mới.</p>}
   <div className="ml42-form-buttons"><button type="submit" className="ml42-btn primary" disabled={!valid||busy}><Play size={17}/>{predicting?'Đang đồng bộ và dự báo…':'Chạy dự báo'}</button>{!admin&&<Link className="ml42-btn" to="/candidate/recommendations">Gợi ý ngành cá nhân</Link>}</div>
  </form><div className="ml42-output" aria-live="polite"><h3>Top-3 ngành mô phỏng</h3>
   {result?<><div className="rp51-result-source"><Info size={15}/> {result.source}</div><p className="ml42-muted">Linear Regression · {result.data.version}</p>{result.data.predictions.slice(0,3).map(item=><article key={item.majorCode}><span className="ml42-rank">{item.rank}</span><div><strong>{majors[item.majorCode]||item.majorCode}</strong><small>{item.majorCode}</small><div className="ml46-scorebar" aria-hidden="true"><i style={{width:Math.max(0,Math.min(100,Number(item.score)||0))+'%'}}/></div></div><b>{fmt(item.score,2)}<small>/100</small></b></article>)}<p className="ml42-muted">Điểm mô phỏng để minh họa thuật toán; không phải xác suất trúng tuyển, cũng không phải nhãn phù hợp ngành thực tế.</p></>:<p>{predicting?'Đang lấy dữ liệu và chạy mô hình…':loading?'Đang tải hồ sơ hiện tại…':'Khi có đủ dữ liệu, bấm Chạy dự báo để nhận kết quả mô phỏng.'}</p>}
  </div></div>
 </section>
}
