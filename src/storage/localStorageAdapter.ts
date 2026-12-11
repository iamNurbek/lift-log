import type { PersistedState } from '../domain/types'
import { isComplete, isNewer, migrate } from './migrate'
import type { LogStorage } from './types'

const KEY = 'liftlog:v1'
// The log as it was just before the last import. One copy, replaced each time.
const BEFORE_IMPORT = `${KEY}:before-import`

type Days = PersistedState['days']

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
 * Reads the log, applies `edit` and writes the result. Stored text that cannot
 * be fully read is backed up first, and if that fails nothing is overwritten.
 * Data from a newer version is never overwritten.
 */
// shortcut: with unreadable data and no room for its backup, every write fails.
// Add a way to download or discard it if that ever happens.
const change = (edit: (days: Days) => Days) =>
  attempt((): PersistedState => {
    const text = localStorage.getItem(KEY)
    const raw = parse(text)
    // An old cached page must not replace what a newer one wrote.
    if (isNewer(raw)) {
      throw new Error('The stored log is from a newer version of the app.')
    }
    if (text !== null && !isComplete(raw)) backUp(text)
    const state: PersistedState = { version: 1, days: edit(migrate(raw).days) }
    localStorage.setItem(KEY, JSON.stringify(state))
    return state
  })

/** Reads a backup file. Anything short of fully valid is rejected. */
function readBackup(json: string): Days {
  const raw = parse(json)
  if (isNewer(raw)) {
    throw new Error('That backup is from a newer version of Lift Log.')
  }
  if (!isComplete(raw)) {
    throw new Error('That file is not a Lift Log backup, or it is damaged.')
  }
  return migrate(raw).days
}

const read = () => migrate(parse(localStorage.getItem(KEY)))

/** Keeps the log in this browser. */
export const localStorageAdapter: LogStorage = {
  // Storage can be blocked, for example in some private modes.
  load: () => attempt(read).catch(() => migrate(null)),
  saveDay: async (day) => {
    await change((days) => ({ ...days, [day.date]: day }))
  },
  deleteDay: async (date) => {
    await change((days) =>
      Object.fromEntries(Object.entries(days).filter(([key]) => key !== date)),
    )
  },
  // A file with days missing would look like a good backup, so refuse.
  exportAll: () =>
    attempt(() => {
      const text = localStorage.getItem(KEY)
      const raw = parse(text)
      if (text !== null && !isComplete(raw)) {
        throw new Error('Some of the stored log cannot be read.')
      }
      return JSON.stringify(migrate(raw))
    }),
  previous: () => attempt(() => localStorage.getItem(BEFORE_IMPORT)),
  importAll: async (json) => {
    const imported = readBackup(json)
    // If there is no room for the old log, nothing is replaced.
    await attempt(() => {
      const text = localStorage.getItem(KEY)
      // An empty log must not leave an older copy behind as "previous".
      if (text !== null && Object.keys(read().days).length > 0) {
        localStorage.setItem(BEFORE_IMPORT, text)
      } else localStorage.removeItem(BEFORE_IMPORT)
    })
    return change(() => imported)
  },
}
