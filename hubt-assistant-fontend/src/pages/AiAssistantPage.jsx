import {
  Bot,
  Clock3,
  MessageCircleMore,
  MessagesSquare,
  RefreshCw,
  ServerCog,
} from 'lucide-react'
import {
  useCallback,
  useEffect,
  useState,
} from 'react'
import AdminPageHeader from '../components/admin/AdminPageHeader'
import AdminStatCard from '../components/admin/AdminStatCard'
import AdminTable from '../components/admin/AdminTable'
import AdminPagination from '../components/admin/AdminPagination'
import StatusPill from '../components/admin/StatusPill'
import './AiAssistantPage.v13.css'
import {
  getAiSessions,
  getAiUsage,
} from '../services/aiAdminApi'

export default function AiAssistantPage() {
  const [usage, setUsage] =
    useState({})

  const [sessions, setSessions] =
    useState({
      items: [],
      page: 0,
      totalElements: 0,
      totalPages: 1,
    })

  const [page, setPage] =
    useState(0)

  const [loading, setLoading] =
    useState(true)

  const [error, setError] =
    useState('')

  const load = useCallback(
    async () => {
      setLoading(true)
      setError('')

      try {
        const [
          usageData,
          sessionData,
        ] =
          await Promise.all([
            getAiUsage(),
            getAiSessions({
              page,
              size: 20,
            }),
          ])

        setUsage(usageData || {})
        setSessions(sessionData)
      } catch (e) {
        setError(
          e?.response?.data?.message ||
          'Không tải được dữ liệu AI Assistant.'
        )
      } finally {
        setLoading(false)
      }
    },
    [page]
  )

  useEffect(() => {
    load()
  }, [load])

  const columns = [
    {
      key: 'title',
      label: 'Phiên hội thoại',
      render: (row) => (
        <div className="module-main-cell">
          <strong>
            {row.title ||
             'Cuộc trò chuyện mới'}
          </strong>

          <small>
            {row.userName ||
             row.userEmail ||
             row.userId}
          </small>
        </div>
      ),
    },

    {
      key: 'messages',
      label: 'Tin nhắn',
      render: (row) =>
        Number(
          row.messageCount || 0
        ),
    },

    {
      key: 'status',
      label: 'Trạng thái',
      render: (row) => (
        <StatusPill
          value={
            row.status ||
            'ACTIVE'
          }
        />
      ),
    },

    {
      key: 'created',
      label: 'Khởi tạo',
      render: (row) =>
        formatDate(
          row.createdAt
        ),
    },

    {
      key: 'updated',
      label: 'Cập nhật',
      render: (row) =>
        formatDate(
          row.updatedAt
        ),
    },
  ]

  return (
    <div className="module-page ai-admin-page">
      <AdminPageHeader
        title="AI Assistant"
        description="Theo dõi hoạt động chatbot toàn hệ thống, số phiên, tin nhắn và trạng thái cấu hình AI provider."
        actions={
          <button
            className="crud-btn soft"
            onClick={load}
          >
            <RefreshCw size={15} />
            Làm mới
          </button>
        }
      />

      <div className="module-stat-grid">
        <AdminStatCard
          icon={MessageCircleMore}
          label="Phiên toàn hệ thống"
          value={
            Number(
              usage.totalSessions ||
              sessions.totalElements ||
              0
            )
          }
          note="chat_sessions"
        />

        <AdminStatCard
          icon={Bot}
          label="AI Provider"
          value={
            usage.provider ||
            'Fallback'
          }
          note={
            usage.model ||
            'Chưa cấu hình'
          }
          tone="yellow"
        />

        <AdminStatCard
          icon={MessagesSquare}
          label="Tổng tin nhắn"
          value={
            Number(
              usage.totalMessages ||
              0
            )
          }
          note={`${Number(
            usage.userMessages ||
            0
          )} user · ${Number(
            usage.assistantMessages ||
            0
          )} assistant`}
        />

        <AdminStatCard
          icon={ServerCog}
          label="AI Provider API"
          value={
            usage.configured
              ? 'READY'
              : 'FALLBACK'
          }
          note={
            usage.configured
              ? 'OPENAI_API_KEY đã cấu hình'
              : 'Chưa cấu hình provider'
          }
          tone="yellow"
        />
      </div>

      <section className="ai-admin-health">
        <div>
          <span className={`ai-provider-dot ${
            usage.configured
              ? 'ready'
              : 'fallback'
          }`} />

          <div>
            <strong>
              {usage.configured
                ? 'AI provider đã sẵn sàng'
                : 'Hệ thống đang dùng fallback'}
            </strong>

            <small>
              Không hiển thị API key trên giao diện.
            </small>
          </div>
        </div>

        <div className="ai-health-metrics">
          <span>
            Hôm nay
            <b>
              {Number(
                usage.todaySessions ||
                0
              )}
            </b>
          </span>

          <span>
            Đang ACTIVE
            <b>
              {Number(
                usage.activeSessions ||
                0
              )}
            </b>
          </span>

          <span>
            Latency
            <b>
              {usage.averageLatencyMs != null
                ? `${usage.averageLatencyMs} ms`
                : 'Chưa đo'}
            </b>
          </span>
        </div>
      </section>

      {error ? (
        <div className="module-error">
          {error}
        </div>
      ) : null}

      <div className="module-section-heading">
        <div>
          <strong>
            Phiên chat toàn hệ thống
          </strong>

          <span>
            Không còn dùng endpoint phiên chat của riêng tài khoản admin.
          </span>
        </div>

        <span className="data-source-pill">
          /api/v1/admin/statistics/ai-sessions
        </span>
      </div>

      <AdminTable
        columns={columns}
        rows={sessions.items}
        loading={loading}
        emptyTitle="Chưa có phiên chat"
        emptyDescription="Khi người dùng bắt đầu trò chuyện, phiên chat sẽ xuất hiện tại đây."
      />

      <AdminPagination
        page={sessions.page}
        totalPages={
          sessions.totalPages
        }
        totalElements={
          sessions.totalElements
        }
        onPage={setPage}
      />
    </div>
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
    : new Intl.DateTimeFormat(
        'vi-VN',
        {
          dateStyle: 'short',
          timeStyle: 'short',
        }
      ).format(date)
}
