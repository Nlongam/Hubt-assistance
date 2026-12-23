import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import { GraduationCap, Save } from 'lucide-react'
import { getAcademicProfile, saveAcademicProfile } from '../../services/candidateAcademicApi'

const fields = [['mathScore','Toán'],['literatureScore','Ngữ văn'],['foreignLanguageScore','Tiếng Anh'],['physicsScore','Vật lý'],['chemistryScore','Hóa học']]
const empty = Object.fromEntries(fields.map(([k]) => [k, '']))
export default function AcademicProfileForm() {
  const [form,setForm] = useState(empty)
  const [saved,setSaved] = useState(null)
  const [busy,setBusy] = useState(true)
  const [error,setError] = useState('')
  const [message,setMessage] = useState('')
  useEffect(() => {
    let active=true
    getAcademicProfile().then(data => { if(active){setSaved(data);setForm(Object.fromEntries(fields.map(([k])=>[k,data?.[k]??''])))}})
      .catch(e=>{if(active)setError(e?.response?.data?.message || 'Không tải được điểm học tập.')})
      .finally(()=>{if(active)setBusy(false)})
    return ()=>{active=false}
  },[])
  async function save(e) {
    e.preventDefault(); setError('');setMessage('')
    const scores=Object.fromEntries(fields.map(([k])=>[k, form[k]===''?null:Number(form[k])]))
    if(Object.values(scores).some(v=>v===null||!Number.isFinite(v)||v<0||v>10)){setError('Nhập đủ 5 điểm từ 0 đến 10.');return}
    setBusy(true)
    try {
      const result=await saveAcademicProfile({
        ...scores, naturalScienceScore:saved?.naturalScienceScore??null,
        socialScienceScore:saved?.socialScienceScore??null,technologyScore:saved?.technologyScore??null,
        averageScore:saved?.averageScore??null,
      })
      setSaved(result);setMessage('Đã lưu hồ sơ học tập. Bạn có thể tạo lại gợi ý ngành.')
    } catch(e){setError(e?.response?.data?.message||'Không lưu được điểm học tập.')}
    finally{setBusy(false)}
  }
  return <form className="candidate-profile-card" onSubmit={save} style={{marginTop:24}}>
    <div className="candidate-profile-card__top"><div><span>HỒ SƠ HỌC TẬP</span><h2><GraduationCap size={22}/> Điểm THPT</h2><p>Nhập điểm thật (thang 0–10). Hệ thống sử dụng cùng DISC để tham khảo ngành học.</p></div></div>
    <div className="candidate-profile-grid">{fields.map(([key,label])=><label key={key}><span>{label}</span><input type="number" required min="0" max="10" step="0.01" value={form[key]} onChange={e=>setForm(old=>({...old,[key]:e.target.value}))}/></label>)}</div>
    {error&&<div role="alert" className="candidate-profile-alert candidate-profile-alert--error">{error}</div>}
    {message&&<div role="status" className="candidate-profile-alert candidate-profile-alert--success">{message}</div>}
    <div className="candidate-profile-actions"><button disabled={busy}><Save/> {busy?'Đang xử lý...':'Lưu điểm học tập'}</button></div>
    <Link to="/candidate/recommendations">Xem gợi ý ngành</Link>
  </form>
}
