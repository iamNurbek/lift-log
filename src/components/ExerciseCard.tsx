import type { ExerciseLog } from '../domain/types'
import { useLog } from '../state/logContext'
import SetInput from './SetInput'

interface Props {
  date: string
  exercise: ExerciseLog
}

export default function ExerciseCard({ date, exercise }: Props) {
  const { edit } = useLog()

  return (
    <section className="border-line bg-surface flex flex-col gap-2 rounded-xl border px-3 pt-3 pb-2.5">
      <div className="flex items-start gap-2">
        <h3 className="font-display min-w-0 flex-1 text-xl leading-tight font-bold uppercase">
          {exercise.name}
        </h3>
        <span className="bg-sunk font-num text-muted mt-0.5 flex-none rounded-md px-1.5 py-0.5 text-xs whitespace-nowrap">
          {exercise.sets.length} × {exercise.target}
        </span>
      </div>
      <div className="flex flex-col gap-1.5">
        {exercise.sets.map((set, index) => {
          const number = index + 1
          const setValue = (field: 'w' | 'r') => (value: number | null) => {
            edit(date, {
              type: 'setValue',
              exerciseId: exercise.id,
              setIndex: index,
              field,
              value,
            })
          }
          return (
            <div
              key={index}
              className="grid grid-cols-[26px_1fr_14px_1fr] items-center gap-1.5"
            >
              <span className="font-num text-muted text-center text-xs">
                {number}
              </span>
              <SetInput
                value={set.w}
                label={`Set ${String(number)} weight`}
                unit="lb"
                inputMode="decimal"
                onChange={setValue('w')}
              />
              <span className="text-muted text-center">×</span>
              <SetInput
                value={set.r}
                label={`Set ${String(number)} reps`}
                unit="reps"
                inputMode="numeric"
                onChange={setValue('r')}
              />
            </div>
          )
        })}
      </div>
    </section>
  )
}
