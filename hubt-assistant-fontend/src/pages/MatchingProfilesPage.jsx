import { useEffect, useState } from 'react'
import apiClient from '../services/apiClient'
import { Link } from 'react-router-dom'
const api='/api/v1/admin/matching-profiles'
const unwrap=r=>r?.data?.data??r?.data
const canonicalSubjects=[['math','MATH','Toán'],['literature','LITERATURE','Ngữ văn'],['english','ENGLISH','Tiếng Anh'],['physics','PHYSICS','Vật lý'],['chemistry','CHEMISTRY','Hóa học']]
const dimensions=[['d','D – Quyết đoán'],['i','I – Ảnh hưởng'],['s','S – Ổn định'],['c','C – Cẩn trọng']]
export default function MatchingProfilesPage(){
 const [options,setOptions]=useState({majors:[],subjects:[]})
 const [id,setId]=useState('')
 const [disc,setDisc]=useState({})
 const [weights,setWeights]=useState({})
 const [busy,setBusy]=useState(true)
 const [error,setError]=useState('')
 const [message,setMessage]=useState('')
 useEffect(()=>{apiClient.get(api).then(r=>setOptions(unwrap(r))).catch(e=>setError(e?.response?.data?.message||'Không tải được danh sách ngành.')).finally(()=>setBusy(false))},[])
 useEffect(()=>{
  if(!id){setDisc({});setWeights({});return}
  let active=true
  setBusy(true);setError('');setMessage('');setDisc({});setWeights({})
  apiClient.get(api+'/'+id).then(r=>{
   if(active){const a=unwrap(r);setDisc(a.disc||{});setWeights(Object.fromEntries((a.academics||[]).map(x=>[x.subjectId,x.weight])))}
  }).catch(e=>{if(active)setError(e?.response?.data?.message||'Không tải được cấu hình ngành.')}).finally(()=>{if(active)setBusy(false)})
  return ()=>{active=false}
 },[id])
 const missingSubjects=canonicalSubjects.filter(([feature])=>!options.subjects.some(s=>s.feature===feature))
 async function addSubject(code,name){
  setBusy(true);setError('');setMessage('')
  try{
   await apiClient.post('/api/v1/admin/subjects',{code,name})
   setOptions(unwrap(await apiClient.get(api)))
   setMessage('Đã thêm môn vào danh mục.')
  }catch(e){setError(e?.response?.data?.message||'Không thêm được môn học. Kiểm tra mã môn đã tồn tại.')}
  finally{setBusy(false)}
 }
 const ds=dimensions.reduce((s,[k])=>s+Number(disc[k]||0),0)
 const as=Object.values(weights).reduce((s,v)=>s+Number(v||0),0)
 async function save(e){
  e.preventDefault();setError('');setMessage('')
  if(!id||dimensions.some(([k])=>disc[k]==null||disc[k]===''||!Number.isFinite(Number(disc[k])))||Math.abs(ds-1)>0.00001||Math.abs(as-1)>0.00001){setError('Mỗi nhóm trọng số phải có tổng bằng 1.');return}
  setBusy(true)
  try{
   await apiClient.put(api+'/'+id,{disc:Object.fromEntries(dimensions.map(([k])=>[k,Number(disc[k])])),academics:Object.entries(weights).filter(([,v])=>Number(v)>0).map(([subjectId,weight])=>({subjectId,weight:Number(weight)}))})
   setMessage('Đã lưu cấu hình. Thí sinh có thể tạo lại gợi ý ngành.')
  }catch(e){setError(e?.response?.data?.message||'Không lưu được cấu hình.')}
  finally{setBusy(false)}
 }
 return <section className="candidate-profile-card" style={{padding:24,maxWidth:1000,margin:'0 auto'}}>
  <div className="candidate-profile-card__top"><div><span>RECOMMENDATION ENGINE</span><h1>Cấu hình trọng số ngành</h1><p>Trọng số do quản trị viên thiết lập và cần được chuyên gia xác nhận. Không dùng để xét trúng tuyển.</p></div><Link to="/admin/recommendations">Về thống kê gợi ý</Link></div>
  {!!missingSubjects.length && <div style={{margin:'12px 0'}}><p>Thêm môn còn thiếu vào danh mục (nếu cần):</p>{missingSubjects.map(([feature,code,name])=><button key={feature} type="button" disabled={busy} onClick={()=>addSubject(code,name)} style={{margin:'4px'}}>+ {name}</button>)}</div>}
  <form onSubmit={save}>
   <div className="candidate-profile-grid"><label className="wide"><span>Chọn ngành đào tạo</span><select disabled={busy} value={id} onChange={e=>setId(e.target.value)}><option value="">Chọn ngành...</option>{options.majors.map(m=><option value={m.id} key={m.id}>{m.code} – {m.name}</option>)}</select></label></div>
   {id&&<>
    <h2 style={{marginTop:24}}>Trọng số DISC — tổng {ds.toFixed(4)}</h2>
    <div className="candidate-profile-grid">{dimensions.map(([k,label])=><label key={k}><span>{label}</span><input type="number" min="0" max="1" step="0.0001" required disabled={busy} value={disc[k]??''} onChange={e=>setDisc(s=>({...s,[k]:e.target.value}))}/></label>)}</div>
    <h2 style={{marginTop:24}}>Trọng số học lực — tổng {as.toFixed(4)}</h2>
    <p>Chỉ nhập trọng số vào các môn cần dùng; bỏ trống hoặc 0 cho môn không sử dụng. Nếu thiếu môn, hãy thêm môn vào danh mục tuyển sinh trước.</p>
    <div className="candidate-profile-grid">{options.subjects.map(s=><label key={s.id}><span>{s.name} ({s.code})</span><input type="number" min="0" max="1" step="0.0001" disabled={busy} value={weights[s.id]??''} onChange={e=>setWeights(old=>({...old,[s.id]:e.target.value}))}/></label>)}</div>
    {!options.subjects.length&&<p>Chưa có môn Toán, Văn, Anh, Lý, Hóa trong danh mục môn học.</p>}
    <div className="candidate-profile-actions"><button disabled={busy||!options.subjects.length}>Lưu cấu hình</button></div>
   </>}
  </form>
  {error&&<div role="alert" className="candidate-profile-alert candidate-profile-alert--error">{error}</div>}
  {message&&<div role="status" className="candidate-profile-alert candidate-profile-alert--success">{message}</div>}
 </section>
}
