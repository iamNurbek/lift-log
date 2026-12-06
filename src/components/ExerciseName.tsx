import { useState } from 'react'

interface Props {
  name: string
  onRename: (name: string) => void
}

/** Looks like a heading. Tap it to swap in another machine or movement. */
export default function ExerciseName({ name, onRename }: Props) {
  const [draft, setDraft] = useState(name)
  const [seen, setSeen] = useState(name)
  // Follow the stored name when it changes from outside.
  if (name !== seen) {
    setSeen(name)
    setDraft(name)
  }

  return (
    <input
      value={draft}
      aria-label="Exercise name (tap to swap)"
      onChange={(event) => {
        setDraft(event.target.value)
      }}
      onBlur={() => {
        const next = draft.trim()
        // An empty name keeps the old one. Showing the trimmed text also
        // covers a rename that changes nothing, like "Foo" to "Foo ".
        setDraft(next === '' ? name : next)
        if (next !== '') onRename(next)
      }}
      onKeyDown={(event) => {
        if (event.key === 'Enter') event.currentTarget.blur()
      }}
      className="font-display hover:border-muted focus:border-accent min-h-11 min-w-0 flex-1 border-b border-dashed border-transparent bg-transparent text-xl leading-tight font-bold uppercase"
    />
  )
}
