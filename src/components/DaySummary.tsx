import { loggedSets } from '../domain/factory'
import { useLog } from '../state/logContext'
import ConfirmButton from './ConfirmButton'

export default function DaySummary({ date }: { date: string }) {
  const { days, view, clearDay } = useLog()
  const count = loggedSets(view(date))

  return (
    <div className="flex items-center justify-between">
      <p className="text-muted text-[13px]">
        <b className="font-num text-ink font-semibold">{count}</b>{' '}
        {count === 1 ? 'set' : 'sets'} logged
      </p>
      {/* Nothing to clear until the day has been edited. */}
      {days[date] && (
        <ConfirmButton
          label="Clear this day"
          armedLabel="Tap again to clear this day"
          onConfirm={() => {
            clearDay(date)
          }}
        />
      )}
    </div>
  )
}
