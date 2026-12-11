import { useState } from 'react'
import { parseNumber } from '../domain/parse'

interface Props {
  value: number | null
  label: string
  unit: string
  inputMode: 'decimal' | 'numeric'
  /** Faint hint, such as last time's number. */
  placeholder?: string
  onChange: (value: number | null) => void
}

const toText = (value: number | null) => (value === null ? '' : String(value))

export default function SetInput({
  value,
  label,
  unit,
  inputMode,
  placeholder,
  onChange,
}: Props) {
  // Keep what was typed so "5." survives while the stored number is 5.
  const [text, setText] = useState(toText(value))
  // The stored number changed from outside (another tab, cleared day).
  if (parseNumber(text) !== value) setText(toText(value))

  return (
    <div className="relative">
      <input
        value={text}
        inputMode={inputMode}
        placeholder={placeholder}
        aria-label={label}
        onChange={(event) => {
          // Ignore a keystroke or paste that could not be saved: letters,
          // "1e3", "-5" or a number too long to store. A lone separator is
          // allowed so ".5" can be typed.
          const next = event.target.value
          const trimmed = next.trim()
          if (
            trimmed !== '' &&
            !/^[.,]$/.test(trimmed) &&
            parseNumber(next) === null
          )
            return
          setText(next)
          onChange(parseNumber(next))
        }}
        className="bg-sunk font-num focus:border-accent focus:bg-surface w-full rounded-lg border border-transparent py-2.5 pr-9 pl-2.5 text-base font-semibold"
      />
      <span className="text-muted pointer-events-none absolute top-1/2 right-2.5 -translate-y-1/2 text-[11px]">
        {unit}
      </span>
    </div>
  )
}
