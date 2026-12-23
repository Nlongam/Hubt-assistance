import { useEffect,useState } from 'react'
import { Plus, Trash2 } from 'lucide-react'
import apiClient from '../services/apiClient'
const url='/api/v1/candidates/me/interests'
const unwrap=r=>r?.data?.data??r?.data
const levels=[['LOW','Ít quan tâm'],['MEDIUM','Quan tâm'],['HIGH','Rất quan tâm'],['VERY_HIGH','Đặc biệt quan tâm']]
const options=[['TECHNOLOGY','Công nghệ và máy tính'],['BUSINESS','Kinh doanh và quản lý'],['COMMUNICATION','Giao tiếp và truyền thông'],['HEALTH','Y tế và chăm sóc'],['LANGUAGE','Ngoại ngữ'],['DATA','Số liệu và phân tích'],['ARTS','Thiết kế và sáng tạo'],['LAW','Pháp luật'],['ENVIRONMENT','Môi trường và tài nguyên']]
export default function CandidateInterestsPage(){
 const [rows,setRows]=useState([]),[code,setCode]=useState(options[0][0]),[level,setLevel]=useState('HIGH'),[busy,setBusy]=useState(true),[message,setMessage]=useState(''),[error,setError]=useState('')
 async function load(){setRows(unwrap(await apiClient.get(url))||[])}
 useEffect(()=>{load().catch(e=>setError(e?.response?.data?.message||'Không tải được sở thích.')).finally(()=>setBusy(false))},[])
 async function run(action){if(busy)return;setBusy(true);setError('');setMessage('');try{await action();await load();setMessage('Đã cập nhật sở thích.')}catch(e){setError(e?.response?.data?.message||'Không lưu được thay đổi.')}finally{setBusy(false)}}
 function add(e){e.preventDefault();const name=options.find(x=>x[0]===code)?.[1];run(()=>apiClient.post(url,{interestCode:code,interestName:name,level,source:'SELF_REPORTED'}))}
 return <main className="cw-page"><header className="cw-page-title"><h1>Sở thích và định hướng</h1><p>Ghi lại lĩnh vực bạn quan tâm để bổ sung ngữ cảnh tư vấn cá nhân.</p></header><form className="cw-card cw-interest-form" onSubmit={add}><h2>Thêm sở thích</h2><div className="cw-interest-fields"><label>Lĩnh vực<select value={code} onChange={e=>setCode(e.target.value)}>{options.map(([k,v])=><option key={k} value={k}>{v}</option>)}</select></label><label>Mức độ<select value={level} onChange={e=>setLevel(e.target.value)}>{levels.map(([k,v])=><option key={k} value={k}>{v}</option>)}</select></label><button type="submit" className="cw-primary" disabled={busy||rows.some(row=>row.interestCode===code)}><Plus size={17}/> Thêm</button></div></form>
 {error&&<div className="cw-error">{error}</div>}{message&&<div className="cw-note">{message}</div>}
 <section className="cw-card"><h2>Sở thích đã lưu ({rows.length})</h2>{!rows.length?<p>{busy?'Đang tải...':'Bạn chưa thêm sở thích nào.'}</p>:rows.map(row=><div className="cw-interest-row" key={row.id}><strong>{row.interestName}</strong><select aria-label={'Mức độ '+row.interestName} disabled={busy} value={row.level} onChange={e=>run(()=>apiClient.put(url+'/'+encodeURIComponent(row.interestCode),{level:e.target.value}))}>{levels.map(([k,v])=><option key={k} value={k}>{v}</option>)}</select><button type="button" disabled={busy} className="cw-icon-delete" aria-label={'Xóa '+row.interestName} onClick={()=>{if(window.confirm('Xóa sở thích này?'))run(()=>apiClient.delete(url+'/'+encodeURIComponent(row.interestCode)))}}><Trash2 size={18}/></button></div>)}</section>
 <div className="cw-note">Sở thích đã lưu được dùng trong cách xếp hạng trọng số V4.9; hãy tính lại gợi ý sau khi cập nhật. Mô hình ML có thể không sử dụng sở thích.</div></main>
}
