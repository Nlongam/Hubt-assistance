import {
  BellRing,
  CalendarClock,
  CheckCheck,
  Edit3,
  Eye,
  PauseCircle,
  Plus,
  Radio,
  RefreshCw,
  Trash2,
} from 'lucide-react'
import {
  useEffect,
  useMemo,
  useState,
} from 'react'
import { useOutletContext } from 'react-router-dom'
import './NotificationsPage.v12.css'
import AdminPageHeader from '../components/admin/AdminPageHeader'
import AdminStatCard from '../components/admin/AdminStatCard'
import AdminModal from '../components/admin/AdminModal'
import ConfirmDialog from '../components/admin/ConfirmDialog'
import {
  getNotifications,
  markAllNotificationsRead,
  markNotificationRead,
} from '../services/adminDashboardApi'
import {
  createAdminAnnouncement,
  deleteAdminAnnouncement,
  getAdminAnnouncements,
  toggleAdminAnnouncement,
  updateAdminAnnouncement,
} from '../services/announcementApi'

const emptyForm = () => {
  const now = new Date()
  const start = new Date(
    now.getTime() + 5 * 60 * 1000
  )
  const end = new Date(
    now.getTime() +
      7 * 24 * 60 * 60 * 1000
  )

  return {
    title: '',
    message: '',
    type: 'INFORMATION',
    badgeText: 'Thông báo HUBT',
    startAt: toLocalInput(start),
    endAt: toLocalInput(end),
    active: true,
    priority: 50,
    buttonLabel: '',
    buttonUrl: '',
    imageUrl: '',
  }
}

