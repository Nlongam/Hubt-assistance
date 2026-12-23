import React,{useEffect,useState} from 'react'
import './VietnamResearch.css'
const targets={GPA:{title:'Kết quả học tập (nhóm GPA)',labels:['Yếu','Trung bình','Khá','Giỏi','Xuất sắc'],counts:[73,109,1189,692,107]},TrainingCurriculum:{title:'Mức phù hợp chương trình đào tạo (tự đánh giá)',labels:['Không phù hợp','Ít','Trung bình','Khá','Rất phù hợp'],counts:[12,45,465,779,869]}}
const modelNames={LINEAR_REGRESSION:'Hồi quy tuyến tính',RANDOM_FOREST:'Random Forest',GRADIENT_BOOSTING:'Gradient Boosting',BASELINE:'Baseline (trung bình)'}
const number=(v,d=0)=>Number.isFinite(v)?v.toLocaleString('vi-VN',{maximumFractionDigits:d}):'—'
export default function VietnamResearch(){
 const [metrics,setMetrics]=useState(null),[loading,setLoading]=useState(true),[target,setTarget]=useState('GPA')
 const load=()=>{setLoading(true);fetch(import.meta.env.BASE_URL+'research/vnu-metrics.json',{cache:'no-store'}).then(r=>{if(!r.ok)throw Error('Not available');return r.json()}).then(j=>{setMetrics(j.kind==='VNU_REFERENCE_REAL_LABELS'&&j.rows===2170&&j.tasks?.GPA&&j.tasks?.TrainingCurriculum?j:null)}).catch(()=>setMetrics(null)).finally(()=>setLoading(false))}
 useEffect(load,[])
 const item=targets[target],task=metrics?.tasks?.[target]
 return <section className="vnu50-panel" aria-label="Nghiên cứu dữ liệu Việt Nam">
 <header className="vnu50-head"><div><p className="vnu50-kicker">DỮ LIỆU THAM CHIẾU VIỆT NAM</p><h2>Trường Đại học Giáo dục, ĐHQG Hà Nội</h2><p>Khảo sát từ tháng 3–6/2023 · Công bố dữ liệu năm 2024, bài báo năm 2025.</p></div><span className={'vnu50-tag '+(metrics?'ready':'')}>{loading?'Đang kiểm tra':metrics?'Đã huấn luyện VNU':'Đã xác minh nguồn'}</span></header>
 <div className="vnu50-stats">{[['2.170','Người trả lời'],['2','Nhãn khảo sát'],['3','Mô hình so sánh'],['11','Đặc trưng dự kiến']].map(([v,k])=><div key={k}><b>{v}</b><span>{k}</span></div>)}</div>
 <div className="vnu50-links"><a href="https://doi.org/10.17632/23ppcdbmhc.1" target="_blank" rel="noreferrer">Bộ dữ liệu gốc (CC BY 4.0) ↗</a><a href="https://doi.org/10.1016/j.dib.2025.111438" target="_blank" rel="noreferrer">Bài báo khoa học ↗</a></div>
 <div className="vnu50-note"><strong>Phạm vi nhãn</strong><p>Nhãn GPA theo nhóm và mức phù hợp chương trình do sinh viên tự đánh giá. Không có điểm THPT, DISC hoặc nhãn phù hợp từng ngành HUBT. Không thay đổi thuật toán tư vấn tuyển sinh.</p></div>
 <div className="vnu50-tabs">{Object.entries(targets).map(([k,v])=><button type="button" key={k} aria-pressed={k===target} onClick={()=>setTarget(k)}>{v.title}</button>)}</div>
 <h3>Phân bố nhãn theo số liệu công bố</h3><div className="vnu50-bars">{item.counts.map((n,i)=><div key={i}><span>{item.labels[i]}</span><div className="vnu50-track"><i style={{width:n/2170*100+'%'}}/></div><b>{number(n)} · {number(n/2170*100,1)}%</b></div>)}</div>
 <div className="vnu50-results"><div className="vnu50-head"><h3>Đánh giá 3 mô hình trên dữ liệu gốc</h3><button type="button" className="vnu50-refresh" onClick={load}>Tải lại kết quả</button></div>
 {task?<><p>Chia theo hồ sơ: train {number(task.splits.train)}, validation {number(task.splits.validation)}, test {number(task.splits.test)}. Mô hình chọn theo RMSE validation: <strong>{modelNames[task.selected]}</strong>.</p><div className="vnu50-table"><table><thead><tr><th>Mô hình</th><th>MAE ↓</th><th>RMSE ↓</th><th>R² ↑</th><th>Accuracy ↑</th><th>Macro-F1 ↑</th><th>Giây</th></tr></thead><tbody>{Object.entries(task.test).map(([k,v])=><tr key={k} className={k===task.selected?'chosen':''}><th scope="row">{modelNames[k]||k}</th><td>{number(v.mae,3)}</td><td>{number(v.rmse,3)}</td><td>{number(v.r2,3)}</td><td>{number(v.accuracy,2)}%</td><td>{number(v.macroF1,2)}%</td><td>{number(v.trainSeconds,3)}</td></tr>)}</tbody></table></div><p>Thang mã nhãn 1–5; không phải điểm GPA liên tục hoặc xác suất phù hợp ngành. <a href={import.meta.env.BASE_URL+'research/vnu-metrics.json'} download>Xuất JSON</a></p></>:<p>Chưa có kết quả huấn luyện được xác minh từ Excel gốc. Chạy <code>CHAY_ML_VNU_V50.cmd</code> rồi tải lại. Các số liệu phân bố bên trên lấy từ bài báo; không phải chỉ số dự báo.</p>}
 </div></section>
}
