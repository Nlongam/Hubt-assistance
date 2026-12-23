import {useEffect,useState,useRef} from 'react'
import {Link} from 'react-router-dom'
import {ArrowLeft,ArrowRight,BrainCircuit,Check,CheckCircle2,Clock3,Info,RotateCcw,ShieldCheck,AlertCircle} from 'lucide-react'
import {getActiveDiscTest,getLatestDiscResult,startDiscAttempt,saveDiscAnswer,submitDiscAttempt} from '../services/candidateDiscApi'
const dimensions=[['D','Dominance','Chủ động','#e34b47'],['I','Influence','Ảnh hưởng','#e9b322'],['S','Steadiness','Kiên định','#43a66a'],['C','Conscientiousness','Tuân thủ','#3268db']]
const errorText=(e,fallback)=>e?.response?.data?.message||fallback
function ResultChart({result}){
 const vals=dimensions.map(([k])=>Number(result?.[k.toLowerCase()+'Score']))
 if(vals.some(v=>!Number.isFinite(v)||v<0||v>100)||!vals.some(v=>v>0))return <p>Không có dữ liệu điểm hợp lệ để hiển thị biểu đồ.</p>
 const total=vals.reduce((a,b)=>a+b,0);let end=0
 const colors=dimensions.map((d,i)=>{const start=end;end+=vals[i]/total*100;return d[3]+' '+start+'% '+end+'%'})
 const primary=result.primaryType, label=dimensions.find(d=>d[0]===primary)?.[2]
 return <div className="cw-disc-chart"><div className="cw-donut" style={{background:'conic-gradient('+colors.join(',')+')'}} role="img" aria-label={dimensions.map((d,i)=>d[0]+' '+vals[i]+'%').join(', ')}><div><small>Nhóm nổi bật</small><strong>{primary||'—'}</strong><span>{label||''}</span></div></div><div className="cw-bars">{dimensions.map(([k,name,vi,color],i)=><div className="cw-bar" key={k}><b style={{color}}>{k}</b><div><span>{name} · {vi}</span><div className="cw-bar-track"><i style={{width:vals[i]+'%',background:color}}/></div></div><strong>{vals[i].toLocaleString('vi-VN',{maximumFractionDigits:2})}%</strong></div>)}</div></div>
}
export default function CandidateDiscPage(){
 const [test,setTest]=useState(null),[result,setResult]=useState(null),[step,setStep]=useState(0),[attempt,setAttempt]=useState(null),[answers,setAnswers]=useState({}),[index,setIndex]=useState(0),[busy,setBusy]=useState(false),[loading,setLoading]=useState(true),[error,setError]=useState(''),[loadError,setLoadError]=useState('')
 const lock=useRef(false),loadKey=useRef(0)
 const questions=test?.questions||[],q=questions[index],count=questions.filter(it=>answers[it.id]).length,progress=questions.length?Math.round(count/questions.length*100):0
 const [showPreview,setShowPreview]=useState(false)
 const sums={D:0,I:0,S:0,C:0}
 for(const question of questions){const choice=question.choices?.find(c=>c.id===answers[question.id]);if(!choice)continue;const key=String(choice.dimensionCode||'').toUpperCase(),value=Number(choice.value??1);if(Object.hasOwn(sums,key)&&Number.isFinite(value)&&value>=0)sums[key]+=value}
 const rawTotal=Object.values(sums).reduce((a,b)=>a+b,0)
 const preview=rawTotal>0?{dScore:100*sums.D/rawTotal,iScore:100*sums.I/rawTotal,sScore:100*sums.S/rawTotal,cScore:100*sums.C/rawTotal,primaryType:Object.keys(sums).sort((a,b)=>sums[b]-sums[a])[0]}:null
 async function load(){
  const key=++loadKey.current;setLoading(true);setLoadError('');setError('')
  const [t,r]=await Promise.allSettled([getActiveDiscTest(),getLatestDiscResult()])
  if(key!==loadKey.current)return
  setTest(t.status==='fulfilled'?t.value:null)
  if(t.status==='rejected')setLoadError(errorText(t.reason,'Không tải được bài DISC. Vui lòng thử lại hoặc liên hệ quản trị viên.'))
  else if(!t.value?.questions?.length)setLoadError('Bài DISC chưa có câu hỏi. Quản trị viên cần công bố bộ câu hỏi.')
  if(r.status==='fulfilled'){setResult(r.value?.found?r.value:null);setStep(r.value?.found?2:0)}
  else if(r.reason?.response?.status!==404)setError(errorText(r.reason,'Không tải được kết quả đã lưu.'))
  setLoading(false)
 }
 useEffect(()=>{load();return()=>{loadKey.current++}},[])
 async function run(action){if(lock.current)return;lock.current=true;setBusy(true);setError('');try{await action()}catch(e){setError(errorText(e,e?.localMessage||'Không thực hiện được thao tác. Vui lòng thử lại.'))}finally{lock.current=false;setBusy(false)}}
 const start=()=>run(async()=>{
  const a=await startDiscAttempt()
  if(a.testId!==test.id){await load();throw {localMessage:'Bộ câu hỏi đã thay đổi. Vui lòng bắt đầu lại.'}}
  const saved={};for(const item of a.answers||[]){const question=questions.find(x=>x.id===item.questionId);if(question?.choices?.some(c=>c.id===item.choiceId))saved[item.questionId]=item.choiceId}
  setAttempt(a);setAnswers(saved);setShowPreview(false);const next=questions.findIndex(it=>!saved[it.id]);setIndex(next<0?questions.length-1:next);setStep(1)
 })
 const select=choice=>run(async()=>{await saveDiscAnswer(attempt.id,q.id,choice.id);setAnswers(prev=>({...prev,[q.id]:choice.id}))})
 const next=()=>{if(!answers[q.id]){setError('Bạn cần chọn một phương án trước khi tiếp tục.');return}setError('');setIndex(i=>i+1)}
 const finish=()=>run(async()=>{const missing=questions.findIndex(it=>!answers[it.id]);if(missing>=0){setIndex(missing);throw {localMessage:'Bạn cần hoàn thành tất cả câu hỏi trước khi nộp bài.'}}const r=await submitDiscAttempt(attempt.id);if(!r?.found)throw {localMessage:'Máy chủ chưa trả kết quả DISC. Vui lòng tải lại.'};setResult(r);setStep(2);setAttempt(null)})
 return <main className="cw-page cw-disc-page">
 <header className="cw-page-title"><h1>DISC Assessment</h1><p>Hoàn thành bài đánh giá DISC để hiểu rõ xu hướng hành vi và phong cách của bạn.</p></header>
 <div className="cw-card cw-stepper" aria-label="Các bước đánh giá">{['Giới thiệu','Trả lời câu hỏi','Kết quả'].map((title,i)=><div key={title} className={'cw-stepper-item '+(i===step?'current':i<step?'done':'')}><span>{i<step?<Check size={16}/>:i+1}</span><strong>{title}</strong>{i!==2&&<i/>}</div>)}</div>
 {loading?<div className="cw-card">Đang tải bài đánh giá và kết quả đã lưu...</div>:<>
 {loadError&&<div role="alert" className="cw-error"><AlertCircle size={20}/><div>{loadError}</div><button className="cw-secondary" onClick={load}>Tải lại</button></div>}
 {error&&<div role="alert" className="cw-error"><AlertCircle size={18}/>{error}</div>}
 {step===0&&test?.questions?.length>0&&<section className="cw-card cw-disc-intro"><div className="cw-disc-intro-icon"><BrainCircuit size={32}/></div><h2>{test.name||'Đánh giá DISC định hướng ngành học'}</h2><p>{test.description||'Khám phá bốn xu hướng hành vi để hỗ trợ lựa chọn ngành học.'}</p><div className="cw-disc-meta"><span><BrainCircuit size={18}/><b>{questions.length}</b> câu hỏi</span><span><Clock3 size={18}/><b>{test.durationMinutes??'—'}</b> phút dự kiến</span><span><ShieldCheck size={18}/> Một lựa chọn mỗi câu</span></div><button className="cw-primary" onClick={start} disabled={busy||!!loadError}>{busy?'Đang mở bài...':'Bắt đầu / tiếp tục làm bài'} <ArrowRight size={17}/></button></section>}
 {step===1&&q&&<section className="cw-card cw-question"><div className="cw-question-top"><strong>Câu hỏi {index+1} / {questions.length}</strong><span>{count}/{questions.length} đã lưu · {progress}%</span></div><div className="cw-progress" role="progressbar" aria-label="Tiến độ trả lời" aria-valuenow={progress} aria-valuemin={0} aria-valuemax={100}><i style={{width:progress+'%'}}/></div><h2>{q.content}</h2><fieldset className="cw-options" disabled={busy}><legend className="cw-sr">Chọn một phương án</legend>{(q.choices||[]).map((choice,i)=><label key={choice.id} className={'cw-option '+(answers[q.id]===choice.id?'selected':'')}><input type="radio" name={'q-'+q.id} checked={answers[q.id]===choice.id} onChange={()=>select(choice)}/><span>{String.fromCharCode(65+i)}. {choice.content}</span></label>)}</fieldset><div className="cw-question-actions"><button className="cw-secondary" disabled={busy||index===0} onClick={()=>{setError('');setIndex(i=>i-1)}}><ArrowLeft size={16}/> Câu trước</button><small>{busy?'Đang lưu...':answers[q.id]?'Đã lưu câu trả lời':'Chọn cách bạn thường phản ứng'}</small>{index===questions.length-1?<button className="cw-primary" disabled={busy||!answers[q.id]} onClick={finish}>Nộp bài <Check size={17}/></button>:<button className="cw-primary" disabled={busy||!answers[q.id]} onClick={next}>Câu tiếp <ArrowRight size={16}/></button>}</div></section>}
 {step===1&&<div className="cw-card cw-disc-result"><div className="cw-result-head"><div><h2>Kết quả DISC của bạn (tạm tính)</h2><p>{count} câu trả lời đã được lưu</p></div>{preview&&<button type="button" className="cw-secondary" aria-expanded={showPreview} onClick={()=>setShowPreview(v=>!v)}>{showPreview?'Ẩn biểu đồ':'Xem biểu đồ'}</button>}</div>{showPreview&&preview?<><ResultChart result={preview}/><p>Phân bố tính từ các phương án đã lưu; có thể thay đổi khi trả lời thêm. Kết quả chính thức do máy chủ tính sau khi nộp bài.</p></>:<div className="cw-result-pending"><BrainCircuit size={24}/><span>{preview?'Bạn có thể xem phân bố tạm tính. Nên hoàn thành bài theo phản ứng tự nhiên.':'Trả lời ít nhất một câu để có dữ liệu tạm tính.'}</span></div>}</div>}
 {step===2&&result&&<section className="cw-card cw-disc-result"><div className="cw-result-head"><div><h2>Kết quả DISC của bạn</h2><p><CheckCircle2 size={15}/> Đã nộp và lưu kết quả</p></div><button className="cw-secondary" disabled={busy||!!loadError} onClick={()=>{setStep(0);setError('')}}><RotateCcw size={16}/> Làm lại</button></div><ResultChart result={result}/><div className="cw-disc-interpret"><strong>Hồ sơ DISC: {result.profileCode||result.primaryType}</strong><p>{result.interpretation||'Kết quả phản ánh xu hướng hành vi tại thời điểm trả lời.'}</p></div><div className="cw-question-actions"><Link className="cw-secondary" to="/candidate/academic">Cập nhật điểm THPT</Link><Link className="cw-primary" to="/candidate/recommendations">Xem gợi ý ngành <ArrowRight size={17}/></Link></div></section>}
 </>}
 <div className="cw-note"><Info size={20}/><div><strong>Không có đáp án đúng hay sai.</strong><p>Trả lời theo hành vi thường ngày. DISC là thông tin tham khảo, không phải tiêu chí loại trừ ngành học.</p></div></div></main>
}
