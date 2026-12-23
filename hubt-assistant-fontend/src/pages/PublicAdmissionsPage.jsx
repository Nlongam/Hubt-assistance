import {useEffect,useMemo,useState} from 'react'
import {Link,useSearchParams} from 'react-router-dom'
import {GraduationCap,RefreshCw,ArrowRight} from 'lucide-react'
import {getPublicMajors} from '../services/publicHomeApi'
import {money2026,points2026,OFFICIAL_MAJOR_COUNT} from '../services/admission2026'
import {AdmissionSourcesV54} from '../components/AdmissionFactsV54'
import LegacyAdmissions from './LegacyAdmissionsV54'
import './HubtCatalogV49.css'
const fold=s=>String(s??'').normalize('NFD').replace(/[\u0300-\u036f]/g,'').replace(/đ/gi,'d').toLowerCase()
export default function PublicAdmissionsPage(){
 const [params]=useSearchParams()
 const [rows,setRows]=useState([]),[busy,setBusy]=useState(true),[error,setError]=useState(''),[keyword,setKeyword]=useState(params.get('keyword')||''),[method,setMethod]=useState('exam'),[min,setMin]=useState(''),[max,setMax]=useState(''),[legacy,setLegacy]=useState(false)
 async function load(){setBusy(true);setError('');try{setRows(await getPublicMajors())}catch(e){setError(e?.response?.data?.message||'Không tải được danh mục HUBT.')}finally{setBusy(false)}}
 useEffect(()=>{load()},[])
 const known=rows.filter(r=>r.official?.firstSemesterFee!=null)
 const invalidRange=min!==''&&max!==''&&Number(min)>Number(max)
 const filtered=useMemo(()=>known.filter(r=>{const o=r.official,score=method==='exam'?o.cutoffExam:o.cutoffTranscript;return !invalidRange&&fold(o.code+' '+o.name).includes(fold(keyword.trim()))&&(min===''||score>=Number(min))&&(max===''||score<=Number(max))}).sort((a,b)=>a.official.name.localeCompare(b.official.name,'vi')),[known,keyword,method,min,max,invalidRange])
 if(legacy)return <><div className="hc49" style={{paddingBottom:0}}><button className="hc49-btn" onClick={()=>setLegacy(false)}>← Quay lại thông tin K31 đã đối chiếu</button><p>Dữ liệu dưới đây do quản trị viên nhập; không phải bảng điểm và học phí K31 đã đối chiếu.</p></div><LegacyAdmissions/></>
 return <main className="hc49">
 <header className="hc49-hero"><div><div className="hc49-kicker"><GraduationCap size={20}/> Tuyển sinh đại học chính quy · K31 · 2026</div><h1>Tra cứu điểm chuẩn và học phí</h1><p>Đối chiếu thông tin tuyển sinh theo mã ngành. Phân biệt điểm trúng tuyển, học phí kỳ I và tổng tiền nhập học.</p><Link className="hc49-btn" to="/majors">Khám phá ngành học <ArrowRight size={16}/></Link></div><div className="hc49-hero-aside"><GraduationCap size={32}/><strong>{busy?'…':known.length}</strong><span>ngành đã đối chiếu / {OFFICIAL_MAJOR_COUNT}</span></div></header>
 <section className="hc49-comparison">
 <div className="hc49-heading"><div><h2>Điểm trúng tuyển đợt 1 và chi phí K31</h2><p>Điểm tham chiếu bản chép thông báo ngày 11/08/2026, thang 30.</p></div><button type="button" onClick={load} disabled={busy}><RefreshCw size={16}/> Tải lại</button></div>
 <div className="ad54-catalog-controls"><label>Tìm ngành<input value={keyword} onChange={e=>setKeyword(e.target.value)} placeholder="Mã ngành hoặc tên ngành"/></label><label>Phương thức xem điểm<select value={method} onChange={e=>{setMethod(e.target.value);setMin('');setMax('')}}><option value="exam">Thi tốt nghiệp THPT</option><option value="transcript">Học bạ THPT</option></select></label><label>Điểm từ<input type="number" min="0" max="30" step=".1" value={min} onChange={e=>setMin(e.target.value)}/></label><label>Điểm đến<input type="number" min="0" max="30" step=".1" value={max} onChange={e=>setMax(e.target.value)}/></label></div>
 {invalidRange&&<p role="alert">Điểm từ phải nhỏ hơn hoặc bằng điểm đến.</p>}
 {error&&<div role="alert" className="hc49-notice">{error}</div>}
 {busy?<p>Đang tải dữ liệu…</p>:<><p>{filtered.length} ngành phù hợp bộ lọc{known.length!==OFFICIAL_MAJOR_COUNT?' · Danh mục backend chưa đủ 26 ngành đã đối chiếu.':''}</p><div className="ad54-table-wrap"><table className="ad54-table"><thead><tr><th>Ngành / mã ngành</th><th>Điểm {method==='exam'?'THPT':'học bạ'}*</th><th>Học phí kỳ I</th><th>Tổng nhập học (gồm BHYT)</th><th>Chỉ tiêu dự kiến</th></tr></thead><tbody>{filtered.map(r=>{const o=r.official;return <tr key={r.majorId}><td><Link to={'/majors/'+r.majorId}>{o.name}</Link><small>{o.code}</small></td><td>{points2026(method==='exam'?o.cutoffExam:o.cutoffTranscript)}</td><td>{money2026(o.firstSemesterFee)}</td><td>{money2026(o.initialPayment)}</td><td>{o.quota}</td></tr>})}</tbody></table></div></>}
 <AdmissionSourcesV54/><p>Ngành năng khiếu, sức khỏe, Luật và các phương thức TSA/HSA cần đối chiếu điều kiện, cách quy đổi trong văn bản của trường. Không suy luận đã trúng tuyển chỉ bằng điểm này.</p>
 <button type="button" onClick={()=>setLegacy(true)}>Xem dữ liệu quản trị / năm khác (chưa đối chiếu)</button>
 </section>
 </main>
}
