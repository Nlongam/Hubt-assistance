import {
  BookOpen, BarChart3, GraduationCap, Compass, MessageCirclePlus, History,
  ArrowUp, ArrowDown, ArrowUpRight, ChevronDown, Check, AlertCircle, Copy,
  Search, X, Database, ArrowLeft, BrainCircuit, Sparkles, ShieldCheck,
} from 'lucide-react'
import { useEffect, useRef, useState } from 'react'
import { useAuth } from '../context/AuthContext'
import { Link } from 'react-router-dom'
import logo from '../assets/hubt-logo.png'
import {
  createChatSession,
  getChatContextStatus,
  getChatMessages,
  getChatSessions,
  sendChatMessage,
} from '../services/chatApi'
import './CandidateAiChatPage.v47.css'

const candidatePrompts = [
  [Compass, 'Phân tích Top 3 ngành phù hợp nhất với hồ sơ của tôi'],
  [BrainCircuit, 'Với điểm THPT và DISC hiện tại, tôi hợp CNTT hay Kinh tế hơn?'],
  [BarChart3, 'Ngành nào an toàn điểm chuẩn K31 và vừa ngân sách học phí của tôi?'],
  [GraduationCap, 'Tôi cần chuẩn bị bộ hồ sơ xét tuyển HUBT 2026 gồm những gì?'],
]
const parentPrompts = [
  [Compass, 'Phân tích Top 3 ngành phù hợp và cơ hội việc làm cho con tôi'],
  [BarChart3, 'So sánh học phí K31 và điểm chuẩn an toàn theo ngân sách gia đình'],
  [BookOpen, 'Phương thức xét học bạ và thi THPT tại HUBT năm 2026 khác nhau thế nào?'],
  [GraduationCap, 'Gia đình cần chuẩn bị những giấy tờ gì trong bộ hồ sơ nhập học HUBT?'],
]

