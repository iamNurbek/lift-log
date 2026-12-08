import { SESSIONS } from '../data/templates'
import { addDays } from '../domain/dates'
import { hasContent } from '../domain/factory'
import { dayLabel, weekdayShort } from '../domain/format'
import { weekDates } from '../domain/week'
import { useLog } from '../state/logContext'

interface Props {
  /** The date being edited. The strip shows its Monday to Sunday week. */
  selected: string
  today: string
  onSelect: (date: string) => void
}

export default function WeekStrip({ selected, today, onSelect }: Props) {
  const { view } = useLog()

  return (
    <div className="mt-2.5 flex items-center gap-1.5">
      <WeekArrow
        label="Previous week"
        onClick={() => {
          onSelect(addDays(selected, -7))
        }}
      >
        ‹
      </WeekArrow>
      <div className="grid min-w-0 flex-1 grid-cols-7 gap-1">
        {weekDates(selected).map((date) => {
          const day = view(date)
          const done = hasContent(day)
          const isSelected = date === selected
          const label = SESSIONS[day.type].short
          return (
            <button
              key={date}
              type="button"
              aria-label={`${dayLabel(date)}, ${label}${done ? ', logged' : ''}`}
              aria-pressed={isSelected}
              aria-current={date === today ? 'date' : undefined}
              onClick={() => {
                onSelect(date)
              }}
              className={`flex min-h-[52px] min-w-0 flex-col items-center gap-px rounded-lg border px-0.5 pt-1 pb-1.5 ${
                isSelected
                  ? 'border-accent bg-accent text-on-accent'
                  : 'bg-surface border-transparent'
              }`}
            >
              <span
                className={`text-[11px] tracking-[0.08em] uppercase ${isSelected ? '' : 'text-muted'}`}
              >
                {weekdayShort(date)}
              </span>
              <span
                className={`font-num text-[15px] font-semibold ${date === today && !isSelected ? 'text-accent' : ''}`}
              >
                {Number(date.slice(8))}
              </span>
              <span
                className={`flex max-w-full items-center gap-0.5 text-[11px] whitespace-nowrap ${
                  isSelected
                    ? ''
                    : done
                      ? 'text-good font-semibold'
                      : 'text-muted'
                }`}
              >
                {done && (
                  <svg
                    viewBox="0 0 12 12"
                    aria-hidden="true"
                    className="size-2 shrink-0 fill-none stroke-current stroke-2"
                  >
                    <path d="m2 6.5 2.5 2.5L10 3.5" />
                  </svg>
                )}
                <span className="truncate">{label}</span>
              </span>
            </button>
          )
        })}
      </div>
      <WeekArrow
        label="Next week"
        onClick={() => {
          onSelect(addDays(selected, 7))
        }}
      >
        ›
      </WeekArrow>
    </div>
  )
}

function WeekArrow({
  label,
  onClick,
  children,
}: {
  label: string
  onClick: () => void
  children: string
}) {
  return (
    <button
      type="button"
      aria-label={label}
      onClick={onClick}
      className="text-muted hover:bg-sunk h-[52px] w-11 flex-none rounded-lg text-xl"
    >
      {children}
    </button>
  )
}
