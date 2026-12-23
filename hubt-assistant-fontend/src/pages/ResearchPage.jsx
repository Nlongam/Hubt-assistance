import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import { Activity, ChartNoAxesCombined, Database, Download, FlaskConical, Layers, Play, RefreshCw, ArrowRight, Info, BookOpen, Calculator, BarChart3, HardDrive, CircleHelp } from 'lucide-react'
import apiClient from '../services/apiClient'
import PublicResearch from './PublicResearch'
import VietnamResearch from './VietnamResearch'
import ResearchProfilePrediction from './ResearchProfilePrediction'
import HubtResearchRecommendationsV54 from './HubtResearchRecommendationsV54'
import './ResearchPage.css'

const names={LINEAR_REGRESSION:'Hồi quy tuyến tính',RANDOM_FOREST:'Random Forest',GRADIENT_BOOSTING:'Gradient Boosting'}
const algorithms=Object.keys(names)
const features={math:'Toán',literature:'Ngữ văn',english:'Tiếng Anh',physics:'Vật lý',chemistry:'Hóa học',d:'DISC D',i:'DISC I',s:'DISC S',c:'DISC C'}
const groups={THPT:'Chỉ điểm THPT',DISC:'Chỉ DISC',THPT_DISC:'THPT + DISC'}
const fmt=(v,n=2)=>v==null||!Number.isFinite(Number(v))?'—':Number(v).toLocaleString('vi-VN',{maximumFractionDigits:n})
const pct=v=>v==null?'—':fmt(v,1)+'%'
const errorMessage=e=>e?.response?.data?.message||'Không kết nối được API nghiên cứu. Kiểm tra backend đang chạy bản V4.3 trở lên.'

