import { SESSIONS, WEEKLY_PLAN } from '../data/templates'
import { weekdayOf } from '../domain/dates'
import { dayLabel, relativeDay } from '../domain/format'
import { useLog } from '../state/logContext'

interface Props {
  date: string
  today: string
}

export default function DayHeader({ date, today }: Props) {
  const { view } = useLog()
  const planned = WEEKLY_PLAN[weekdayOf(date)]
  const status =
    view(date).type === planned
      ? 'On plan'
      : `Planned: ${SESSIONS[planned].label}`
  const relative = relativeDay(date, today)

  return (
    <div>
      <h2 className="font-display text-[30px] leading-none font-bold tracking-[0.01em] uppercase">
        {dayLabel(date)}
      </h2>
      <p className="text-muted mt-1 text-[13px]">
        {relative ? `${relative} · ${status}` : status}
      </p>
    </div>
  )
}
