import { CalendarRange, ClipboardList, Edit3, GraduationCap, Plus, Trash2 } from 'lucide-react'
import { useCallback, useEffect, useState } from 'react'
import AdminPageHeader from '../components/admin/AdminPageHeader'
import AdminStatCard from '../components/admin/AdminStatCard'
import AdminToolbar from '../components/admin/AdminToolbar'
import AdminTable from '../components/admin/AdminTable'
import AdminPagination from '../components/admin/AdminPagination'
import StatusPill from '../components/admin/StatusPill'
import AdminModal from '../components/admin/AdminModal'
import ConfirmDialog from '../components/admin/ConfirmDialog'
import useAdminAsync from '../hooks/useAdminAsync'
import { apiError, createAdmissionPlan, deleteAdmissionPlan, getAdmissionPlans, getManagementMeta, updateAdmissionPlan } from '../services/adminModulesApi'

const emptyForm={admissionYearId:'',majorId:'',programId:'',totalQuota:'',tuitionFee:'',expectedCutoff:'',applicationOpen:true,notes:''}

export default function AdmissionsPage(){
  const [keyword,setKeyword]=useState('');const [page,setPage]=useState(0);const [modal,setModal]=useState(null);const [form,setForm]=useState(emptyForm);const [confirm,setConfirm]=useState(null);const [busy,setBusy]=useState(false);const [actionError,setActionError]=useState('');const [meta,setMeta]=useState({admissionYears:[],majors:[],programs:[]})
  const loader=useCallback(()=>getAdmissionPlans({keyword,page,size:20}),[keyword,page]);const {data,loading,error,reload}=useAdminAsync(loader,[loader]);const pageData=data||{items:[],page:0,totalPages:1,totalElements:0}
  useEffect(()=>{getManagementMeta().then(setMeta).catch(()=>{})},[])
  const openCreate=()=>{setForm({...emptyForm,admissionYearId:meta.admissionYears?.[0]?.id||''});setModal({type:'create'});setActionError('')}
  const openEdit=r=>{setForm({admissionYearId:r.admissionYearId||'',majorId:r.majorId||'',programId:r.programId||'',totalQuota:r.totalQuota??'',tuitionFee:r.tuitionFee??'',expectedCutoff:r.expectedCutoff??'',applicationOpen:r.applicationOpen!==false,notes:r.notes||''});setModal({type:'edit',row:r});setActionError('')}
  const save=async(e)=>{e.preventDefault();setBusy(true);setActionError('');try{const payload={...form,totalQuota:Number(form.totalQuota),tuitionFee:form.tuitionFee===''?null:Number(form.tuitionFee),expectedCutoff:form.expectedCutoff===''?null:Number(form.expectedCutoff),programId:form.programId||null};if(modal.type==='create')await createAdmissionPlan(payload);else await updateAdmissionPlan(modal.row.id,payload);setModal(null);await reload()}catch(err){setActionError(apiError(err))}finally{setBusy(false)}}
  const remove=async()=>{setBusy(true);try{await deleteAdmissionPlan(confirm.id);setConfirm(null);await reload()}catch(err){setActionError(apiError(err));setConfirm(null)}finally{setBusy(false)}}
  const toggleOpen=async(r)=>{setBusy(true);try{await updateAdmissionPlan(r.id,{...r,applicationOpen:!r.applicationOpen});await reload()}catch(err){setActionError(apiError(err))}finally{setBusy(false)}}
  const filteredPrograms=(meta.programs||[]).filter(p=>!form.majorId||String(p.majorId)===String(form.majorId))
  const columns=[
    {key:'major',label:'Ngành / chương trình',render:r=><div className="module-main-cell"><strong>{r.majorName||'—'}</strong><small>{r.majorCode||'—'} · {r.programName||'Chương trình chuẩn'}</small></div>},
    {key:'year',label:'Năm',render:r=>r.admissionYear||'—'},
    {key:'quota',label:'Chỉ tiêu',render:r=>fmt(r.totalQuota)},
    {key:'cutoff',label:'Điểm dự kiến',render:r=>r.expectedCutoff==null?'—':Number(r.expectedCutoff).toFixed(2)},
    {key:'tuition',label:'Học phí',render:r=>r.tuitionFee==null?'—':`${Number(r.tuitionFee).toLocaleString('vi-VN')} ₫`},
    {key:'open',label:'Nhận hồ sơ',render:r=><button className="crud-status-button" onClick={()=>toggleOpen(r)}><StatusPill value={r.applicationOpen?'ACTIVE':'INACTIVE'}/></button>},
    {key:'actions',label:'Thao tác',render:r=><div className="crud-actions"><button onClick={()=>openEdit(r)} title="Sửa"><Edit3 size={15}/></button><button className="danger" onClick={()=>setConfirm(r)} title="Xóa"><Trash2 size={15}/></button></div>},
  ]
  return <div className="module-page">
    <AdminPageHeader title="Quản lý tuyển sinh" description="CRUD kế hoạch tuyển sinh: năm, ngành, chương trình, chỉ tiêu, học phí và điểm dự kiến." actions={<button className="crud-btn primary" onClick={openCreate}><Plus size={16}/> Thêm kế hoạch</button>} />
    <div className="module-stat-grid"><AdminStatCard icon={CalendarRange} label="Năm tuyển sinh" value={(meta.admissionYears||[]).length}/><AdminStatCard icon={GraduationCap} label="Ngành" value={(meta.majors||[]).length} tone="yellow"/><AdminStatCard icon={ClipboardList} label="Tổng kế hoạch" value={pageData.totalElements}/><AdminStatCard icon={ClipboardList} label="Đang nhận hồ sơ" value={pageData.items.filter(x=>x.applicationOpen).length} tone="yellow"/></div>
    {(error||actionError)?<div className="module-error">{error||actionError}</div>:null}
    <AdminToolbar search={keyword} onSearch={v=>{setKeyword(v);setPage(0)}} placeholder="Tìm ngành, mã ngành, năm..." onRefresh={reload} loading={loading}/>
    <AdminTable columns={columns} rows={pageData.items} loading={loading} emptyTitle="Chưa có kế hoạch tuyển sinh" emptyDescription="Thêm kế hoạch mới để bắt đầu quản lý."/><AdminPagination page={pageData.page??page} totalPages={pageData.totalPages} totalElements={pageData.totalElements} onPage={setPage}/>
    <AdminModal open={!!modal} wide title={modal?.type==='create'?'Thêm kế hoạch tuyển sinh':'Cập nhật kế hoạch tuyển sinh'} onClose={()=>setModal(null)} onSubmit={save} loading={busy}>
      <div className="crud-form-grid three">
        <Field label="Năm tuyển sinh *"><select required value={form.admissionYearId} onChange={e=>setForm({...form,admissionYearId:e.target.value})}><option value="">Chọn năm</option>{(meta.admissionYears||[]).map(x=><option key={x.id} value={x.id}>{x.year} - {x.name||x.status}</option>)}</select></Field>
        <Field label="Ngành *"><select required value={form.majorId} onChange={e=>setForm({...form,majorId:e.target.value,programId:''})}><option value="">Chọn ngành</option>{(meta.majors||[]).map(x=><option key={x.id} value={x.id}>{x.code} - {x.name}</option>)}</select></Field>
        <Field label="Chương trình"><select value={form.programId} onChange={e=>setForm({...form,programId:e.target.value})}><option value="">Chương trình chuẩn / không gán</option>{filteredPrograms.map(x=><option key={x.id} value={x.id}>{x.code} - {x.name}</option>)}</select></Field>
        <Field label="Chỉ tiêu *"><input type="number" min="0" required value={form.totalQuota} onChange={e=>setForm({...form,totalQuota:e.target.value})}/></Field>
        <Field label="Học phí"><input type="number" min="0" value={form.tuitionFee} onChange={e=>setForm({...form,tuitionFee:e.target.value})}/></Field>
        <Field label="Điểm dự kiến"><input type="number" min="0" step="0.01" value={form.expectedCutoff} onChange={e=>setForm({...form,expectedCutoff:e.target.value})}/></Field>
        <Field label="Nhận hồ sơ"><select value={String(form.applicationOpen)} onChange={e=>setForm({...form,applicationOpen:e.target.value==='true'})}><option value="true">Đang mở</option><option value="false">Đã đóng</option></select></Field>
        <Field label="Ghi chú" wide><textarea rows="3" value={form.notes} onChange={e=>setForm({...form,notes:e.target.value})}/></Field>
      </div>{actionError?<div className="crud-inline-error">{actionError}</div>:null}
    </AdminModal>
    <ConfirmDialog open={!!confirm} title="Xóa kế hoạch tuyển sinh?" message={`${confirm?.majorName||''} - năm ${confirm?.admissionYear||''}. Các phương thức/tổ hợp gắn với kế hoạch có thể bị xóa cascade theo database.`} confirmLabel="Xóa kế hoạch" onConfirm={remove} onClose={()=>setConfirm(null)} loading={busy}/>
  </div>
}
function Field({label,children,wide=false}){return <label className={`crud-field ${wide?'wide':''}`}><span>{label}</span>{children}</label>}
function fmt(v){return v==null?'—':Number(v).toLocaleString('vi-VN')}
