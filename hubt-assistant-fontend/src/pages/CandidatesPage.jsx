import { BookOpenCheck, BrainCircuit, Edit3, HeartHandshake, LockKeyhole, Plus, Trash2, UserRound } from 'lucide-react'
import { useCallback, useMemo, useState } from 'react'
import AdminPageHeader from '../components/admin/AdminPageHeader'
import AdminStatCard from '../components/admin/AdminStatCard'
import AdminToolbar from '../components/admin/AdminToolbar'
import AdminTable from '../components/admin/AdminTable'
import AdminPagination from '../components/admin/AdminPagination'
import StatusPill from '../components/admin/StatusPill'
import AdminModal from '../components/admin/AdminModal'
import ConfirmDialog from '../components/admin/ConfirmDialog'
import useAdminAsync from '../hooks/useAdminAsync'
import { apiError, createAdminCandidate, deleteAdminCandidate, getAdminCandidates, updateAdminCandidate, updateAdminUserStatus } from '../services/adminModulesApi'

const emptyForm = { fullName:'', email:'', phone:'', password:'', accountStatus:'ACTIVE', identityNumber:'', schoolName:'', provinceCode:'', districtCode:'', graduationYear:'', educationLevel:'', careerGoal:'', preferredStudyLocation:'' }

export default function CandidatesPage() {
  const [keyword,setKeyword]=useState(''); const [status,setStatus]=useState(''); const [page,setPage]=useState(0)
  const [modal,setModal]=useState(null); const [form,setForm]=useState(emptyForm); const [confirm,setConfirm]=useState(null); const [busy,setBusy]=useState(false); const [actionError,setActionError]=useState('')
  const loader=useCallback(()=>getAdminCandidates({keyword,status,page,size:20}),[keyword,status,page])
  const {data,loading,error,reload}=useAdminAsync(loader,[loader])
  const pageData=data?.pageData || {items:[],page:0,totalPages:1,totalElements:0}
  const stats=useMemo(()=>({ interests:pageData.items.reduce((s,x)=>s+Number(x.interestCount||0),0), complete:pageData.items.filter(x=>Number(x.profileCompletionPercent||0)>=80).length }),[pageData.items])

  const openCreate=()=>{setForm(emptyForm);setModal({type:'create'});setActionError('')}
  const openEdit=(row)=>{setForm({...emptyForm,...row,password:'',graduationYear:row.graduationYear ?? ''});setModal({type:'edit',row});setActionError('')}
  const save=async(e)=>{e.preventDefault();setBusy(true);setActionError('');try{const payload={...form};if(!payload.password)delete payload.password;if(payload.graduationYear==='')payload.graduationYear=null;if(modal.type==='create')await createAdminCandidate(payload);else await updateAdminCandidate(modal.row.id,payload);setModal(null);await reload()}catch(err){setActionError(apiError(err))}finally{setBusy(false)}}
  const lock=async(row)=>{setBusy(true);try{await updateAdminUserStatus(row.id,row.accountStatus==='ACTIVE'?'LOCKED':'ACTIVE');await reload()}catch(err){setActionError(apiError(err))}finally{setBusy(false)}}
  const remove=async()=>{setBusy(true);try{await deleteAdminCandidate(confirm.id);setConfirm(null);await reload()}catch(err){setActionError(apiError(err));setConfirm(null)}finally{setBusy(false)}}

  const columns=[
    {key:'candidate',label:'Thí sinh',render:r=><div className="module-person"><span>{initials(r.fullName||r.email)}</span><div><strong>{r.fullName||r.candidateCode||'Thí sinh'}</strong><small>{r.candidateCode ? `${r.candidateCode} · ` : ''}{r.email||'—'}</small></div></div>},
    {key:'school',label:'Trường THPT',render:r=>r.schoolName||'—'},
    {key:'graduation',label:'Năm TN',render:r=>r.graduationYear||'—'},
    {key:'completion',label:'Hoàn thiện hồ sơ',render:r=><Completion value={r.profileCompletionPercent}/>},
    {key:'status',label:'Trạng thái',render:r=><StatusPill value={r.accountStatus||'ACTIVE'}/>},
    {key:'actions',label:'Thao tác',render:r=><div className="crud-actions"><button title="Sửa hồ sơ" onClick={()=>openEdit(r)}><Edit3 size={15}/></button><button title={r.accountStatus==='ACTIVE'?'Khóa':'Mở khóa'} onClick={()=>lock(r)}><LockKeyhole size={15}/></button><button className="danger" title="Xóa" onClick={()=>setConfirm(r)}><Trash2 size={15}/></button></div>},
  ]

  return <div className="module-page">
    <AdminPageHeader title="Quản lý thí sinh" description="CRUD hồ sơ thí sinh, khóa tài khoản và cập nhật dữ liệu cá nhân hóa." actions={<button className="crud-btn primary" onClick={openCreate}><Plus size={16}/> Thêm thí sinh</button>} />
    <div className="module-stat-grid">
      <AdminStatCard icon={UserRound} label="Hồ sơ thí sinh" value={pageData.totalElements} note="candidate_profiles"/>
      <AdminStatCard icon={HeartHandshake} label="Sở thích" value={stats.interests} note="Trang hiện tại" tone="yellow"/>
      <AdminStatCard icon={BookOpenCheck} label="Hồ sơ ≥ 80%" value={stats.complete} note="Mức hoàn thiện"/>
      <AdminStatCard icon={BrainCircuit} label="Cá nhân hóa" value="DISC" note="Nguồn cho matching engine" tone="yellow"/>
    </div>
    {(error||actionError)?<div className="module-error">{error||actionError}</div>:null}
    <AdminToolbar search={keyword} onSearch={v=>{setKeyword(v);setPage(0)}} placeholder="Tìm mã thí sinh, tên, email..." onRefresh={reload} loading={loading}><select value={status} onChange={e=>{setStatus(e.target.value);setPage(0)}}><option value="">Tất cả trạng thái</option><option value="ACTIVE">Hoạt động</option><option value="LOCKED">Đã khóa</option><option value="SUSPENDED">Tạm ngưng</option></select></AdminToolbar>
    <AdminTable columns={columns} rows={pageData.items} loading={loading} emptyTitle="Không có thí sinh phù hợp" emptyDescription="Thử điều chỉnh bộ lọc."/>
    <AdminPagination page={pageData.page??page} totalPages={pageData.totalPages} totalElements={pageData.totalElements} onPage={setPage}/>

    <AdminModal open={!!modal} wide title={modal?.type==='create'?'Thêm thí sinh':'Cập nhật hồ sơ thí sinh'} subtitle="Thông tin tài khoản + candidate_profiles" onClose={()=>setModal(null)} onSubmit={save} loading={busy}>
      <div className="crud-form-grid three">
        <Field label="Họ tên *"><input required value={form.fullName} onChange={e=>setForm({...form,fullName:e.target.value})}/></Field>
        <Field label="Email *"><input type="email" required value={form.email} onChange={e=>setForm({...form,email:e.target.value})}/></Field>
        <Field label="Điện thoại"><input value={form.phone||''} onChange={e=>setForm({...form,phone:e.target.value})}/></Field>
        <Field label={modal?.type==='create'?'Mật khẩu *':'Mật khẩu mới'}><input type="password" required={modal?.type==='create'} value={form.password||''} onChange={e=>setForm({...form,password:e.target.value})}/></Field>
        <Field label="CCCD / định danh"><input value={form.identityNumber||''} onChange={e=>setForm({...form,identityNumber:e.target.value})}/></Field>
        <Field label="Trường THPT"><input value={form.schoolName||''} onChange={e=>setForm({...form,schoolName:e.target.value})}/></Field>
        <Field label="Tỉnh / mã tỉnh"><input value={form.provinceCode||''} onChange={e=>setForm({...form,provinceCode:e.target.value})}/></Field>
        <Field label="Quận huyện / mã"><input value={form.districtCode||''} onChange={e=>setForm({...form,districtCode:e.target.value})}/></Field>
        <Field label="Năm tốt nghiệp"><input type="number" min="1990" max="2100" value={form.graduationYear??''} onChange={e=>setForm({...form,graduationYear:e.target.value})}/></Field>
        <Field label="Trình độ / hệ"><input value={form.educationLevel||''} onChange={e=>setForm({...form,educationLevel:e.target.value})}/></Field>
        <Field label="Địa điểm học mong muốn"><input value={form.preferredStudyLocation||''} onChange={e=>setForm({...form,preferredStudyLocation:e.target.value})}/></Field>
        <Field label="Trạng thái"><select value={form.accountStatus||'ACTIVE'} onChange={e=>setForm({...form,accountStatus:e.target.value})}><option value="ACTIVE">ACTIVE</option><option value="LOCKED">LOCKED</option><option value="SUSPENDED">SUSPENDED</option></select></Field>
        <Field label="Mục tiêu nghề nghiệp" wide><textarea rows="3" value={form.careerGoal||''} onChange={e=>setForm({...form,careerGoal:e.target.value})}/></Field>
      </div>
      {actionError?<div className="crud-inline-error">{actionError}</div>:null}
    </AdminModal>
    <ConfirmDialog open={!!confirm} title="Xóa thí sinh?" message={`Tài khoản ${confirm?.email||''} sẽ được soft-delete; dữ liệu nghiệp vụ vẫn giữ trong DB để bảo toàn lịch sử.`} confirmLabel="Xóa thí sinh" onConfirm={remove} onClose={()=>setConfirm(null)} loading={busy}/>
  </div>
}

function Field({label,children,wide=false}){return <label className={`crud-field ${wide?'wide':''}`}><span>{label}</span>{children}</label>}
function Completion({value}){const n=Math.max(0,Math.min(100,Number(value||0)));return <div className="completion-cell"><div><i style={{width:`${n}%`}}/></div><span>{n.toFixed(n%1?1:0)}%</span></div>}
function initials(v){return String(v||'TS').split(/\s|@/).filter(Boolean).slice(0,2).map(x=>x[0]).join('').toUpperCase()}
