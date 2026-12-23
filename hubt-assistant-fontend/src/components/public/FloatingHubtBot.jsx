import {
  ArrowRight,
  Bot,
  MessageCircleMore,
  Send,
  Sparkles,
  X,
} from 'lucide-react'
import {
  useEffect,
  useRef,
  useState,
} from 'react'
import {
  Link,
  useLocation,
  useNavigate,
} from 'react-router-dom'
import { useAuth } from '../../context/AuthContext'
import bot from '../../assets/hubt-bot.svg'
import {
  createChatSession,
  sendChatMessage,
} from '../../services/chatApi'

const quickPrompts = [
  'Điểm chuẩn CNTT gần nhất?',
  'Học phí ngành CNTT?',
  'CNTT xét tổ hợp nào?',
]

export default function FloatingHubtBot() {
  const location = useLocation()
  const navigate = useNavigate()
  const { isAuthenticated } = useAuth()

  const [open, setOpen] = useState(false)
  const [sessionId, setSessionId] = useState(null)
  const [messages, setMessages] = useState([])
  const [text, setText] = useState('')
  const [sending, setSending] = useState(false)
  const [error, setError] = useState('')

  const endRef = useRef(null)

  const hidden =
    location.pathname.startsWith('/admin') ||
    location.pathname === '/login' ||
    location.pathname.startsWith('/candidate/ai-chat')

  useEffect(() => {
    endRef.current?.scrollIntoView({
      behavior: 'smooth',
    })
  }, [messages, sending])

  if (hidden) return null

  async function ask(value = text) {
    const content = value.trim()

    if (!content || sending) return

    if (!isAuthenticated) {
      navigate('/login', {
        state: {
          from: {
            pathname: '/candidate/ai-chat',
          },
        },
      })
      return
    }

    setError('')
    setText('')
    setSending(true)

    try {
      let id = sessionId

      if (!id) {
        const session =
          await createChatSession()
        id = session.id
        setSessionId(id)
      }

      const optimistic = {
        id: `local-${Date.now()}`,
        role: 'USER',
        content,
      }

      setMessages((current) => [
        ...current,
        optimistic,
      ])

      const reply =
        await sendChatMessage(id, content)

      setMessages((current) => [
        ...current,
        reply,
      ])
    } catch (e) {
      setError(
        e?.response?.data?.message ||
        'HUBT Assistant đang bận. Vui lòng thử lại.'
      )
    } finally {
      setSending(false)
    }
  }

  return (
    <>
      <button
        className={`hubt-fab ${open ? 'is-open' : ''}`}
        onClick={() => setOpen((v) => !v)}
        aria-label="Mở HUBT Assistant"
      >
        <span className="hubt-fab__pulse" />

        {open ? (
          <X />
        ) : (
          <>
            <img src={bot} alt="" />
            <span className="hubt-fab__online" />
          </>
        )}
      </button>

      <section
        className={`hubt-mini-chat ${
          open ? 'is-open' : ''
        }`}
      >
        <header className="hubt-mini-chat__header">
          <div className="hubt-mini-chat__avatar">
            <img src={bot} alt="HUBT Assistant" />
            <i />
          </div>

          <div>
            <strong>HUBT Assistant</strong>
            <small>Trợ lý tuyển sinh AI · Online</small>
          </div>

          <button
            onClick={() => setOpen(false)}
            aria-label="Đóng"
          >
            <X />
          </button>
        </header>

        <div className="hubt-mini-chat__body">
          {!messages.length ? (
            <div className="hubt-mini-chat__welcome">
              <span>
                <Sparkles />
                Xin chào 👋
              </span>

              <h3>
                Mình có thể giúp bạn chọn ngành và
                tra cứu tuyển sinh HUBT.
              </h3>

              <p>
                Hãy hỏi về điểm chuẩn, học phí,
                phương thức xét tuyển hoặc DISC.
              </p>

              <div className="hubt-mini-chat__prompts">
                {quickPrompts.map((prompt) => (
                  <button
                    key={prompt}
                    onClick={() => ask(prompt)}
                  >
                    {prompt}
                    <ArrowRight />
                  </button>
                ))}
              </div>
            </div>
          ) : (
            <div className="hubt-mini-chat__messages">
              {messages.map((message) => {
                const user =
                  String(message.role)
                    .toUpperCase() === 'USER'

                return (
                  <div
                    key={message.id}
                    className={`mini-message ${
                      user ? 'user' : 'assistant'
                    }`}
                  >
                    {!user && (
                      <span>
                        <Bot />
                      </span>
                    )}

                    <p>{message.content}</p>
                  </div>
                )
              })}

              {sending && (
                <div className="mini-message assistant">
                  <span>
                    <Bot />
                  </span>

                  <p className="mini-typing">
                    <i />
                    <i />
                    <i />
                  </p>
                </div>
              )}

              <div ref={endRef} />
            </div>
          )}

          {error && (
            <div className="hubt-mini-chat__error">
              {error}
            </div>
          )}
        </div>

        <div className="hubt-mini-chat__composer">
          {!isAuthenticated && (
            <div className="hubt-mini-chat__login-note">
              Đăng nhập để trò chuyện và nhận tư vấn
              theo hồ sơ của bạn.
            </div>
          )}

          <div>
            <input
              value={text}
              onChange={(e) =>
                setText(e.target.value)
              }
              onKeyDown={(e) => {
                if (e.key === 'Enter') {
                  ask()
                }
              }}
              placeholder="Nhập câu hỏi..."
            />

            <button
              onClick={() => ask()}
              disabled={!text.trim() || sending}
            >
              <Send />
            </button>
          </div>

          <Link
            to={
              isAuthenticated
                ? '/candidate/ai-chat'
                : '/login'
            }
          >
            <MessageCircleMore />
            Mở trợ lý toàn màn hình
          </Link>
        </div>
      </section>
    </>
  )
}
