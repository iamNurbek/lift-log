import { loggedSets } from '../domain/factory'
import { useLog } from '../state/logContext'

export default function DaySummary({ date }: { date: string }) {
  const { view } = useLog()
  const count = loggedSets(view(date))

  return (
    <p className="text-muted text-[13px]">
      <b className="font-num text-ink font-semibold">{count}</b>{' '}
      {count === 1 ? 'set' : 'sets'} logged
    </p>
  )
}