function normalizeMessage(item) {
  return {
    id: item?.id || `m-${Date.now()}-${Math.random()}`,
    role: String(item?.role || 'ASSISTANT').toUpperCase(),
    content: String(item?.content || '').trim(),
    createdAt: item?.createdAt,
  }
}
function formatDate(value) {
  if (!value) return ''
  const date = new Date(value)
  return Number.isNaN(date.getTime()) ? '' : new Intl.DateTimeFormat('vi-VN', { day: '2-digit', month: '2-digit', hour: '2-digit', minute: '2-digit' }).format(date)
}
function InlineText({ text }) {
  return String(text).split(/(\*\*[^*]+\*\*)/g).map((part, i) => part.startsWith('**') && part.endsWith('**') ? <strong key={i}>{part.slice(2, -2)}</strong> : part)
}
function AssistantContent({ content }) {
  const nodes = []; let list = []; let ordered = false
  const flush = () => {
    if (!list.length) return
    const Tag = ordered ? 'ol' : 'ul'
    nodes.push(<Tag key={nodes.length} className="hubt-ai-rich-list">{list.map((item, i) => <li key={i}><InlineText text={item} /></li>)}</Tag>)
    list = []
  }
  String(content || '').split(/\r?\n/).forEach(raw => {
    const line = raw.trim()
    if (!line) { flush(); return }
    const bullet = /^[-•*]\s+/.test(line), number = /^\d+\.\s+/.test(line)
    if (bullet || number) {
      if (list.length && ordered !== number) flush()
      ordered = number
      list.push(line.replace(/^(?:[-•*]|\d+\.)\s+/, ''))
      return
    }
    flush()
    const heading = /^#{1,6}\s+/.test(line)
    nodes.push(heading ? <h3 key={nodes.length}><InlineText text={line.replace(/^#{1,6}\s+/, '')} /></h3> : <p key={nodes.length}><InlineText text={line} /></p>)
  })
  flush(); return nodes
}
const fallbackPrefix = 'Hiện backend đang ở chế độ dữ liệu trực tiếp vì chưa kết nối được model AI.'
const fallbackSuffix = 'Khi cấu hình provider AI, trợ lý sẽ tổng hợp và trả lời tự nhiên theo ngữ cảnh thay vì hiển thị dữ liệu thô.'
const asNumber = value => {
  const n = Number(value)
  return value && Number.isFinite(n) ? n.toLocaleString('vi-VN', { maximumFractionDigits: 2 }) : value
}
function DirectData({ content }) {
  const lines = content.split(/\r?\n/).map(v => v.trim())
  const reason = lines.find(v => v.startsWith('Lý do kết nối: '))?.slice('Lý do kết nối: '.length)
  const body = lines.filter(v => v && v !== fallbackPrefix && v !== fallbackSuffix && !v.startsWith('Lý do kết nối: '))
  return (
    <div className="a47-direct">
      <div className="a47-data-notice">
        <Database size={16} />
        <div><strong>Dữ liệu đồng bộ trực tiếp từ hệ thống HUBT</strong><span>{reason || 'Hiển thị tổng hợp từ hồ sơ đồng bộ và danh mục K31 2026.'}</span></div>
      </div>
      {body.map((line, i) => {
        const plan = line.match(/^\+ Kế hoạch (\d{4}): chỉ tiêu=(.*?), học phí=(.*?), điểm dự kiến=(.*?), nhận hồ sơ=([^,]+?)(?:, chương trình=(.*))?\.?$/)
        if (plan) {
          const [, year, quota, fee, cutoff, open, program] = plan
          const status = open.trim().replace(/\.$/, '')
          const programName = program?.replace(/\.$/, '')
          return (
            <section key={i} className="a47-admission">
              <h3>Kế hoạch tuyển sinh {year}</h3>
              <dl>
                <div><dt>Chỉ tiêu</dt><dd>{asNumber(quota)}</dd></div>
                <div><dt>Học phí</dt><dd>{asNumber(fee)}</dd></div>
                <div><dt>Điểm dự kiến</dt><dd>{asNumber(cutoff)}</dd></div>
                <div><dt>Nhận hồ sơ</dt><dd>{status === 'true' ? 'Có' : status === 'false' ? 'Không' : status}</dd></div>
              </dl>
              {programName && <p><strong>Chương trình:</strong> {programName}</p>}
            </section>
          )
        }
        const major = line.match(/^[-•]\s+(\d{7})\s+-\s+(.+)$/)
        if (major) return <div className="a47-major-line" key={i}><strong>{major[2]}</strong><span>Mã ngành {major[1]}</span></div>
        const year = line.match(/^Năm tuyển sinh trong hệ thống: \[(.*)\]\.$/)
        if (year) return <p key={i}>Năm tuyển sinh: <strong>{year[1].replace(/\bOPEN\b/g, 'Đang mở').replace(/\bCLOSED\b/g, 'Đã đóng')}</strong>.</p>
        return <AssistantContent key={i} content={line} />
      })}
      <details className="a47-raw"><summary>Xem nội dung gốc</summary><div>{content}</div></details>
    </div>
  )
}
function ReplyContent({ content }) {
  return content.startsWith(fallbackPrefix) ? <DirectData content={content} /> : <AssistantContent content={content} />
}
function BrandMark({ className = '' }) {
  return <span className={'a47-logo ' + className}><img src={logo} alt="HUBT" /></span>
}
const errorText = (error, fallback) => error?.code === 'ECONNABORTED' || error?.code === 'ETIMEDOUT' ? 'AI phản hồi quá chậm. Hãy kiểm tra lịch sử chat trước khi gửi lại.' : error?.response?.data?.message || fallback

export default function CandidateAiChatPage() {
  const { user, isParent } = useAuth()
  const [sessions, setSessions] = useState([])
  const [activeId, setActiveId] = useState(null)
  const [messages, setMessages] = useState([])
  const [text, setText] = useState('')
  const [sending, setSending] = useState(false)
  const [historyLoading, setHistoryLoading] = useState(true)
  const [messagesLoading, setMessagesLoading] = useState(false)
  const [historyOpen, setHistoryOpen] = useState(false)
  const [error, setError] = useState('')
  const [historyQuery, setHistoryQuery] = useState('')
  const [copiedId, setCopiedId] = useState(null)
  const [showBottom, setShowBottom] = useState(false)
  const [ctxStatus, setCtxStatus] = useState(null)
  const [syncEnabled, setSyncEnabled] = useState(true)
  const copyTimer = useRef(null)
  const sendLock = useRef(false), version = useRef(0)
  const scrollRef = useRef(null), textareaRef = useRef(null), historyRef = useRef(null), historyButton = useRef(null)
  const displayName = user?.fullName?.trim() || 'bạn'
  const prompts = isParent || ctxStatus?.accountRole === 'PARENT' ? parentPrompts : candidatePrompts
  const visibleSessions = sessions.filter(session => (session.title || 'Cuộc trò chuyện mới').toLocaleLowerCase('vi-VN').includes(historyQuery.trim().toLocaleLowerCase('vi-VN')))
  useEffect(() => () => clearTimeout(copyTimer.current), [])
  const disabled = sending || historyLoading || messagesLoading

  useEffect(() => {
    let live = true
    getChatContextStatus().then(s => {
      if (live && s) {
        setCtxStatus(s)
        if (s.autoSyncEnabled === false) setSyncEnabled(false)
      }
    }).catch(() => {})
    return () => { live = false }
  }, [])

  async function refreshSessions() {
    const rows = await getChatSessions()
    setSessions(rows)
    return rows
  }
  useEffect(() => {
    let live = true
    setHistoryLoading(true)
    getChatSessions().then(rows => {
      if (!live) return
      setSessions(rows)
      if (rows.length) setActiveId(rows[0].id)
    }).catch(e => { if (live) setError(errorText(e, 'Không tải được lịch sử chat.')) })
      .finally(() => { if (live) setHistoryLoading(false) })
    return () => { live = false }
  }, [])

  useEffect(() => {
    if (!activeId || sendLock.current) { setMessagesLoading(false); return }
    let live = true
    const request = ++version.current
    setMessagesLoading(true)
    setMessages([])
    getChatMessages(activeId).then(rows => {
      if (live && request === version.current) setMessages(rows.map(normalizeMessage))
    }).catch(e => { if (live && request === version.current) setError(errorText(e, 'Không tải được tin nhắn.')) })
      .finally(() => { if (live && request === version.current) setMessagesLoading(false) })
    return () => { live = false }
  }, [activeId])

  useEffect(() => {
    if (!scrollRef.current) return
    const viewport = scrollRef.current
    const last = viewport.querySelector('.hubt-ai-conversation article:last-child')
    if (!sending && last?.classList.contains('is-assistant') && last.offsetHeight > viewport.clientHeight - 70) {
      viewport.scrollTop += last.getBoundingClientRect().top - viewport.getBoundingClientRect().top - 20
    } else viewport.scrollTop = viewport.scrollHeight
    setShowBottom(viewport.scrollHeight - viewport.scrollTop - viewport.clientHeight > 80)
  }, [messages, sending, messagesLoading])

  async function copyMessage(message) {
    try {
      await navigator.clipboard.writeText(message.content)
      setCopiedId(message.id); clearTimeout(copyTimer.current)
      copyTimer.current = setTimeout(() => setCopiedId(null), 1500)
    } catch { setError('Không thể sao chép tự động. Hãy chọn và sao chép nội dung trả lời.') }
  }
  useEffect(() => {
    const el = textareaRef.current
    if (el) { el.style.height = 'auto'; el.style.height = Math.min(el.scrollHeight, 144) + 'px' }
  }, [text])
  useEffect(() => {
    if (!historyOpen) return
    const pointer = event => { if (!historyRef.current?.contains(event.target)) setHistoryOpen(false) }
    const key = event => { if (event.key === 'Escape') { setHistoryOpen(false); historyButton.current?.focus() } }
    document.addEventListener('pointerdown', pointer)
    document.addEventListener('keydown', key)
    return () => { document.removeEventListener('pointerdown', pointer); document.removeEventListener('keydown', key) }
  }, [historyOpen])

  function newChat() {
    if (sendLock.current || disabled) return
    version.current++
    setActiveId(null); setMessages([]); setText(''); setError(''); setHistoryOpen(false); setHistoryQuery('')
    requestAnimationFrame(() => textareaRef.current?.focus())
  }
  async function send(value = text) {
    const content = String(value || '').trim()
    if (!content || sendLock.current || disabled) return
    sendLock.current = true; version.current++; setSending(true); setError('')
    let sessionId = activeId
    try {
      if (!sessionId) {
        const session = await createChatSession()
        if (!session?.id) throw new Error('Không tạo được phiên chat.')
        sessionId = session.id; setActiveId(sessionId); setSessions(old => [session, ...old])
      }
      setMessages(old => [...old, { id: `local-${Date.now()}`, role: 'USER', content, createdAt: new Date().toISOString() }])
      setText('')
      const reply = await sendChatMessage(sessionId, content, syncEnabled)
      setMessages(old => [...old, normalizeMessage(reply)])
      refreshSessions().catch(() => {})
    } catch (e) {
      setError(errorText(e, 'Không gửi được câu hỏi. Bạn có thể thử lại.')); setText(content)
      if (sessionId) { try { setMessages((await getChatMessages(sessionId)).map(normalizeMessage)) } catch {} }
    } finally { sendLock.current = false; setSending(false); requestAnimationFrame(() => textareaRef.current?.focus()) }
  }

  return (
    <main className="hubt-ai-shell a47-chat">
      <header className="a47-toolbar">
        <div className="a47-toolbar-inner">
          <div className="a47-toolbar-title">
            <Link to="/candidate" className="a47-back" aria-label="Về tổng quan" title="Về tổng quan"><ArrowLeft size={18} /></Link>
            <div><h1>Trợ lý tuyển sinh AI</h1><span>Đồng bộ Học tập · DISC · HUBT-5P</span></div>
          </div>
          <div className="hubt-ai-actions">
            <button
              type="button"
              className="hubt-ai-secondary"
              aria-pressed={syncEnabled}
              onClick={() => setSyncEnabled(v => !v)}
              title="Đồng bộ điểm THPT, DISC và Top 5 ngành HUBT-5P (ẩn danh) vào AI để hỏi ngắn gọn mà trả lời chuẩn"
              style={syncEnabled ? { borderColor: '#08795d', color: '#075c46', background: '#ebf7f2' } : undefined}
            >
              <Sparkles size={16} /><span>{syncEnabled ? 'Đồng bộ hồ sơ: Bật' : 'Đồng bộ hồ sơ: Tắt'}</span>
            </button>
            <div className="hubt-ai-history-anchor" ref={historyRef}>
              <button type="button" ref={historyButton} className="hubt-ai-secondary" aria-expanded={historyOpen} aria-controls="hubt-history" onClick={() => { setHistoryOpen(v => !v); setHistoryQuery('') }}>
                <History size={17} /><span>Lịch sử</span><ChevronDown size={14} />
              </button>
              {historyOpen && (
                <section className="hubt-ai-history-popover" id="hubt-history" aria-label="Lịch sử trò chuyện">
                  <div className="a47-history-head"><h2>Cuộc trò chuyện</h2><button type="button" aria-label="Đóng lịch sử" onClick={() => setHistoryOpen(false)}><X size={18} /></button></div>
                  <label className="a47-history-search"><Search size={17} /><input aria-label="Tìm cuộc trò chuyện" placeholder="Tìm cuộc trò chuyện..." value={historyQuery} onChange={e => setHistoryQuery(e.target.value)} /></label>
                  {historyLoading ? <p>Đang tải…</p> : !visibleSessions.length ? <p>{historyQuery ? 'Không tìm thấy cuộc trò chuyện.' : 'Chưa có cuộc trò chuyện.'}</p> : (
                    <div className="hubt-ai-history-list">
                      {visibleSessions.map(session => (
                        <button type="button" key={session.id} disabled={disabled} className={activeId === session.id ? 'active' : ''} onClick={() => { setError(''); setActiveId(session.id); setHistoryOpen(false); historyButton.current?.focus() }}>
                          <span><strong>{session.title || 'Cuộc trò chuyện mới'}</strong><small>{formatDate(session.updatedAt || session.createdAt)}</small></span>
                          {activeId === session.id && <Check size={15} />}
                        </button>
                      ))}
                    </div>
                  )}
                </section>
              )}
            </div>
            <button type="button" className="hubt-ai-new" aria-label="Chat mới" disabled={disabled} onClick={newChat}><MessageCirclePlus size={18} /><span>Chat mới</span></button>
          </div>
        </div>
      </header>

      {ctxStatus && (
        <div style={{ background: '#f2f9f5', borderBottom: '1px solid #d7e7df', padding: '8px 16px' }}>
          <div style={{ maxWidth: 880, margin: '0 auto', display: 'flex', flexWrap: 'wrap', alignItems: 'center', gap: 8, fontSize: 12.5, color: '#24453d' }}>
            <span style={{ display: 'inline-flex', alignItems: 'center', gap: 5, fontWeight: 700, color: '#075c46' }}>
              <ShieldCheck size={15} /> {syncEnabled ? 'Đã đồng bộ ẩn danh cho AI:' : 'Đang tắt đồng bộ hồ sơ:'}
            </span>
            <Link to="/candidate/academic" style={{ padding: '2px 9px', borderRadius: 999, background: ctxStatus.hasAcademic ? '#def4ea' : '#fff3e8', color: ctxStatus.hasAcademic ? '#086449' : '#964b00', fontWeight: 600, textDecoration: 'none' }}>
              {ctxStatus.hasAcademic ? `Học lực ✓ (${ctxStatus.bestCombination || 'THPT'}: ${ctxStatus.bestCombinationScore ?? '—'}đ)` : 'Học lực: Chưa đủ 5 môn'}
            </Link>
            <Link to="/candidate/disc" style={{ padding: '2px 9px', borderRadius: 999, background: ctxStatus.hasDisc ? '#def4ea' : '#fff3e8', color: ctxStatus.hasDisc ? '#086449' : '#964b00', fontWeight: 600, textDecoration: 'none' }}>
              {ctxStatus.hasDisc ? `DISC ✓ (${ctxStatus.discCode || 'Đã lưu'})` : 'DISC: Chưa làm'}
            </Link>
            <Link to="/candidate/recommendations" style={{ padding: '2px 9px', borderRadius: 999, background: ctxStatus.hasRecommendations ? '#e2effc' : '#f1f4f2', color: ctxStatus.hasRecommendations ? '#104a85' : '#556862', fontWeight: 600, textDecoration: 'none' }}>
              {ctxStatus.hasRecommendations ? `HUBT-5P/ML ✓ (Top 1: ${ctxStatus.topMajorName} · ${ctxStatus.topMajorScore}/100)` : 'HUBT-5P/ML: Chưa đủ dữ liệu'}
            </Link>
          </div>
        </div>
      )}

      <section className="hubt-ai-scroll" ref={scrollRef} aria-label="Nội dung trò chuyện" onScroll={e => { const el = e.currentTarget; setShowBottom(el.scrollHeight - el.scrollTop - el.clientHeight > 80) }}>
        <div className={'hubt-ai-thread' + (!messages.length && !sending && !messagesLoading ? ' is-empty' : '')}>
          {historyLoading || messagesLoading ? (
            <div className="a47-loading" role="status"><i />Đang tải cuộc trò chuyện…</div>
          ) : !messages.length && !sending ? (
            <section className="hubt-ai-welcome">
              <BrandMark className="a47-welcome-mark" />
              <h2>Chào {displayName},<br /><em>hỏi ngắn gọn — nhận tư vấn chuẩn theo hồ sơ.</em></h2>
              <p>AI đã đồng bộ sẵn điểm THPT, kết quả DISC, ngân sách và xếp hạng HUBT-5P của bạn; không cần nhập lại điểm số khi đặt câu hỏi.</p>
              <div className="hubt-ai-prompts">
                {prompts.map(([Icon, prompt]) => (
                  <button type="button" key={prompt} disabled={disabled} onClick={() => send(prompt)}>
                    <Icon size={20} strokeWidth={1.7} /><span>{prompt}</span><ArrowUpRight size={16} className="hubt-ai-arrow" />
                  </button>
                ))}
              </div>
            </section>
          ) : (
            <div className="hubt-ai-conversation" aria-live="polite">
              {messages.map(message => {
                const isUser = message.role === 'USER'
                return (
                  <article key={message.id} className={'hubt-ai-message ' + (isUser ? 'is-user' : 'is-assistant')}>
                    {!isUser && <BrandMark className="a47-avatar hubt-ai-avatar" />}
                    <div className="hubt-ai-message__body">
                      {!isUser && <div className="hubt-ai-byline"><strong>HUBT Assistant</strong></div>}
                      <div className="hubt-ai-message__content">{isUser ? <p>{message.content}</p> : <ReplyContent content={message.content} />}</div>
                      {!isUser && (
                        <div className="a47-message-actions">
                          <button type="button" aria-label="Sao chép câu trả lời" title="Sao chép câu trả lời" onClick={() => copyMessage(message)}>
                            {copiedId === message.id ? <Check size={16} /> : <Copy size={16} />}
                            <span>{copiedId === message.id ? 'Đã sao chép' : 'Sao chép'}</span>
                          </button>
                          {message.createdAt && <time>{formatDate(message.createdAt)}</time>}
                        </div>
                      )}
                    </div>
                  </article>
                )
              })}
            </div>
          )}
          {sending && (
            <div className="hubt-ai-message is-assistant a47-thinking-row" role="status">
              <BrandMark className="hubt-ai-avatar" />
              <div className="hubt-ai-message__body">
                <div className="hubt-ai-thinking"><i /><i /><i /><span>Đang phân tích theo hồ sơ HUBT của bạn…</span></div>
              </div>
            </div>
          )}
          {error && <div className="hubt-ai-error" role="alert"><AlertCircle size={18} /><span>{error}</span></div>}
        </div>
      </section>

      <footer className="hubt-ai-composer-area">
        {showBottom && (
          <button type="button" className="a47-scroll-bottom" aria-label="Cuộn xuống cuối" onClick={() => scrollRef.current?.scrollTo({ top: scrollRef.current.scrollHeight, behavior: 'smooth' })}>
            <ArrowDown size={19} />
          </button>
        )}
        <form className="hubt-ai-composer" onSubmit={event => { event.preventDefault(); send() }}>
          <textarea
            ref={textareaRef}
            rows={1}
            value={text}
            aria-label="Câu hỏi của bạn"
            placeholder="Ví dụ: Em nên chọn ngành nào? Hoặc: So sánh CNTT và QTKD giúp em..."
            onChange={event => setText(event.target.value)}
            onKeyDown={event => { if (event.key === 'Enter' && !event.shiftKey && !event.nativeEvent.isComposing) { event.preventDefault(); send() } }}
          />
          <div className="a47-composer-bottom">
            <span>Enter để gửi · Shift + Enter để xuống dòng</span>
            <button aria-label="Gửi câu hỏi" title="Gửi câu hỏi" type="submit" disabled={!text.trim() || disabled}><ArrowUp size={22} strokeWidth={2.3} /></button>
          </div>
        </form>
        <small>AI chỉ nhận điểm số, DISC, tổ hợp và kết quả HUBT-5P ẩn danh (không gửi họ tên, email, SĐT, CCCD). Luôn đối chiếu thông tin chính thức tại tuyensinh.hubt.edu.vn.</small>
      </footer>
    </main>
  )
}
