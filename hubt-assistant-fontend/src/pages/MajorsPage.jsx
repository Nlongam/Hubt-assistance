import {
  BookMarked,
  Edit3,
  Eye,
  Image as ImageIcon,
  Layers3,
  Palette,
  Plus,
  Power,
  Trash2,
} from 'lucide-react'
import {
  useCallback,
  useEffect,
  useState,
} from 'react'

import AdminPageHeader from '../components/admin/AdminPageHeader'
import AdminStatCard from '../components/admin/AdminStatCard'
import AdminToolbar from '../components/admin/AdminToolbar'
import AdminTable from '../components/admin/AdminTable'
import AdminPagination from '../components/admin/AdminPagination'
import StatusPill from '../components/admin/StatusPill'
import AdminModal from '../components/admin/AdminModal'
import ConfirmDialog from '../components/admin/ConfirmDialog'
import useAdminAsync from '../hooks/useAdminAsync'

import {
  apiError,
  createAdminMajor,
  deleteAdminMajor,
  getAdminMajors,
  getManagementMeta,
  getMajorHomeDisplay,
  updateAdminMajor,
  updateMajorHomeDisplay,
} from '../services/adminModulesApi'

const emptyForm = {
  code: '',
  name: '',
  facultyId: '',
  degreeLevel: 'BACHELOR',
  durationYears: '4',
  status: 'ACTIVE',
  description: '',
  learningOutcomes: '',
  careerOpportunities: '',
  requiredSkills: '',
  thumbnailUrl: '',
}

const emptyDisplay = {
  featured: true,
  displayOrder: 100,
  displayTitle: '',
  shortDescription: '',
  badgeText: '',
  accentTone: 'green',
  imageUrl: '',
}

const tones = [
  ['green', 'Xanh HUBT'],
  ['gold', 'Vàng'],
  ['blue', 'Xanh dương'],
  ['rose', 'Hồng'],
  ['purple', 'Tím'],
  ['cyan', 'Cyan'],
]

