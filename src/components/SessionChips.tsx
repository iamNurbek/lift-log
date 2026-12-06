import { useState } from 'react'
import { SESSION_ORDER, SESSIONS } from '../data/templates'
import { loggedSets, makeDay } from '../domain/factory'
import type { SessionType } from '../domain/types'
import { useLog } from '../state/logContext'

/** Render with `key={date}` so a pending switch never follows you to another day. */
export default function SessionChips({ date }: { date: string }) {
  const { view, edit } = useLog()
  const [pending, setPending] = useState<SessionType | null>(null)
  const day = view(date)
  const logged = loggedSets(day)

  const switchTo = (type: SessionType) => {
    edit(date, { type: 'switchSession', fresh: makeDay(date, type) })
    setPending(null)
  }

  const choose = (type: SessionType) => {
    if (type === day.type) setPending(null)
    // Switching drops typed sets, so ask first.
    else if (logged > 0) setPending(type)
    else switchTo(type)
  }

  return (
    <>
      <div role="group" aria-label="Session" className="flex flex-wrap gap-1.5">
        {SESSION_ORDER.map((type) => {
          const active = type === day.type
          return (
            <button
              key={type}
              type="button"
              aria-pressed={active}
              onClick={() => {
                choose(type)
              }}
              className={`min-h-11 rounded-full border px-3 text-[13px] font-medium ${
                active ? 'border-ink bg-ink text-bg' : 'border-line bg-surface'
              }`}
            >
              {SESSIONS[type].label}
            </button>
          )
        })}
      </div>
      {pending && (
        <div
          role="alert"
          className="bg-sunk flex flex-wrap items-center gap-2 rounded-[10px] px-3 py-2.5 text-[13px]"
        >
          <span className="flex-[1_1_180px]">
            Switch to {SESSIONS[pending].label}? This clears the {logged}{' '}
            {logged === 1 ? 'set' : 'sets'} logged for this day.
          </span>
          <button
            type="button"
            onClick={() => {
              setPending(null)
            }}
            className="border-line bg-surface min-h-11 rounded-lg border px-3 font-semibold"
          >
            Keep
          </button>
          <button
            type="button"
            onClick={() => {
              switchTo(pending)
            }}
            className="border-accent bg-accent text-on-accent min-h-11 rounded-lg border px-3 font-semibold"
          >
            Switch
          </button>
        </div>
      )}
    </>
  )
}
