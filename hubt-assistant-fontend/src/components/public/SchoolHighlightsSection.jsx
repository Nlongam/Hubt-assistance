import {
  BriefcaseBusiness,
  CalendarDays,
  GraduationCap,
  UsersRound,
  UserRoundCheck,
} from 'lucide-react'

const items = [
  {
    value: '27',
    label: 'Năm hoạt động',
    icon: CalendarDays,
  },
  {
    value: '122.700',
    label: 'Tổng số học viên và sinh viên',
    icon: UsersRound,
  },
  {
    value: '95%',
    label: 'Tỷ lệ có việc làm ngay sau khi tốt nghiệp',
    icon: BriefcaseBusiness,
  },
  {
    value: '30.000',
    label: 'Quy mô đào tạo sinh viên các hệ',
    icon: GraduationCap,
  },
  {
    value: '1.116',
    label: 'Đội ngũ giảng dạy – giảng viên cơ hữu',
    icon: UserRoundCheck,
  },
]

export default function SchoolHighlightsSection() {
  return (
    <section className="school-highlights">
      <div className="school-highlights__curve" />

      <div className="school-highlights__inner">
        <div className="school-highlights__title">
          <i />
          <div>
            <span>DẤU ẤN HUBT</span>
            <h2>Những con số nổi bật</h2>
          </div>
          <i />
        </div>

        <div className="school-highlights__grid">
          {items.map((item) => {
            const Icon = item.icon

            return (
              <article key={item.label}>
                <span className="school-highlights__icon">
                  <Icon />
                </span>
                <strong>{item.value}</strong>
                <p>{item.label}</p>
              </article>
            )
          })}
        </div>
      </div>
    </section>
  )
}