function MetricTable({rows,selected,ablation=false}){
  return <div className="ml42-table-wrap"><table className="ml42-table"><thead><tr><th>{ablation?'Nhóm dữ liệu':'Thuật toán'}</th><th>MAE ↓</th><th>RMSE ↓</th><th>R² ↑</th><th>Top-1 ↑</th><th>Top-3 ↑</th>{!ablation&&<th>Huấn luyện (s)</th>}</tr></thead><tbody>
    {Object.entries(rows||{}).map(([key,m])=><tr key={key} className={key===selected?'ml42-selected':''}><th>{ablation?groups[key]:names[key]||key}{key===selected&&<small>Được chọn</small>}</th><td>{fmt(m.mae,3)}</td><td>{fmt(m.rmse,3)}</td><td>{fmt(m.r2,3)}</td><td>{pct(m.top1)}</td><td>{pct(m.top3)}</td>{!ablation&&<td>{fmt(m.trainSeconds,3)}</td>}</tr>)}
  </tbody></table></div>
}
function BarChart({rows,labels}){
  return <div className="ml42-chart">{Object.entries(rows||{}).map(([key,m])=><div className="ml42-chart-row" key={key}><div><span>{labels[key]||key}</span><b>{pct(m.top3)}</b></div><div className="ml42-track"><i style={{width:Math.max(0,Math.min(100,m.top3||0))+'%'}}/></div></div>)}</div>
}
export default function ResearchPage({admin=false}){
  const base='/api/v1/'+(admin?'admin':'candidate')+'/research'
  const [data,setData]=useState(null),[error,setError]=useState(''),[loading,setLoading]=useState(true),[tab,setTab]=useState('demo'),[section,setSection]=useState('public')
  const [predictionMode,setPredictionMode]=useState(admin?'demo':'hubt')
  const [stage,setStage]=useState('test'),[importanceModel,setImportanceModel]=useState('RANDOM_FOREST')
  async function load(){
    setLoading(true);setError('')
    try{const r=await apiClient.get(base+'/summary');setData(r.data.data);setTab(previous=>previous==='real'&&r.data.data.real?'real':'demo')}
    catch(e){setError(errorMessage(e))}finally{setLoading(false)}
  }
  useEffect(()=>{load()},[base])
  const sections=[['public','Dữ liệu mở',BookOpen],['models','So sánh mô hình',BarChart3],['ingestion','Xử lý dữ liệu',HardDrive],['predict','Chạy dự báo',Calculator]]
  const dataset=data?.[tab]||data?.demo
  const real=tab==='real'&&!!data?.real
  const total=dataset?.candidateCount||0, count=dataset?.majorCodes?.length||0
  function exportMetrics(){
    const url=URL.createObjectURL(new Blob([JSON.stringify(dataset,null,2)],{type:'application/json'}))
    const a=document.createElement('a');a.href=url;a.download=real?'metrics-real.json':'metrics-demo.json';a.click();setTimeout(()=>URL.revokeObjectURL(url),1000)
  }
  return <main className="ml42-page">
    <header className="ml42-head ml46-head"><div className="ml46-title-icon"><FlaskConical size={28} strokeWidth={1.7}/></div><div><h1>Nghiên cứu Machine Learning</h1><p>Khảo sát dữ liệu, đánh giá thuật toán và thử nghiệm dự báo ngành học.</p></div><button type="button" className="ml42-btn" onClick={load} disabled={loading}><RefreshCw size={17} className={loading?'ml46-spin':''}/> {loading?'Đang tải':'Tải lại'}</button></header>
    {error&&<div role="alert" className="ml42-warning">{error}</div>}
    {loading?<section className="ml42-panel ml46-loading"><RefreshCw size={22} className="ml46-spin"/> Đang tải kết quả từ backend…</section>:data?<div className="ml42-stack">
      <section className="ml42-status"><div className="ml42-status-icon"><Activity size={24}/></div><div><h2>Mô hình đang dùng ở trang gợi ý ngành</h2><strong>{data.production?.status==='MODEL_LOADED'?names[data.production.name]||data.production.name:'Phương pháp trọng số học lực + DISC + sở thích (nếu có)'}</strong><p>{data.production?.status==='MODEL_LOADED'?'Mô hình có nhãn thực đã được nạp vào backend, phiên bản '+data.production.version+'.':'Chưa nạp mô hình có nhãn thực. Các thí nghiệm bên dưới độc lập với gợi ý ngành chính thức.'}</p></div><span className="ml42-status-tag">{data.production?.status==='MODEL_LOADED'?'Đã nạp ML':'Baseline'}</span></section>
      <nav className="ml46-nav" aria-label="Các khu vực nghiên cứu">{sections.map(([key,label,Icon])=><button type="button" key={key} aria-pressed={section===key} onClick={()=>setSection(key)}><Icon size={18} strokeWidth={1.8}/><span>{label}</span></button>)}</nav>
      <div className="ml46-section" key={section}>
      {section==='public'&&<VietnamResearch/>}
      {section==='public'&&(data.publicResearch?.kind==='PUBLIC_RESEARCH_REFERENCE'?<PublicResearch data={data.publicResearch}/>:<section className="ml42-panel">Chưa có kết quả dữ liệu mở trên backend. Kiểm tra bản cập nhật V4.3.</section>)}
      {section==='models'&&(dataset?<>
      <div className="ml42-toolbar"><div className="ml42-tabs"><button aria-pressed={!real} onClick={()=>setTab('demo')}>Thực nghiệm mô phỏng</button><button aria-pressed={real} onClick={()=>setTab('real')} disabled={!data.real}>Dữ liệu có nhãn thực</button></div><button className="ml42-btn" onClick={exportMetrics}><Download size={16}/> Xuất kết quả JSON</button></div>
      <div className="ml42-notice"><Info size={20}/><div>{real?<><strong>Bộ dữ liệu được khai báo có nhãn thực</strong><p>{data.activeMatch?'Kết quả khớp phiên bản mô hình đang hoạt động.':'Kết quả chưa khớp với mô hình đang chạy; kiểm tra artifact trước khi triển khai.'}</p></>:<><strong>Dữ liệu mô phỏng — không phải khảo sát thật tại HUBT</strong><p>Điểm mục tiêu do công thức tổng hợp tạo ra. Các số liệu bên dưới được tính từ quá trình huấn luyện, chỉ minh chứng quy trình, không chứng minh độ chính xác trong tuyển sinh thật.</p></>}</div></div>
      {data.warning&&<div role="alert" className="ml42-warning">{data.warning}</div>}
      <div className="ml42-stats">{[[Database,'Hồ sơ',total],[Layers,'Cặp hồ sơ – ngành',total*count],[FlaskConical,'Đặc trưng',9],[ChartNoAxesCombined,'Thuật toán',3]].map(([Icon,label,value])=><div className="ml42-panel ml42-stat" key={label}><Icon size={22}/><span>{label}</span><strong>{fmt(value,0)}</strong></div>)}</div>
      <section className="ml42-panel"><div className="ml42-section-head"><div><h2>Quy trình thực nghiệm</h2><p>Chia theo hồ sơ thí sinh, không chia ngẫu nhiên từng cặp hồ sơ – ngành.</p></div></div><div className="ml42-flow">{['Điểm THPT + DISC','Tiền xử lý & chuẩn hóa','Huấn luyện 3 mô hình','Đánh giá & chọn mô hình','Xếp hạng Top-N'].map((s,i)=><div key={s}><span>{s}</span>{i<4&&<ArrowRight size={18}/>}</div>)}</div><div className="ml42-split">{[['Huấn luyện',dataset.splits?.train,'train'],['Validation',dataset.splits?.validation,'validation'],['Kiểm tra',dataset.splits?.test,'test']].map(([label,n,k])=><div key={k} className={k} style={{flex:Number(n)||1}}>{label}<b>{fmt(n,0)} hồ sơ</b></div>)}</div><p className="ml42-muted">Chọn theo Top-3, Top-1 rồi MAE trên validation; huấn luyện lại trên tập phát triển và đánh giá trên test độc lập.</p></section>
      <section className="ml42-panel"><div className="ml42-section-head"><div><h2>So sánh ba mô hình</h2><p>Mô hình được chọn: <strong>{names[dataset.selected]||dataset.selected}</strong> · scikit-learn {dataset.sklearnVersion}</p></div><div className="ml42-tabs"><button aria-pressed={stage==='test'} onClick={()=>setStage('test')}>Test</button><button aria-pressed={stage==='validation'} onClick={()=>setStage('validation')}>Validation</button></div></div><MetricTable rows={dataset[stage]} selected={dataset.selected}/><div className="ml42-chart-title">Top-3 Accuracy (%) — {stage==='test'?'tập kiểm tra':'tập validation'}</div><BarChart rows={dataset[stage]} labels={names}/><p className="ml42-muted">Top-3 là tỷ lệ hồ sơ có ít nhất một ngành đạt nhãn phù hợp cao nhất nằm trong ba kết quả đầu; không phải xác suất trúng tuyển.</p></section>
      {dataset.featureImportance?.[importanceModel]&&<section className="ml42-panel"><div className="ml42-section-head"><div><h2>Mức độ quan trọng của đặc trưng</h2><p>Trung bình mức giảm độ bất thuần qua các cây và các ngành.</p></div><div className="ml42-tabs">{['RANDOM_FOREST','GRADIENT_BOOSTING'].filter(k=>dataset.featureImportance[k]).map(k=><button key={k} aria-pressed={importanceModel===k} onClick={()=>setImportanceModel(k)}>{names[k]}</button>)}</div></div><div className="ml42-chart">{Object.entries(dataset.featureImportance[importanceModel]).sort((a,b)=>b[1]-a[1]).map(([key,v])=><div className="ml42-chart-row" key={key}><div><span>{features[key]||key}</span><b>{pct(v*100)}</b></div><div className="ml42-track"><i style={{width:Math.max(0,Math.min(100,v*100))+'%'}}/></div></div>)}</div><p className="ml42-muted">Đây là chỉ số nội tại của mô hình cây, không xác lập quan hệ nhân quả. Các biến cùng nhóm có thể tương quan.</p></section>}
      <section className="ml42-panel"><h2>Đóng góp của điểm THPT và DISC</h2><p>So sánh cùng thuật toán được chọn trên cùng tập kiểm tra.</p><MetricTable rows={dataset.ablation} ablation/><BarChart rows={dataset.ablation} labels={groups}/></section>
      </>:<section className="ml42-panel">Chưa có kết quả huấn luyện mô hình.</section>)}
      {section==='ingestion'&&(data.ingestion?<section className="ml42-panel"><div className="ml42-section-head"><div><h2>Kiểm thử xử lý dữ liệu theo lô</h2><p>Benchmark CSV mô phỏng, chạy một máy, không dùng hồ sơ cá nhân.</p></div><Database size={25}/></div><div className="ml42-ingestion">{[['Số bản ghi',fmt(data.ingestion.rows,0)],['Kích thước lô',fmt(data.ingestion.chunkSize,0)],['Số lô đã đọc',fmt(data.ingestion.batches,0)],['Bản ghi hợp lệ',fmt(data.ingestion.validRows,0)],['Bản ghi lỗi',fmt(data.ingestion.invalidRows,0)],['Dung lượng CSV',fmt(data.ingestion.bytes/1e6,2)+' MB'],['Thời gian ghi',fmt(data.ingestion.writeSeconds,3)+' s'],['Thời gian đọc + kiểm tra',fmt(data.ingestion.readSeconds,3)+' s']].map(([k,v])=><div key={k}><span>{k}</span><b>{v}</b></div>)}</div><p className="ml42-muted">Đo trên môi trường đóng gói; thời gian thay đổi theo máy. Đây là kiểm thử khả năng xử lý theo lô, không phải triển khai Big Data phân tán.</p></section>:<section className="ml42-panel">Chưa có kết quả kiểm thử xử lý dữ liệu.</section>)}
      {section==='predict'&&<>{!admin&&<div className="ad54-choices" aria-label="Chọn loại kết quả"><button type="button" className="ml42-btn" aria-pressed={predictionMode==='hubt'} onClick={()=>setPredictionMode('hubt')}>Gợi ý HUBT theo hồ sơ</button><button type="button" className="ml42-btn" aria-pressed={predictionMode==='demo'} onClick={()=>setPredictionMode('demo')}>Thí nghiệm ML mô phỏng</button></div>}{!admin&&predictionMode==='hubt'?<HubtResearchRecommendationsV54/>:<><div className="ml42-notice"><Info size={18}/><div><strong>Thí nghiệm với dữ liệu tổng hợp, không phải danh mục tuyển sinh HUBT</strong><p>Mô hình chỉ có các nhãn DEMO đã huấn luyện. Kết quả không thể thay thế xếp hạng 26 ngành HUBT hoặc dự báo trúng tuyển.</p></div></div><ResearchProfilePrediction admin={admin}/></>}</>}
      </div>
      {!admin&&<Link className="ml42-return" to="/candidate/recommendations">Quay lại gợi ý ngành cá nhân <ArrowRight size={16}/></Link>}
    </div>:!error?<section className="ml42-panel">Chưa nhận được kết quả nghiên cứu.</section>:null}
  </main>
}
