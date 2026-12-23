import React, {useState} from 'react'
import {Database, GraduationCap, BookOpen, Layers, Download, Info, ChartNoAxesCombined} from 'lucide-react'

const labels={LINEAR_REGRESSION:'Hồi quy tuyến tính',RANDOM_FOREST:'Random Forest',GRADIENT_BOOSTING:'Gradient Boosting'}
const fmt=(v,n=3)=>Number.isFinite(v)?v.toLocaleString('vi-VN',{maximumFractionDigits:n}):'—'
const percent=v=>fmt(v,2)+'%'
function ComparisonChart({task,ranking=false}){
  const field=ranking?'top3':'rmse'
  const baseline=ranking?task.frequencyBaseline:task.meanBaseline
  const entries=[...Object.entries(task.test),['BASELINE',baseline]]
  const max=ranking?100:Math.max(1,...entries.map(([,m])=>Number(m?.[field])||0))
  return <div className="ml46-chart-card"><div className="ml46-chart-heading"><ChartNoAxesCombined size={18}/><strong>{ranking?'Top-3 Accuracy (%) — cao hơn tốt hơn':'RMSE — thấp hơn tốt hơn'}</strong></div><div className="ml46-chart-bars">{entries.map(([key,m])=><div key={key} className={'ml46-compare-row '+(key===task.selected?'chosen':key==='BASELINE'?'baseline':'')}><span>{labels[key]||'Baseline'}</span><div className="ml46-compare-track"><i style={{width:Math.max(0,Math.min(100,(Number(m?.[field])||0)/max*100))+'%'}}/></div><b>{ranking?percent(m?.[field]):fmt(m?.[field])}</b></div>)}</div><p className="ml42-muted">Tập kiểm tra độc lập · {ranking?'Tỷ lệ dự đoán đúng trong 3 kết quả':'Sai số theo thang điểm của bộ dữ liệu'}. Mô hình được chọn dựa trên validation.</p></div>
}
function Compare({task,ranking=false}){
  const base=ranking?task.frequencyBaseline:task.meanBaseline
  return <div className="ml42-table-wrap"><table className="ml42-table"><thead><tr><th>Mô hình</th>{ranking?<><th>Top-1 ↑</th><th>Top-3 ↑</th></>:<><th>MAE ↓</th><th>RMSE ↓</th><th>R² ↑</th></>}<th>Huấn luyện (s)</th></tr></thead><tbody>
    {Object.entries(task.test).map(([name,m])=><tr key={name} className={name===task.selected?'ml42-selected':''}><th>{labels[name]||name}{name===task.selected&&<small>Chọn trên validation</small>}</th>{ranking?<><td>{percent(m.top1)}</td><td>{percent(m.top3)}</td></>:<><td>{fmt(m.mae)}</td><td>{fmt(m.rmse)}</td><td>{fmt(m.r2)}</td></>}<td>{fmt(m.trainSeconds,4)}</td></tr>)}
    <tr><th>{ranking?'Tần suất ngành (baseline)':'Điểm trung bình (baseline)'}</th>{ranking?<><td>{percent(base.top1)}</td><td>{percent(base.top3)}</td></>:<><td>{fmt(base.mae)}</td><td>{fmt(base.rmse)}</td><td>{fmt(base.r2)}</td></>}<td>Không áp dụng</td></tr>
  </tbody></table></div>
}
function Split({task}){return <div className="ml42-split">{[['Huấn luyện','train'],['Validation','validation'],['Kiểm tra','test']].map(([name,key])=><div key={key} className={key} style={{flex:task.splits[key]}}>{name}<b>{fmt(task.splits[key],0)} bản ghi</b></div>)}</div>}
export default function PublicResearch({data}){
  const [view,setView]=useState('grade')
  if(!data||data.kind!=='PUBLIC_RESEARCH_REFERENCE')return null
  const {grade,ranking,school}=data
  function save(){const url=URL.createObjectURL(new Blob([JSON.stringify(data,null,2)],{type:'application/json'}));const a=document.createElement('a');a.href=url;a.download='public-metrics.json';a.click();setTimeout(()=>URL.revokeObjectURL(url),1000)}
  return <section className="ml42-panel public-research">
    <div className="ml42-section-head"><div><h2>Thực nghiệm Machine Learning trên dữ liệu mở</h2><p>Đã huấn luyện từ dữ liệu học tập quan sát được tại UCI; kết quả độc lập với mô hình gợi ý ngành HUBT.</p></div><button className="ml42-btn" onClick={save}><Download size={16}/> Xuất JSON</button></div>
    <div className="ml42-notice"><Info size={19}/><div><strong>Dữ liệu thật, mục tiêu nghiên cứu tham chiếu</strong><p>Không có DISC và nhãn phù hợp ngành HUBT trong các tệp này. Không suy diễn ngành đã học là ngành phù hợp hoặc điểm học kỳ là xác suất trúng tuyển. Hai bộ môn THPT có thể trùng người, không cộng thành tổng số học sinh duy nhất.</p></div></div>
    <div className="public-research-stats">{[[GraduationCap,'Hồ sơ đại học',grade.n],[Layers,'Chương trình đã học',ranking.courseCount],[BookOpen,'Bản ghi Toán',school.math.n],[Database,'Bản ghi Tiếng Bồ Đào Nha',school.portuguese.n]].map(([Icon,label,n])=><div key={label}><span className="ml46-stat-icon"><Icon size={20} strokeWidth={1.8}/></span><b>{fmt(n,0)}</b><span>{label}</span></div>)}</div>
    <p>Nguồn: <a href="https://doi.org/10.24432/C5MC89" target="_blank" rel="noreferrer">UCI — Predict Students' Dropout and Academic Success</a> · <a href="https://doi.org/10.24432/C5TG7T" target="_blank" rel="noreferrer">UCI — Student Performance</a>. Giấy phép CC BY 4.0. scikit-learn {data.sklearnVersion}; seed {data.seed}.</p>
    <div className="ml46-benchmark-tabs" aria-label="Bài toán dữ liệu mở">{[['grade','Điểm học kỳ I'],['ranking','Xếp hạng chương trình'],['school','Kết quả THPT']].map(([key,label])=><button key={key} aria-pressed={view===key} onClick={()=>setView(key)}>{label}</button>)}</div>
    {view==='grade'&&<div className="ml46-benchmark-body"><div className="public-research-block"><h3>Dự báo điểm học kỳ I (0–20)</h3><p>Đầu vào: điểm tuyển sinh, điểm bằng cấp trước đó, mã bằng cấp, phương thức và thứ tự đăng ký, ca học, mã chương trình. Không sử dụng kết quả sau khi nhập học làm đầu vào. Điểm 0 được giữ theo định nghĩa nguồn.</p><Split task={grade}/><ComparisonChart task={grade}/><Compare task={grade}/><p className="ml42-muted">MAE và RMSE có đơn vị điểm trên thang 20. R² thấp cho thấy hạn chế của dự báo chỉ từ dữ liệu trước nhập học.</p></div>
    {data.gradeAblation&&<div className="public-research-block"><h3>Đóng góp của các nhóm đặc trưng (dữ liệu công khai)</h3><p>Cùng mô hình {labels[data.gradeAblation.algorithm]} và cùng tập kiểm tra điểm học kỳ. Đây không phải thí nghiệm THPT + DISC.</p><div className="ml42-table-wrap"><table className="ml42-table"><thead><tr><th>Đầu vào</th><th>MAE ↓</th><th>RMSE ↓</th><th>R² ↑</th></tr></thead><tbody>{Object.entries(data.gradeAblation.test).map(([key,m])=><tr key={key}><th>{({ACADEMIC_GRADES:'Chỉ điểm đầu vào',ENROLLMENT_CONTEXT:'Chỉ thông tin tuyển sinh',COMBINED:'Kết hợp hai nhóm'})[key]}</th><td>{fmt(m.mae)}</td><td>{fmt(m.rmse)}</td><td>{fmt(m.r2)}</td></tr>)}</tbody></table></div></div>}
    {data.gradeExample&&<div className="public-research-block"><h3>Ví dụ một bản ghi kiểm tra thực tế</h3><p>Mã dòng {data.gradeExample.recordId} · {ranking.courseNames[data.gradeExample.courseCode]} · Điểm tuyển sinh {fmt(data.gradeExample.admissionGrade,1)}/200. Điểm học kỳ quan sát: {fmt(data.gradeExample.actual,2)}/20; dự báo từ mô hình được chọn: {fmt(data.gradeExample.prediction,2)}/20.</p></div>}
    </div>}
    {view==='ranking'&&<div className="public-research-block"><h3>Xếp hạng chương trình đã nhập học ({ranking.courseCount} mã)</h3><p>Ba mô hình học các nhãn chỉ báo 0/1 của chương trình thực tế; xếp hạng theo điểm dự đoán. Mã chương trình không phải đặc trưng đầu vào, và không phải nhãn tương thích nghề nghiệp.</p><Split task={ranking}/><ComparisonChart task={ranking} ranking/><Compare task={ranking} ranking/><p className="ml42-muted">Top-3: tỷ lệ hồ sơ có chương trình họ thực sự nhập học nằm trong 3 chương trình dự đoán đầu tiên.</p></div>}
    {view==='school'&&<div className="public-research-block"><h3>Dự báo kết quả học tập trung học</h3><p>G1, G2 là điểm hai kỳ đánh giá trước G3; mô hình thích hợp cho dự báo cuối năm, không phải dự báo hoàn toàn trước khi học.</p><h4>Toán · {school.math.n} bản ghi</h4><ComparisonChart task={school.math}/><Compare task={school.math}/><h4>Tiếng Bồ Đào Nha · {school.portuguese.n} bản ghi</h4><ComparisonChart task={school.portuguese}/><Compare task={school.portuguese}/></div>}
    <p className="ml42-muted">Tất cả bảng dùng tập kiểm tra độc lập. Thuật toán được chọn theo validation, sau đó huấn luyện lại trên tập phát triển; thời gian phụ thuộc máy. Kết quả này không kích hoạt mô hình chính thức trên trang Gợi ý ngành.</p>
  </section>
}
