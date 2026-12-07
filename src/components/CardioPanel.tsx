import { CARDIO_KINDS } from '../data/templates'
import { useLog } from '../state/logContext'
import ConfirmButton from './ConfirmButton'
import SetInput from './SetInput'

export default function CardioPanel({ date }: { date: string }) {
  const { view, edit } = useLog()
  const { cardio, type } = view(date)

  if (!cardio) {
    return (
      <button
        type="button"
        onClick={() => {
          edit(date, { type: 'addCardio' })
        }}
        className="border-line bg-surface hover:text-ink text-muted min-h-11 self-start rounded-lg border px-3 text-[13px] font-medium"
      >
        + Add cardio
      </button>
    )
  }

  // A saved kind that is not in the list (older data) stays selectable.
  const kinds = (CARDIO_KINDS as readonly string[]).includes(cardio.kind)
    ? CARDIO_KINDS
    : [cardio.kind, ...CARDIO_KINDS]
  const setValue = (field: 'min' | 'dist') => (value: number | null) => {
    edit(date, { type: 'setCardioValue', field, value })
  }

  return (
    <section className="border-line bg-surface flex flex-col gap-2 rounded-xl border px-3 pt-3 pb-2.5">
      <div className="flex items-center gap-2">
        <h2 className="flex-1 text-[15px] font-semibold">Cardio</h2>
        {type !== 'cardio' && (
          <ConfirmButton
            label="Remove"
            armedLabel="Tap again to remove"
            onConfirm={() => {
              edit(date, { type: 'removeCardio' })
            }}
          />
        )}
      </div>
      <div className="grid grid-cols-[1.4fr_1fr_1fr] gap-1.5">
        <select
          aria-label="Cardio type"
          value={cardio.kind}
          onChange={(event) => {
            edit(date, { type: 'setCardioKind', kind: event.target.value })
          }}
          className="bg-sunk focus:border-accent focus:bg-surface w-full rounded-lg border border-transparent px-2.5 py-2.5 text-base font-semibold"
        >
          {kinds.map((kind) => (
            <option key={kind}>{kind}</option>
          ))}
        </select>
        <SetInput
          value={cardio.min}
          label="Cardio minutes"
          unit="min"
          inputMode="numeric"
          onChange={setValue('min')}
        />
        <SetInput
          value={cardio.dist}
          label="Cardio miles"
          unit="mi"
          inputMode="decimal"
          onChange={setValue('dist')}
        />
      </div>
    </section>
  )
}
