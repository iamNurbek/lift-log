import { formatSets, isLogged, lastFor } from '../domain/history'
import { shortDate } from '../domain/format'
import { progressionHint } from '../domain/progression'
import type { ExerciseLog } from '../domain/types'
import { useLog } from '../state/logContext'
import ConfirmButton from './ConfirmButton'
import ExerciseName from './ExerciseName'
import SetInput from './SetInput'

interface Props {
  date: string
  exercise: ExerciseLog
}

export default function ExerciseCard({ date, exercise }: Props) {
  const { days, edit } = useLog()
  const last = lastFor(days, exercise.name, date)
  const lastSet = exercise.sets.at(-1)
  const lastSetLogged = lastSet !== undefined && isLogged(lastSet)
  const removeSet = () => {
    edit(date, { type: 'removeSet', exerciseId: exercise.id })
  }
  const hint = progressionHint(last, exercise.sets.length, exercise.target)

  return (
    <section
      aria-label={exercise.name}
      className="border-line bg-surface flex flex-col gap-2 rounded-xl border px-3 pt-3 pb-2.5"
    >
      <div className="flex items-center gap-2">
        <ExerciseName
          name={exercise.name}
          onRename={(name) => {
            edit(date, {
              type: 'renameExercise',
              exerciseId: exercise.id,
              name,
            })
          }}
        />
        <span className="bg-sunk font-num text-muted flex-none rounded-md px-1.5 py-0.5 text-xs whitespace-nowrap">
          {exercise.sets.length} × {exercise.target}
        </span>
      </div>
      <p className="text-muted text-[12.5px]">
        {last ? (
          <>
            Last ({shortDate(last.date)}):{' '}
            <b className="font-num text-ink font-medium">
              {formatSets(last.sets)}
            </b>
          </>
        ) : (
          'No previous log for this one yet.'
        )}
      </p>
      {hint && (
        <p className="bg-good-soft text-good rounded-lg px-2.5 py-1.5 text-[13px] font-medium">
          {hint}
        </p>
      )}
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
                placeholder={String(last?.slots[index]?.w ?? '')}
                onChange={setValue('w')}
              />
              <span className="text-muted text-center">×</span>
              <SetInput
                value={set.r}
                label={`Set ${String(number)} reps`}
                unit="reps"
                inputMode="numeric"
                placeholder={String(last?.slots[index]?.r ?? '')}
                onChange={setValue('r')}
              />
            </div>
          )
        })}
      </div>
      <div className="flex items-center gap-1">
        <FooterButton
          onClick={() => {
            edit(date, { type: 'addSet', exerciseId: exercise.id })
          }}
        >
          + Set
        </FooterButton>
        {lastSetLogged ? (
          // Removing drops typed numbers, so ask first.
          <ConfirmButton
            label="− Set"
            armedLabel="Tap again to remove set"
            disabled={exercise.sets.length <= 1}
            onConfirm={removeSet}
          />
        ) : (
          <FooterButton
            disabled={exercise.sets.length <= 1}
            onClick={removeSet}
          >
            − Set
          </FooterButton>
        )}
        <span className="flex-1" />
        <ConfirmButton
          label="Remove"
          armedLabel="Tap again to remove"
          onConfirm={() => {
            edit(date, { type: 'removeExercise', exerciseId: exercise.id })
          }}
        />
      </div>
    </section>
  )
}

function FooterButton({
  onClick,
  disabled,
  children,
}: {
  onClick: () => void
  disabled?: boolean
  children: string
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      disabled={disabled}
      className="text-muted hover:text-ink disabled:hover:text-muted min-h-11 rounded-lg px-3 text-[13px] font-medium disabled:opacity-40"
    >
      {children}
    </button>
  )
}
