import { Edit3, LockKeyhole, Plus, ShieldCheck, Trash2, UnlockKeyhole, UserCheck, UserRoundCog, UsersRound } from 'lucide-react'
import { useCallback, useEffect, useMemo, useState } from 'react'
import AdminPageHeader from '../components/admin/AdminPageHeader'
import AdminStatCard from '../components/admin/AdminStatCard'
import AdminToolbar from '../components/admin/AdminToolbar'
import AdminTable from '../components/admin/AdminTable'
import AdminPagination from '../components/admin/AdminPagination'
import StatusPill from '../components/admin/StatusPill'
import AdminModal from '../components/admin/AdminModal'
import ConfirmDialog from '../components/admin/ConfirmDialog'
import useAdminAsync from '../hooks/useAdminAsync'
import { apiError, createAdminUser, deleteAdminUser, getAdminUsers, getManagementMeta, updateAdminUser, updateAdminUserStatus } from '../services/adminModulesApi'

const emptyForm = { fullName:'', email:'', phone:'', password:'', accountStatus:'ACTIVE', roles:['CANDIDATE'] }

export default function UsersPage() {
  const [keyword, setKeyword] = useState('')
  const [status, setStatus] = useState('')
  const [page, setPage] = useState(0)
  const [modal, setModal] = useState(null)
  const [form, setForm] = useState(emptyForm)
  const [confirm, setConfirm] = useState(null)
  const [busy, setBusy] = useState(false)
  const [actionError, setActionError] = useState('')
  const [roles, setRoles] = useState([])

  const loader = useCallback(() => getAdminUsers({ keyword, status, page, size:20 }), [keyword, status, page])
  const { data, loading, error, reload } = useAdminAsync(loader, [loader])
  const pageData = data?.pageData || { items:[], page:0, totalPages:1, totalElements:0 }

  useEffect(() => { getManagementMeta().then((x)=>setRoles(x?.roles || [])).catch(()=>setRoles([])) }, [])

  const stats = useMemo(() => ({
    active: pageData.items.filter(x => x.accountStatus === 'ACTIVE').length,
    locked: pageData.items.filter(x => ['LOCKED','SUSPENDED'].includes(x.accountStatus)).length,
  }), [pageData.items])

  const openCreate = () => { setForm(emptyForm); setModal({ type:'create' }); setActionError('') }
  const openEdit = (row) => {
    setForm({ fullName:row.fullName || '', email:row.email || '', phone:row.phone || '', password:'', accountStatus:row.accountStatus || 'ACTIVE', roles:Array.isArray(row.roles) ? row.roles : [] })
    setModal({ type:'edit', row }); setActionError('')
  }

  const save = async (e) => {
    e.preventDefault(); setBusy(true); setActionError('')
    try {
      const payload = { ...form, roles:form.roles }
      if (!payload.password) delete payload.password
      if (modal?.type === 'create') await createAdminUser(payload)
      else await updateAdminUser(modal.row.id, payload)
      setModal(null); await reload()
    } catch (err) { setActionError(apiError(err)) } finally { setBusy(false) }
  }

  const toggleStatus = async (row) => {
    setBusy(true); setActionError('')
    try { await updateAdminUserStatus(row.id, row.accountStatus === 'ACTIVE' ? 'LOCKED' : 'ACTIVE'); await reload() }
    catch (err) { setActionError(apiError(err)) } finally { setBusy(false) }
  }

  const remove = async () => {
    setBusy(true); setActionError('')
    try { await deleteAdminUser(confirm.id); setConfirm(null); await reload() }
    catch (err) { setActionError(apiError(err)); setConfirm(null) } finally { setBusy(false) }
  }

  const columns = [
    { key:'user', label:'Người dùng', render:(row)=><div className="module-person"><span>{initials(row.fullName || row.email)}</span><div><strong>{row.fullName || 'Chưa cập nhật'}</strong><small>{row.email}</small></div></div> },
    { key:'phone', label:'Điện thoại', render:(row)=>row.phone || '—' },
    { key:'roles', label:'Vai trò', render:(row)=><div className="module-role-list">{(row.roles || []).map(x=><span key={x}>{String(x).replace(/^ROLE_/,'')}</span>)}</div> },
    { key:'status', label:'Trạng thái', render:(row)=><StatusPill value={row.accountStatus} /> },
    { key:'lastLogin', label:'Đăng nhập gần nhất', render:(row)=>formatDate(row.lastLoginAt) },
    { key:'actions', label:'Thao tác', render:(row)=><div className="crud-actions"><button title="Sửa" onClick={()=>openEdit(row)}><Edit3 size={15}/></button><button title={row.accountStatus === 'ACTIVE' ? 'Khóa' : 'Mở khóa'} onClick={()=>toggleStatus(row)}>{row.accountStatus === 'ACTIVE' ? <LockKeyhole size={15}/> : <UnlockKeyhole size={15}/>}</button><button className="danger" title="Xóa" onClick={()=>setConfirm(row)}><Trash2 size={15}/></button></div> },
  ]

  return <div className="module-page">
    <AdminPageHeader title="Quản lý người dùng" description="CRUD tài khoản, phân quyền và trạng thái người dùng trên backend thật." actions={<button className="crud-btn primary" onClick={openCreate}><Plus size={16}/> Thêm người dùng</button>} />
    <div className="module-stat-grid">
      <AdminStatCard icon={UsersRound} label="Tổng người dùng" value={pageData.totalElements} note="users" />
      <AdminStatCard icon={UserCheck} label="Đang hoạt động" value={stats.active} note="Trang hiện tại" />
      <AdminStatCard icon={ShieldCheck} label="Đang khóa / tạm ngưng" value={stats.locked} note="Trang hiện tại" tone="yellow" />
      <AdminStatCard icon={UserRoundCog} label="Phân quyền" value="RBAC" note="roles + user_roles" tone="yellow" />
    </div>
    {(error || actionError) ? <div className="module-error">{error || actionError}</div> : null}
    <AdminToolbar search={keyword} onSearch={(v)=>{setKeyword(v);setPage(0)}} placeholder="Tìm theo tên, email, điện thoại..." onRefresh={reload} loading={loading}>
      <select value={status} onChange={(e)=>{setStatus(e.target.value);setPage(0)}}><option value="">Tất cả trạng thái</option><option value="ACTIVE">Hoạt động</option><option value="PENDING">Chờ xử lý</option><option value="LOCKED">Đã khóa</option><option value="SUSPENDED">Tạm ngưng</option></select>
    </AdminToolbar>
    <AdminTable columns={columns} rows={pageData.items} loading={loading} emptyTitle="Không tìm thấy người dùng" emptyDescription="Thử đổi từ khóa hoặc bộ lọc." />
    <AdminPagination page={pageData.page ?? page} totalPages={pageData.totalPages} totalElements={pageData.totalElements} onPage={setPage} />

    <AdminModal open={!!modal} title={modal?.type === 'create' ? 'Thêm người dùng' : 'Cập nhật người dùng'} subtitle="Dữ liệu được lưu trực tiếp vào PostgreSQL qua Spring Boot API." onClose={()=>setModal(null)} onSubmit={save} loading={busy}>
      <div className="crud-form-grid">
        <Field label="Họ và tên *"><input required value={form.fullName} onChange={e=>setForm({...form, fullName:e.target.value})}/></Field>
        <Field label="Email *"><input type="email" required value={form.email} onChange={e=>setForm({...form, email:e.target.value})}/></Field>
        <Field label="Điện thoại"><input value={form.phone} onChange={e=>setForm({...form, phone:e.target.value})}/></Field>
        <Field label={modal?.type === 'create' ? 'Mật khẩu *' : 'Mật khẩu mới'}><input type="password" required={modal?.type === 'create'} value={form.password} onChange={e=>setForm({...form, password:e.target.value})} placeholder={modal?.type === 'edit' ? 'Để trống nếu không đổi' : ''}/></Field>
        <Field label="Trạng thái"><select value={form.accountStatus} onChange={e=>setForm({...form, accountStatus:e.target.value})}><option value="ACTIVE">ACTIVE</option><option value="PENDING">PENDING</option><option value="LOCKED">LOCKED</option><option value="SUSPENDED">SUSPENDED</option></select></Field>
        <Field label="Vai trò" wide><div className="crud-role-grid">{roles.map(role=><label key={role.code}><input type="checkbox" checked={form.roles.includes(role.code)} onChange={()=>setForm({...form, roles:toggle(form.roles, role.code)})}/><span>{role.name || role.code}<small>{role.code}</small></span></label>)}</div></Field>
      </div>
      {actionError ? <div className="crud-inline-error">{actionError}</div> : null}
    </AdminModal>
    <ConfirmDialog open={!!confirm} title="Xóa người dùng?" message={`Tài khoản ${confirm?.email || ''} sẽ được soft-delete và vô hiệu hóa vai trò. SYSTEM_ADMIN được backend bảo vệ.`} confirmLabel="Xóa tài khoản" onConfirm={remove} onClose={()=>setConfirm(null)} loading={busy}/>
  </div>
}

function Field({label, children, wide=false}) { return <label className={`crud-field ${wide ? 'wide' : ''}`}><span>{label}</span>{children}</label> }
function toggle(list, value) { return list.includes(value) ? list.filter(x=>x!==value) : [...list, value] }
function initials(value) { return String(value || 'U').split(/\s|@/).filter(Boolean).slice(0,2).map(x=>x[0]).join('').toUpperCase() }
function formatDate(value) { if (!value) return '—'; const d=new Date(value); return Number.isNaN(d.getTime()) ? value : new Intl.DateTimeFormat('vi-VN',{dateStyle:'short',timeStyle:'short'}).format(d) }
