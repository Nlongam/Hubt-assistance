import {
  ArrowRight,
  BellRing,
  CalendarClock,
  Megaphone,
  Sparkles,
  X,
} from 'lucide-react'
import {
  useCallback,
  useEffect,
  useRef,
  useState,
} from 'react'
import {
  createPortal,
} from 'react-dom'
import {
  useNavigate,
} from 'react-router-dom'
import {
  getActivePublicAnnouncements,
} from '../../services/announcementApi'
import './PublicAnnouncementModal.v13.css'

export default function PublicAnnouncementModal() {
  const navigate =
    useNavigate()

  const dismissedIds =
    useRef(new Set())

  const [current, setCurrent] =
    useState(null)

  const [open, setOpen] =
    useState(false)

  const refresh =
    useCallback(async () => {
      try {
        const rows =
          await getActivePublicAnnouncements()

        const now = Date.now()

        const active =
          (rows || [])
            .filter((item) => {
              const start =
                item?.startAt
                  ? new Date(
                      item.startAt
                    ).getTime()
                  : -Infinity

              const end =
                item?.endAt
                  ? new Date(
                      item.endAt
                    ).getTime()
                  : Infinity

              return (
                now >= start &&
                now < end &&
                !dismissedIds.current.has(
                  item.id
                )
              )
            })
            .sort(
              (a, b) =>
                Number(
                  b.priority || 0
                ) -
                Number(
                  a.priority || 0
                )
            )

        if (active.length) {
          setCurrent(active[0])
          setOpen(true)
        } else {
          setCurrent(null)
          setOpen(false)
        }
      } catch {
        /*
         * Trang chủ vẫn hoạt động nếu API thông báo
         * tạm thời lỗi. Không làm crash public site.
         */
      }
    }, [])

  useEffect(() => {
    refresh()

    const onFocus = () =>
      refresh()

    const onVisibility = () => {
      if (
        document.visibilityState ===
        'visible'
      ) {
        refresh()
      }
    }

    window.addEventListener(
      'focus',
      onFocus
    )

    document.addEventListener(
      'visibilitychange',
      onVisibility
    )

    const timer =
      window.setInterval(
        refresh,
        30000
      )

    return () => {
      window.removeEventListener(
        'focus',
        onFocus
      )

      document.removeEventListener(
        'visibilitychange',
        onVisibility
      )

      window.clearInterval(
        timer
      )
    }
  }, [refresh])

  useEffect(() => {
    if (!open) return undefined

    const previous =
      document.body.style.overflow

    document.body.style.overflow =
      'hidden'

    return () => {
      document.body.style.overflow =
        previous
    }
  }, [open])

  if (
    !open ||
    !current
  ) {
    return null
  }

  const endText =
    current.endAt
      ? new Date(
          current.endAt
        ).toLocaleString(
          'vi-VN',
          {
            dateStyle:'short',
            timeStyle:'short',
          }
        )
      : ''

  function close() {
    if (current?.id) {
      dismissedIds.current.add(
        current.id
      )
    }

    setOpen(false)
  }

  function action() {
    const url =
      current.buttonUrl

    if (!url) {
      close()
      return
    }

    if (
      /^https?:\/\//i.test(
        url
      )
    ) {
      window.open(
        url,
        '_blank',
        'noopener,noreferrer'
      )

      close()
      return
    }

    close()
    navigate(url)
  }

  return createPortal(
    <div
      className="hubt-announcement-overlay"
      role="dialog"
      aria-modal="true"
      aria-label={
        current.title
      }
    >
      <article className={`hubt-announcement-card type-${String(
        current.type ||
        'INFORMATION'
      ).toLowerCase()}`}>
        <button
          className="hubt-announcement-close"
          onClick={close}
          aria-label="Đóng thông báo"
        >
          <X />
        </button>

        <div className="hubt-announcement-art">
          {current.imageUrl ? (
            <img
              src={
                current.imageUrl
              }
              alt=""
            />
          ) : (
            <>
              <span className="hubt-announcement-star star-1">
                <Sparkles />
              </span>

              <span className="hubt-announcement-star star-2">
                <Sparkles />
              </span>

              <div className="hubt-announcement-megaphone">
                <Megaphone />
              </div>
            </>
          )}
        </div>

        <div className="hubt-announcement-content">
          <span className="hubt-announcement-label">
            <BellRing />
            {current.badgeText ||
             'Thông báo HUBT'}
          </span>

          <h2>
            {current.title}
          </h2>

          <p>
            {current.message}
          </p>

          {endText && (
            <div className="hubt-announcement-until">
              <CalendarClock />
              Hiển thị đến
              <strong>
                {endText}
              </strong>
            </div>
          )}

          <div className="hubt-announcement-buttons">
            {current.buttonLabel &&
             current.buttonUrl && (
              <button
                className="primary"
                onClick={action}
              >
                {current.buttonLabel}
                <ArrowRight />
              </button>
            )}

            <button
              className="secondary"
              onClick={close}
            >
              Đã hiểu
            </button>
          </div>
        </div>
      </article>
    </div>,
    document.body
  )
}