export default function MajorsPage() {
  const [keyword, setKeyword] = useState('')
  const [status, setStatus] = useState('')
  const [page, setPage] = useState(0)

  const [modal, setModal] = useState(null)
  const [form, setForm] = useState(emptyForm)

  const [displayModal, setDisplayModal] =
    useState(null)

  const [displayForm, setDisplayForm] =
    useState(emptyDisplay)

  const [confirm, setConfirm] = useState(null)
  const [busy, setBusy] = useState(false)
  const [displayBusy, setDisplayBusy] =
    useState(false)

  const [actionError, setActionError] =
    useState('')

  const [faculties, setFaculties] =
    useState([])

  const loader = useCallback(
    () =>
      getAdminMajors({
        keyword,
        status,
        page,
        size: 20,
      }),
    [keyword, status, page]
  )

  const {
    data,
    loading,
    error,
    reload,
  } = useAdminAsync(loader, [loader])

  const pageData =
    data?.pageData || {
      items: [],
      page: 0,
      totalPages: 1,
      totalElements: 0,
    }

  useEffect(() => {
    getManagementMeta()
      .then((x) =>
        setFaculties(
          x?.faculties || []
        )
      )
      .catch(() => {})
  }, [])

  const openCreate = () => {
    setForm(emptyForm)
    setModal({ type: 'create' })
    setActionError('')
  }

  const openEdit = (row) => {
    setForm({
      ...emptyForm,
      ...row,
      facultyId: row.facultyId || '',
      durationYears:
        row.durationYears ?? '',
      thumbnailUrl:
        row.thumbnailUrl || '',
    })

    setModal({
      type: 'edit',
      row,
    })

    setActionError('')
  }

  async function openHomeDisplay(row) {
    setActionError('')
    setDisplayBusy(true)

    try {
      const display =
        await getMajorHomeDisplay(row.id)

      setDisplayForm({
        ...emptyDisplay,
        ...display,
        featured:
          display?.featured !== false,
        displayOrder:
          display?.displayOrder ?? 100,
        displayTitle:
          display?.displayTitle ||
          row.name ||
          '',
        imageUrl:
          display?.imageUrl ||
          row.thumbnailUrl ||
          '',
      })

      setDisplayModal({
        row,
      })
    } catch (err) {
      setActionError(apiError(err))
    } finally {
      setDisplayBusy(false)
    }
  }

  async function save(e) {
    e.preventDefault()
    setBusy(true)
    setActionError('')

    try {
      const payload = {
        ...form,
        facultyId:
          form.facultyId || null,
        durationYears:
          form.durationYears || null,
        thumbnailUrl:
          form.thumbnailUrl || null,
      }

      if (modal.type === 'create') {
        await createAdminMajor(payload)
      } else {
        await updateAdminMajor(
          modal.row.id,
          payload
        )
      }

      setModal(null)
      await reload()
    } catch (err) {
      setActionError(apiError(err))
    } finally {
      setBusy(false)
    }
  }

  async function saveHomeDisplay(e) {
    e.preventDefault()

    if (!displayModal?.row?.id) {
      return
    }

    setDisplayBusy(true)
    setActionError('')

    try {
      await updateMajorHomeDisplay(
        displayModal.row.id,
        {
          ...displayForm,
          displayOrder:
            Number(
              displayForm.displayOrder
            ) || 0,
          displayTitle:
            displayForm.displayTitle ||
            null,
          shortDescription:
            displayForm.shortDescription ||
            null,
          badgeText:
            displayForm.badgeText ||
            null,
          imageUrl:
            displayForm.imageUrl ||
            null,
        }
      )

      setDisplayModal(null)
      await reload()
    } catch (err) {
      setActionError(apiError(err))
    } finally {
      setDisplayBusy(false)
    }
  }

  async function toggle(row) {
    setBusy(true)

    try {
      await updateAdminMajor(
        row.id,
        {
          ...row,
          status:
            row.status === 'ACTIVE'
              ? 'INACTIVE'
              : 'ACTIVE',
        }
      )

      await reload()
    } catch (err) {
      setActionError(apiError(err))
    } finally {
      setBusy(false)
    }
  }

  async function remove() {
    setBusy(true)

    try {
      await deleteAdminMajor(
        confirm.id
      )

      setConfirm(null)
      await reload()
    } catch (err) {
      setActionError(apiError(err))
      setConfirm(null)
    } finally {
      setBusy(false)
    }
  }

  const columns = [
    {
      key: 'major',
      label: 'Ngành học',
      render: (row) => (
        <div className="module-main-cell major-admin-name">
          <span className="major-admin-thumb">
            {row.thumbnailUrl ? (
              <img
                src={row.thumbnailUrl}
                alt=""
              />
            ) : (
              <ImageIcon size={16} />
            )}
          </span>

          <span>
            <strong>{row.name}</strong>
            <small>
              {row.code} ·{' '}
              {row.degreeLevel ||
                'BACHELOR'}
            </small>
          </span>
        </div>
      ),
    },

    {
      key: 'faculty',
      label: 'Khoa',
      render: (row) =>
        row.facultyName || '—',
    },

    {
      key: 'duration',
      label: 'Thời gian',
      render: (row) =>
        row.durationYears
          ? `${row.durationYears} năm`
          : '—',
    },

    {
      key: 'programs',
      label: 'Chương trình',
      render: (row) =>
        Number(row.programCount || 0),
    },

    {
      key: 'status',
      label: 'Trạng thái',
      render: (row) => (
        <StatusPill
          value={row.status}
        />
      ),
    },

    {
      key: 'actions',
      label: 'Thao tác',
      render: (row) => (
        <div className="crud-actions">
          <button
            onClick={() =>
              openHomeDisplay(row)
            }
            title="Cấu hình hiển thị trang chủ"
          >
            <Palette size={15} />
          </button>

          <button
            onClick={() =>
              openEdit(row)
            }
            title="Sửa ngành"
          >
            <Edit3 size={15} />
          </button>

          <button
            onClick={() =>
              toggle(row)
            }
            title="Bật/tắt"
          >
            <Power size={15} />
          </button>

          <button
            className="danger"
            onClick={() =>
              setConfirm(row)
            }
            title="Xóa"
          >
            <Trash2 size={15} />
          </button>
        </div>
      ),
    },
  ]

  return (
    <div className="module-page">
      <AdminPageHeader
        title="Quản lý ngành học"
        description="CRUD ngành đào tạo và chỉnh riêng cách từng ngành xuất hiện trên Trang chủ."
        actions={
          <button
            className="crud-btn primary"
            onClick={openCreate}
          >
            <Plus size={16} />
            Thêm ngành
          </button>
        }
      />

      <div className="module-stat-grid">
        <AdminStatCard
          icon={Layers3}
          label="Tổng ngành"
          value={pageData.totalElements}
          note="majors"
        />

        <AdminStatCard
          icon={BookMarked}
          label="Trang hiện tại"
          value={pageData.items.length}
          note="Dữ liệu API"
          tone="yellow"
        />

        <AdminStatCard
          icon={Eye}
          label="Hiển thị Home"
          value="EDIT"
          note="Ảnh · màu · thứ tự"
        />

        <AdminStatCard
          icon={Palette}
          label="Giao diện"
          value="LIVE"
          note="Admin tùy chỉnh"
          tone="yellow"
        />
      </div>

      {(error || actionError) && (
        <div className="module-error">
          {error || actionError}
        </div>
      )}

      <AdminToolbar
        search={keyword}
        onSearch={(value) => {
          setKeyword(value)
          setPage(0)
        }}
        placeholder="Tìm tên hoặc mã ngành..."
        onRefresh={reload}
        loading={
          loading || displayBusy
        }
      >
        <select
          value={status}
          onChange={(e) => {
            setStatus(e.target.value)
            setPage(0)
          }}
        >
          <option value="">
            Tất cả trạng thái
          </option>
          <option value="ACTIVE">
            ACTIVE
          </option>
          <option value="INACTIVE">
            INACTIVE
          </option>
        </select>
      </AdminToolbar>

      <AdminTable
        columns={columns}
        rows={pageData.items}
        loading={loading}
        emptyTitle="Chưa có ngành phù hợp"
        emptyDescription="Thêm ngành mới hoặc thay đổi bộ lọc."
      />

      <AdminPagination
        page={
          pageData.page ?? page
        }
        totalPages={
          pageData.totalPages
        }
        totalElements={
          pageData.totalElements
        }
        onPage={setPage}
      />

      <AdminModal
        open={!!modal}
        wide
        title={
          modal?.type === 'create'
            ? 'Thêm ngành đào tạo'
            : 'Cập nhật ngành đào tạo'
        }
        onClose={() =>
          setModal(null)
        }
        onSubmit={save}
        loading={busy}
      >
        <div className="crud-form-grid three">
          <Field label="Mã ngành *">
            <input
              required
              value={form.code}
              onChange={(e) =>
                setForm({
                  ...form,
                  code: e.target.value,
                })
              }
            />
          </Field>

          <Field label="Tên ngành *">
            <input
              required
              value={form.name}
              onChange={(e) =>
                setForm({
                  ...form,
                  name: e.target.value,
                })
              }
            />
          </Field>

          <Field label="Khoa">
            <select
              value={form.facultyId}
              onChange={(e) =>
                setForm({
                  ...form,
                  facultyId:
                    e.target.value,
                })
              }
            >
              <option value="">
                Chưa gán khoa
              </option>

              {faculties.map(
                (faculty) => (
                  <option
                    key={faculty.id}
                    value={faculty.id}
                  >
                    {faculty.code} -{' '}
                    {faculty.name}
                  </option>
                )
              )}
            </select>
          </Field>

          <Field label="Bậc đào tạo">
            <select
              value={form.degreeLevel}
              onChange={(e) =>
                setForm({
                  ...form,
                  degreeLevel:
                    e.target.value,
                })
              }
            >
              <option>BACHELOR</option>
              <option>COLLEGE</option>
              <option>MASTER</option>
              <option>DOCTOR</option>
            </select>
          </Field>

          <Field label="Thời gian (năm)">
            <input
              type="number"
              min="0.5"
              step="0.5"
              value={form.durationYears}
              onChange={(e) =>
                setForm({
                  ...form,
                  durationYears:
                    e.target.value,
                })
              }
            />
          </Field>

          <Field label="Trạng thái">
            <select
              value={form.status}
              onChange={(e) =>
                setForm({
                  ...form,
                  status:
                    e.target.value,
                })
              }
            >
              <option>ACTIVE</option>
              <option>INACTIVE</option>
            </select>
          </Field>

          <Field
            label="Ảnh / thumbnail URL"
            wide
          >
            <input
              value={
                form.thumbnailUrl || ''
              }
              onChange={(e) =>
                setForm({
                  ...form,
                  thumbnailUrl:
                    e.target.value,
                })
              }
              placeholder="https://..."
            />
          </Field>

          <Field
            label="Mô tả"
            wide
          >
            <textarea
              rows="3"
              value={
                form.description || ''
              }
              onChange={(e) =>
                setForm({
                  ...form,
                  description:
                    e.target.value,
                })
              }
            />
          </Field>

          <Field
            label="Chuẩn đầu ra"
            wide
          >
            <textarea
              rows="3"
              value={
                form.learningOutcomes ||
                ''
              }
              onChange={(e) =>
                setForm({
                  ...form,
                  learningOutcomes:
                    e.target.value,
                })
              }
            />
          </Field>

          <Field
            label="Cơ hội nghề nghiệp"
            wide
          >
            <textarea
              rows="3"
              value={
                form.careerOpportunities ||
                ''
              }
              onChange={(e) =>
                setForm({
                  ...form,
                  careerOpportunities:
                    e.target.value,
                })
              }
            />
          </Field>

          <Field
            label="Kỹ năng yêu cầu"
            wide
          >
            <textarea
              rows="2"
              value={
                form.requiredSkills || ''
              }
              onChange={(e) =>
                setForm({
                  ...form,
                  requiredSkills:
                    e.target.value,
                })
              }
            />
          </Field>
        </div>

        {actionError && (
          <div className="crud-inline-error">
            {actionError}
          </div>
        )}
      </AdminModal>

      <AdminModal
        open={!!displayModal}
        wide
        title={`Hiển thị Trang chủ · ${
          displayModal?.row?.name || ''
        }`}
        onClose={() =>
          setDisplayModal(null)
        }
        onSubmit={saveHomeDisplay}
        loading={displayBusy}
      >
        <div className="major-display-layout">
          <div className="crud-form-grid two">
            <Field label="Hiển thị trên Home">
              <select
                value={
                  displayForm.featured
                    ? 'YES'
                    : 'NO'
                }
                onChange={(e) =>
                  setDisplayForm({
                    ...displayForm,
                    featured:
                      e.target.value ===
                      'YES',
                  })
                }
              >
                <option value="YES">
                  Có
                </option>
                <option value="NO">
                  Ẩn khỏi Home
                </option>
              </select>
            </Field>

            <Field label="Thứ tự hiển thị">
              <input
                type="number"
                min="0"
                value={
                  displayForm.displayOrder
                }
                onChange={(e) =>
                  setDisplayForm({
                    ...displayForm,
                    displayOrder:
                      e.target.value,
                  })
                }
              />
            </Field>

            <Field label="Tiêu đề trên card">
              <input
                value={
                  displayForm.displayTitle ||
                  ''
                }
                onChange={(e) =>
                  setDisplayForm({
                    ...displayForm,
                    displayTitle:
                      e.target.value,
                  })
                }
                placeholder={
                  displayModal?.row?.name
                }
              />
            </Field>

            <Field label="Tone màu">
              <select
                value={
                  displayForm.accentTone
                }
                onChange={(e) =>
                  setDisplayForm({
                    ...displayForm,
                    accentTone:
                      e.target.value,
                  })
                }
              >
                {tones.map(
                  ([value, label]) => (
                    <option
                      value={value}
                      key={value}
                    >
                      {label}
                    </option>
                  )
                )}
              </select>
            </Field>

            <Field
              label="Mô tả ngắn"
              wide
            >
              <input
                value={
                  displayForm.shortDescription ||
                  ''
                }
                onChange={(e) =>
                  setDisplayForm({
                    ...displayForm,
                    shortDescription:
                      e.target.value,
                  })
                }
                placeholder="Ví dụ: Công nghệ · Kỹ thuật"
              />
            </Field>

            <Field label="Badge">
              <input
                value={
                  displayForm.badgeText ||
                  ''
                }
                onChange={(e) =>
                  setDisplayForm({
                    ...displayForm,
                    badgeText:
                      e.target.value,
                  })
                }
                placeholder="Ví dụ: Công nghệ"
              />
            </Field>

            <Field
              label="Ảnh card / URL"
              wide
            >
              <input
                value={
                  displayForm.imageUrl ||
                  ''
                }
                onChange={(e) =>
                  setDisplayForm({
                    ...displayForm,
                    imageUrl:
                      e.target.value,
                  })
                }
                placeholder="https://..."
              />
            </Field>
          </div>

          <div
            className={`major-home-preview tone-${displayForm.accentTone}`}
          >
            <span className="major-home-preview__eyebrow">
              PREVIEW TRANG CHỦ
            </span>

            <div className="major-home-preview__card">
              <div className="major-home-preview__image">
                {displayForm.imageUrl ? (
                  <img
                    src={displayForm.imageUrl}
                    alt=""
                  />
                ) : (
                  <ImageIcon />
                )}
              </div>

              <div>
                <strong>
                  {displayForm.displayTitle ||
                    displayModal?.row?.name ||
                    'Tên ngành'}
                </strong>

                <small>
                  Mã ngành:{' '}
                  {displayModal?.row?.code ||
                    '—'}
                </small>

                <span>
                  {displayForm.shortDescription ||
                    'Mô tả ngắn ngành học'}
                </span>

                {displayForm.badgeText && (
                  <b>
                    {displayForm.badgeText}
                  </b>
                )}
              </div>
            </div>

            <p>
              Admin có thể đổi ảnh, màu,
              tiêu đề, mô tả, badge và thứ tự
              mà không sửa code frontend.
            </p>
          </div>
        </div>
      </AdminModal>

      <ConfirmDialog
        open={!!confirm}
        title="Xóa ngành?"
        message={`${
          confirm?.name || ''
        } sẽ được chuyển INACTIVE và soft-delete. Các dữ liệu lịch sử vẫn được bảo toàn.`}
        confirmLabel="Xóa ngành"
        onConfirm={remove}
        onClose={() =>
          setConfirm(null)
        }
        loading={busy}
      />
    </div>
  )
}

function Field({
  label,
  children,
  wide = false,
}) {
  return (
    <label
      className={`crud-field ${
        wide ? 'wide' : ''
      }`}
    >
      <span>{label}</span>
      {children}
    </label>
  )
}
