import {
  ArrowUpRight,
  BadgeCheck,
  CalendarDays,
  Newspaper,
} from 'lucide-react'
import {
  useEffect,
  useState,
} from 'react'
import campus from '../../assets/hubt-home-campus.jpg'
import { getOfficialHubtNews } from '../../services/officialNewsApi'

export default function OfficialNewsSection() {
  const [data, setData] = useState({
    items: [],
  })
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    let alive = true

    getOfficialHubtNews()
      .then((result) => {
        if (alive) {
          setData(result || { items: [] })
        }
      })
      .catch(() => {
        if (alive) {
          setData({ items: [] })
        }
      })
      .finally(() => {
        if (alive) setLoading(false)
      })

    return () => {
      alive = false
    }
  }, [])

  if (!loading && !data.items?.length) {
    return null
  }

  return (
    <section className="official-news">
      <div className="official-news__heading">
        <div className="official-news__title">
          <span>
            <Newspaper />
          </span>

          <div>
            <small>
              CẬP NHẬT CHÍNH THỐNG
            </small>

            <h2>
              Thông tin mới từ Nhà trường
            </h2>
          </div>
        </div>

        <div className="official-news__verified">
          <BadgeCheck />
          Nguồn chính thức HUBT
        </div>
      </div>

      <div className="official-news__line">
        <i />
        <span />
        <i />
      </div>

      <div className="official-news__grid">
        {(loading
          ? Array.from({ length: 4 })
          : data.items.slice(0, 4)
        ).map((item, index) =>
          loading ? (
            <div
              key={index}
              className="official-news-card official-news-card--skeleton"
            />
          ) : (
            <a
              key={item.id}
              className={`official-news-card official-news-card--${item.tone || 'green'}`}
              href={item.url}
              target="_blank"
              rel="noreferrer"
            >
              <div className="official-news-card__media">
                <img
                  src={campus}
                  alt=""
                  className={`official-news-card__image image-${index + 1}`}
                />

                <div className="official-news-card__shade" />

                <span className="official-news-card__category">
                  {item.category}
                </span>

                <div className="official-news-card__date">
                  <strong>{item.day}</strong>
                  <span>{item.month}</span>
                </div>
              </div>

              <div className="official-news-card__body">
                <h3>{item.title}</h3>

                <p>{item.summary}</p>

                <footer>
                  <span>
                    <CalendarDays />
                    {item.date}
                  </span>

                  <span>
                    {item.source}
                    <ArrowUpRight />
                  </span>
                </footer>
              </div>
            </a>
          )
        )}
      </div>

      <div className="official-news__bottom">
        <div>
          <BadgeCheck />
          Nội dung dẫn về website chính thức của
          Trường Đại học Kinh doanh và Công nghệ
          Hà Nội.
        </div>

        <a
          href="https://hubt.edu.vn/"
          target="_blank"
          rel="noreferrer"
        >
          Xem thêm tại hubt.edu.vn
          <ArrowUpRight />
        </a>
      </div>
    </section>
  )
}
