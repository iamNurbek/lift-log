import type { PersistedState } from '../domain/types'
import { isComplete, migrate } from './migrate'
import type { LogStorage } from './types'

const KEY = 'liftlog:v1'

// Runs `work` now and turns a throw into a rejected promise.
const attempt = <T>(work: () => T) =>
  new Promise<T>((resolve) => {
    resolve(work())
  })

function parse(text: string | null): unknown {
  if (text === null) return null
  try {
    return JSON.parse(text) as unknown
  } catch {
    return null
  }
}

/** Copies `text` to the first free backup key. Older copies are never replaced. */
function backUp(text: string) {
  for (let n = 1; ; n++) {
    const key = `${KEY}:backup:${String(n)}`
    const old = localStorage.getItem(key)
    if (old === text) return
    if (old === null) {
      localStorage.setItem(key, text)
      return
    }
  }
}

/**
 * Reads the log, applies `edit` and writes it back. Stored text that cannot be
 * fully read is backed up first, and if that fails nothing is overwritten.
 */
const change = (edit: (days: PersistedState['days']) => void) =>
  attempt(() => {
    const text = localStorage.getItem(KEY)
    const raw = parse(text)
    if (text !== null && !isComplete(raw)) backUp(text)
    const state = migrate(raw)
    edit(state.days)
    localStorage.setItem(KEY, JSON.stringify(state))
  })

/** Keeps the log in this browser. Export and import are not built yet. */
export const localStorageAdapter: Pick<
  LogStorage,
  'load' | 'saveDay' | 'deleteDay'
> = {
  // Storage can be blocked, for example in some private modes.
  load: () =>
    attempt(() => migrate(parse(localStorage.getItem(KEY)))).catch(() =>
      migrate(null),
    ),
  saveDay: (day) =>
    change((days) => {
      days[day.date] = day
    }),
  deleteDay: (date) =>
    change((days) => {
      // eslint-disable-next-line @typescript-eslint/no-dynamic-delete
      delete days[date]
    }),
}
