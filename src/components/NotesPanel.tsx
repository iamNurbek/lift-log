import { useState } from 'react'
import { useLog } from '../state/logContext'

export default function NotesPanel({ date }: { date: string }) {
  const { view, edit } = useLog()
  const stored = view(date).notes
  // Keep the typed text locally so the caret stays put while the log updates.
  const [text, setText] = useState(stored)
  // The stored notes changed from outside (another day, cleared day).
  if (text !== stored) setText(stored)

  return (
    <section className="border-line bg-surface flex flex-col gap-2 rounded-xl border px-3 pt-3 pb-3">
      <label htmlFor="day-notes" className="text-[15px] font-semibold">
        Notes
      </label>
      <textarea
        id="day-notes"
        rows={3}
        value={text}
        placeholder="How the session went, energy, anything that felt off"
        onChange={(event) => {
          setText(event.target.value)
          edit(date, { type: 'setNotes', notes: event.target.value })
        }}
        className="bg-sunk focus:border-accent focus:bg-surface placeholder:text-muted w-full resize-y rounded-lg border border-transparent p-2.5 text-base"
      />
    </section>
  )
}
