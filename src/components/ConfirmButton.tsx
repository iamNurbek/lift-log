import { useEffect, useRef, useState } from 'react'

interface Props {
  label: string
  armedLabel: string
  onConfirm: () => void
  disabled?: boolean
}

/** First tap arms it, the second tap acts, and a tap anywhere else disarms. */
export default function ConfirmButton({
  label,
  armedLabel,
  onConfirm,
  disabled,
}: Props) {
  const [armed, setArmed] = useState(false)
  const ref = useRef<HTMLButtonElement>(null)

  useEffect(() => {
    if (!armed) return
    // Safari does not focus buttons on tap, so listen for taps as well as focus.
    const disarm = (event: Event) => {
      if (!ref.current?.contains(event.target as Node)) setArmed(false)
    }
    document.addEventListener('pointerdown', disarm)
    document.addEventListener('focusin', disarm)
    return () => {
      document.removeEventListener('pointerdown', disarm)
      document.removeEventListener('focusin', disarm)
    }
  }, [armed])

  return (
    <>
      <button
        ref={ref}
        type="button"
        disabled={disabled}
        onClick={() => {
          if (armed) {
            setArmed(false)
            onConfirm()
          } else setArmed(true)
        }}
        className={`hover:text-ink disabled:hover:text-muted min-h-11 rounded-lg px-3 text-[13px] font-medium disabled:opacity-40 ${armed ? 'text-danger' : 'text-muted'}`}
      >
        {armed ? armedLabel : label}
      </button>
      {/* Screen readers do not announce a changed button label on their own. */}
      <span aria-live="polite" className="sr-only">
        {armed ? armedLabel : ''}
      </span>
    </>
  )
}
