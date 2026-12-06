import { parseYmd } from '../domain/dates'

interface Props {
  selected: string
  onSelect: (date: string) => void
}

export default function JumpToDate({ selected, onSelect }: Props) {
  return (
    <div className="text-muted mt-2 flex items-center justify-end gap-2 text-xs">
      <label htmlFor="jump-date">Jump to date</label>
      <input
        id="jump-date"
        type="date"
        value={selected}
        onChange={(event) => {
          // A desktop date input emits '' or a year like 0002 while typing.
          try {
            parseYmd(event.target.value)
          } catch {
            return
          }
          onSelect(event.target.value)
        }}
        className="border-line bg-surface text-ink min-h-11 rounded-md border px-2 text-base"
      />
    </div>
  )
}