export default function NotificationsPage() {
  const {
    refreshUnread,
  } =
    useOutletContext() || {}

  const [campaigns, setCampaigns] =
    useState([])

  const [stats, setStats] =
    useState({})

  const [personal, setPersonal] =
    useState([])

  const [loading, setLoading] =
    useState(true)

  const [busy, setBusy] =
    useState(false)

  const [error, setError] =
    useState('')

  const [modal, setModal] =
    useState(null)

  const [form, setForm] =
    useState(emptyForm())

  const [confirm, setConfirm] =
    useState(null)

  async function load() {
    setLoading(true)
    setError('')

    try {
      const [
        announcementData,
        notificationData,
      ] =
        await Promise.all([
          getAdminAnnouncements(),
          getNotifications()
            .catch(
              () => []
            ),
        ])

      setCampaigns(
        announcementData?.items ||
        []
      )

      setStats(
        announcementData?.stats ||
        {}
      )

      setPersonal(
        notificationData ||
        []
      )
    } catch (e) {
      setError(
        e?.response?.data?.message ||
        'Không tải được trung tâm thông báo.'
      )
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    load()
  }, [])

  const liveNow =
    useMemo(
      () =>
        campaigns.filter(
          (item) =>
            item.scheduleStatus ===
            'LIVE'
        ),
      [campaigns]
    )

  function openCreate() {
    setForm(emptyForm())
    setModal({
      type: 'create',
    })
  }

  function openEdit(item) {
    setForm({
      title:
        item.title || '',
      message:
        item.message || '',
      type:
        item.type ||
        'INFORMATION',
      badgeText:
        item.badgeText || '',
      startAt:
        toLocalInput(
          new Date(
            item.startAt
          )
        ),
      endAt:
        toLocalInput(
          new Date(
            item.endAt
          )
        ),
      active:
        item.active !== false,
      priority:
        Number(
          item.priority ?? 50
        ),
      buttonLabel:
        item.buttonLabel || '',
      buttonUrl:
        item.buttonUrl || '',
      imageUrl:
        item.imageUrl || '',
    })

    setModal({
      type: 'edit',
      row: item,
    })
  }

  async function save(event) {
    event.preventDefault()

    setBusy(true)
    setError('')

    try {
      const payload = {
        ...form,
        startAt:
          new Date(
            form.startAt
          ).toISOString(),
        endAt:
          new Date(
            form.endAt
          ).toISOString(),
        priority:
          Number(
            form.priority || 0
          ),
        badgeText:
          form.badgeText ||
          null,
        buttonLabel:
          form.buttonLabel ||
          null,
        buttonUrl:
          form.buttonUrl ||
          null,
        imageUrl:
          form.imageUrl ||
          null,
      }

      if (
        modal.type ===
        'create'
      ) {
        await createAdminAnnouncement(
          payload
        )
      } else {
        await updateAdminAnnouncement(
          modal.row.id,
          payload
        )
      }

      setModal(null)
      await load()
    } catch (e) {
      setError(
        e?.response?.data?.message ||
        'Không lưu được thông báo.'
      )
    } finally {
      setBusy(false)
    }
  }

  async function toggle(item) {
    setBusy(true)

    try {
      await toggleAdminAnnouncement(
        item.id
      )

      await load()
    } catch (e) {
      setError(
        e?.response?.data?.message ||
        'Không thay đổi được trạng thái.'
      )
    } finally {
      setBusy(false)
    }
  }

  async function remove() {
    if (!confirm) return

    setBusy(true)

    try {
      await deleteAdminAnnouncement(
        confirm.id
      )

      setConfirm(null)
      await load()
    } catch (e) {
      setError(
        e?.response?.data?.message ||
        'Không xóa được thông báo.'
      )
    } finally {
      setBusy(false)
    }
  }

  async function readOne(id) {
    await markNotificationRead(id)
    await load()
    await refreshUnread?.()
  }

  async function readAll() {
    await markAllNotificationsRead()
    await load()
    await refreshUnread?.()
  }

  return (
    <div className="module-page announcement-admin-page">
      <AdminPageHeader
        title="Trung tâm thông báo"
        description="Admin tạo thông báo công khai, đặt lịch bắt đầu/kết thúc và hệ thống tự ngừng hiển thị khi hết hạn."
        actions={
          <div className="announcement-head-actions">
            <button
              className="crud-btn soft"
              onClick={load}
            >
              <RefreshCw size={15} />
              Làm mới
            </button>

            <button
              className="crud-btn primary"
              onClick={openCreate}
            >
              <Plus size={15} />
              Tạo thông báo
            </button>
          </div>
        }
      />

      <div className="module-stat-grid">
        <AdminStatCard
          icon={BellRing}
          label="Tổng chiến dịch"
          value={
            Number(
              stats.total || 0
            )
          }
          note="public_announcements"
        />

        <AdminStatCard
          icon={Radio}
          label="Đang hiển thị"
          value={
            Number(
              stats.live ||
              liveNow.length ||
              0
            )
          }
          note="Trong khung thời gian"
        />

        <AdminStatCard
          icon={CalendarClock}
          label="Sắp chạy"
          value={
            Number(
              stats.upcoming || 0
            )
          }
          tone="yellow"
        />

        <AdminStatCard
          icon={PauseCircle}
          label="Đã hết hạn"
          value={
            Number(
              stats.expired || 0
            )
          }
          tone="yellow"
        />
      </div>

      {error ? (
        <div className="module-error">
          {error}
        </div>
      ) : null}

      <section className="announcement-manager-card">
        <div className="announcement-manager-head">
          <div>
            <span className="page-kicker">
              WEBSITE PUBLIC
            </span>

            <h2>
              Thông báo hiển thị trên Trang chủ
            </h2>

            <p>
              Chỉ thông báo ACTIVE và đang nằm giữa thời gian bắt đầu/kết thúc mới xuất hiện cho người truy cập.
            </p>
          </div>

          <span className="data-source-pill">
            /api/v1/public/announcements/active
          </span>
        </div>

        {loading ? (
          <div className="announcement-loading">
            Đang tải...
          </div>
        ) : (
          <div className="announcement-campaign-list">
            {campaigns.map(
              (item) => (
                <article
                  className={`announcement-campaign status-${String(
                    item.scheduleStatus ||
                    ''
                  ).toLowerCase()}`}
                  key={item.id}
                >
                  <div className="announcement-campaign__icon">
                    <BellRing />
                  </div>

                  <div className="announcement-campaign__copy">
                    <div className="announcement-campaign__title">
                      <strong>
                        {item.title}
                      </strong>

                      <span className={`announcement-status ${String(
                        item.scheduleStatus ||
                        ''
                      ).toLowerCase()}`}>
                        {statusLabel(
                          item.scheduleStatus
                        )}
                      </span>
                    </div>

                    <p>
                      {item.message}
                    </p>

                    <div className="announcement-campaign__meta">
                      <span>
                        {item.type}
                      </span>

                      <span>
                        Bắt đầu:{' '}
                        {formatDate(
                          item.startAt
                        )}
                      </span>

                      <span>
                        Kết thúc:{' '}
                        {formatDate(
                          item.endAt
                        )}
                      </span>

                      <span>
                        Ưu tiên:{' '}
                        {item.priority}
                      </span>
                    </div>
                  </div>

                  <div className="announcement-campaign__actions">
                    <button
                      title="Sửa"
                      onClick={() =>
                        openEdit(item)
                      }
                    >
                      <Edit3 />
                    </button>

                    <button
                      title={
                        item.active
                          ? 'Tạm dừng'
                          : 'Bật lại'
                      }
                      onClick={() =>
                        toggle(item)
                      }
                    >
                      {item.active ? (
                        <PauseCircle />
                      ) : (
                        <Eye />
                      )}
                    </button>

                    <button
                      className="danger"
                      title="Xóa"
                      onClick={() =>
                        setConfirm(item)
                      }
                    >
                      <Trash2 />
                    </button>
                  </div>
                </article>
              )
            )}

            {!campaigns.length && (
              <div className="module-empty static">
                <BellRing size={28} />

                <strong>
                  Chưa có thông báo công khai
                </strong>

                <span>
                  Bấm “Tạo thông báo” để lên lịch modal đầu tiên trên Trang chủ.
                </span>
              </div>
            )}
          </div>
        )}
      </section>

      <section className="admin-personal-notifications">
        <div className="announcement-manager-head compact">
          <div>
            <span className="page-kicker">
              TÀI KHOẢN ADMIN
            </span>

            <h2>
              Thông báo cá nhân hiện tại
            </h2>
          </div>

          <button
            className="crud-btn soft"
            onClick={readAll}
          >
            <CheckCheck size={14} />
            Đánh dấu tất cả đã đọc
          </button>
        </div>

        <div className="admin-personal-list">
          {personal.map(
            (item) => (
              <article
                key={item.id}
                className={`admin-personal-item ${
                  item.read
                    ? 'read'
                    : 'unread'
                }`}
              >
                <BellRing />

                <div>
                  <strong>
                    {item.title}
                  </strong>

                  <span>
                    {item.message}
                  </span>

                  <small>
                    {formatDate(
                      item.createdAt
                    )}
                  </small>
                </div>

                {!item.read && (
                  <button
                    onClick={() =>
                      readOne(
                        item.id
                      )
                    }
                  >
                    Đã đọc
                  </button>
                )}
              </article>
            )
          )}

          {!personal.length && (
            <div className="admin-personal-empty">
              Không có thông báo cá nhân.
            </div>
          )}
        </div>
      </section>

      <AdminModal
        open={!!modal}
        wide
        title={
          modal?.type === 'create'
            ? 'Tạo thông báo Trang chủ'
            : 'Cập nhật thông báo Trang chủ'
        }
        subtitle="Sau endAt, backend tự loại thông báo khỏi API public; không cần admin tắt thủ công."
        onClose={() =>
          setModal(null)
        }
        onSubmit={save}
        submitLabel={
          modal?.type === 'create'
            ? 'Tạo & lên lịch'
            : 'Lưu thay đổi'
        }
        loading={busy}
      >
        <div className="announcement-form-grid">
          <Field label="Tiêu đề *" wide>
            <input
              required
              maxLength="200"
              value={form.title}
              onChange={(e) =>
                setForm({
                  ...form,
                  title:
                    e.target.value,
                })
              }
              placeholder="Ví dụ: Thông báo tuyển sinh đợt 2 năm 2026"
            />
          </Field>

          <Field label="Nội dung *" wide>
            <textarea
              required
              rows="5"
              value={form.message}
              onChange={(e) =>
                setForm({
                  ...form,
                  message:
                    e.target.value,
                })
              }
              placeholder="Nội dung ngắn gọn hiển thị trong modal..."
            />
          </Field>

          <Field label="Loại">
            <select
              value={form.type}
              onChange={(e) =>
                setForm({
                  ...form,
                  type:
                    e.target.value,
                })
              }
            >
              <option value="INFORMATION">
                INFORMATION
              </option>
              <option value="ADMISSION">
                ADMISSION
              </option>
              <option value="EVENT">
                EVENT
              </option>
              <option value="WARNING">
                WARNING
              </option>
              <option value="SYSTEM">
                SYSTEM
              </option>
            </select>
          </Field>

          <Field label="Nhãn nhỏ">
            <input
              value={form.badgeText}
              onChange={(e) =>
                setForm({
                  ...form,
                  badgeText:
                    e.target.value,
                })
              }
              placeholder="Thông báo HUBT"
            />
          </Field>

          <Field label="Bắt đầu *">
            <input
              required
              type="datetime-local"
              value={form.startAt}
              onChange={(e) =>
                setForm({
                  ...form,
                  startAt:
                    e.target.value,
                })
              }
            />
          </Field>

          <Field label="Kết thúc *">
            <input
              required
              type="datetime-local"
              value={form.endAt}
              onChange={(e) =>
                setForm({
                  ...form,
                  endAt:
                    e.target.value,
                })
              }
            />
          </Field>

          <Field label="Ưu tiên 0–100">
            <input
              type="number"
              min="0"
              max="100"
              value={form.priority}
              onChange={(e) =>
                setForm({
                  ...form,
                  priority:
                    e.target.value,
                })
              }
            />
          </Field>

          <Field label="Trạng thái">
            <select
              value={
                form.active
                  ? 'ACTIVE'
                  : 'PAUSED'
              }
              onChange={(e) =>
                setForm({
                  ...form,
                  active:
                    e.target.value ===
                    'ACTIVE',
                })
              }
            >
              <option value="ACTIVE">
                ACTIVE
              </option>
              <option value="PAUSED">
                PAUSED
              </option>
            </select>
          </Field>

          <Field label="Nhãn nút CTA">
            <input
              value={form.buttonLabel}
              onChange={(e) =>
                setForm({
                  ...form,
                  buttonLabel:
                    e.target.value,
                })
              }
              placeholder="Xem chi tiết"
            />
          </Field>

          <Field label="Link CTA">
            <input
              value={form.buttonUrl}
              onChange={(e) =>
                setForm({
                  ...form,
                  buttonUrl:
                    e.target.value,
                })
              }
              placeholder="/admissions hoặc https://..."
            />
          </Field>

          <Field label="Ảnh minh họa URL" wide>
            <input
              value={form.imageUrl}
              onChange={(e) =>
                setForm({
                  ...form,
                  imageUrl:
                    e.target.value,
                })
              }
              placeholder="https://... (không bắt buộc)"
            />
          </Field>
        </div>

        <div className="announcement-preview">
          <span>
            Xem trước
          </span>

          <strong>
            {form.title ||
             'Tiêu đề thông báo'}
          </strong>

          <p>
            {form.message ||
             'Nội dung modal sẽ hiển thị ở đây.'}
          </p>

          <small>
            Tự ẩn sau:{' '}
            {form.endAt
              ? new Date(
                  form.endAt
                ).toLocaleString(
                  'vi-VN'
                )
              : '—'}
          </small>
        </div>
      </AdminModal>

      <ConfirmDialog
        open={!!confirm}
        title="Xóa thông báo?"
        message={`Thông báo “${
          confirm?.title || ''
        }” sẽ bị xóa khỏi lịch và không còn xuất hiện trên Trang chủ.`}
        confirmLabel="Xóa thông báo"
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

function formatDate(value) {
  if (!value) return '—'

  const date =
    new Date(value)

  return Number.isNaN(
    date.getTime()
  )
    ? String(value)
    : date.toLocaleString(
        'vi-VN'
      )
}

function toLocalInput(date) {
  if (
    !(date instanceof Date) ||
    Number.isNaN(
      date.getTime()
    )
  ) {
    return ''
  }

  const offset =
    date.getTimezoneOffset()

  return new Date(
    date.getTime() -
    offset * 60 * 1000
  )
    .toISOString()
    .slice(0, 16)
}

function statusLabel(value) {
  switch (value) {
    case 'LIVE':
      return 'Đang hiển thị'
    case 'UPCOMING':
      return 'Sắp chạy'
    case 'EXPIRED':
      return 'Hết hạn'
    case 'PAUSED':
      return 'Tạm dừng'
    default:
      return value || '—'
  }
}
