import {
  useEffect,
  useEffectEvent,
  useRef,
  useState,
  type ReactNode,
} from 'react'
import { WEEKLY_PLAN } from '../data/templates'
import { weekdayOf } from '../domain/dates'
import { makeDay } from '../domain/factory'
import type { DayLog, PersistedState } from '../domain/types'
import { localStorageAdapter } from '../storage/localStorageAdapter'
import type { LogStorage } from '../storage/types'
import { LogContext, type SaveStatus } from './logContext'
import { dayReducer, type DayAction } from './reducer'

const SAVE_DELAY = 700

const isFull = (error: unknown) =>
  error instanceof DOMException && error.name === 'QuotaExceededError'

// Shows a full disk as plain words instead of the browser's own message.
const plain = (error: unknown) =>
  isFull(error)
    ? new Error('Storage is full. Free some space and try again.')
    : error

type Days = PersistedState['days']

interface Props {
  children: ReactNode
  storage?: LogStorage
}

export function LogProvider({
  children,
  storage = localStorageAdapter,
}: Props) {
  // null while loading, so no edit can be overwritten by the load.
  const [days, setDays] = useState<Days | null>(null)
  const [status, setStatus] = useState<SaveStatus | null>(null)
  // Drafts are kept so their exercise ids stay the same between renders.
  const [drafts] = useState(() => new Map<string, DayLog>())
  // Event handlers and timers need the newest days, not a render's copy.
  const latest = useRef<Days>({})
  const timers = useRef(new Map<string, number>())
  const failed = useRef(new Map<string, SaveStatus>())

  useEffect(() => {
    let stale = false
    void storage.load().then((state) => {
      if (stale) return
      latest.current = state.days
      setDays(state.days)
    })
    return () => {
      stale = true
    }
  }, [storage])

  const cancel = (date: string) => {
    window.clearTimeout(timers.current.get(date))
    timers.current.delete(date)
  }

  // One failed date keeps the warning up until that date is written.
  const report = () => {
    const [failure] = failed.current.values()
    setStatus(failure ?? (timers.current.size ? 'Saving…' : 'Saved'))
  }

  // Writes whatever the date holds now. A date with no day was cleared.
  // shortcut: writes to one date are not serialized, so a flush can overlap a
  // timer write still in flight. Queue them per date before adding a server adapter.
  const write = (date: string): Promise<void> => {
    timers.current.delete(date)
    const day = latest.current[date]
    const done = day ? storage.saveDay(day) : storage.deleteDay(date)
    return done.then(
      () => {
        failed.current.delete(date)
        report()
      },
      (error: unknown) => {
        failed.current.set(
          date,
          isFull(error) ? 'Storage full' : "Couldn't save",
        )
        report()
      },
    )
  }

  const unwritten = () =>
    new Set([...timers.current.keys(), ...failed.current.keys()])

  // Writes everything not yet stored, including days whose save failed.
  const flushNow = () =>
    Promise.all(
      [...unwritten()].map((date) => {
        cancel(date)
        return write(date)
      }),
    )
  const flush = useEffectEvent(() => {
    void flushNow()
  })

  // Locking the phone or closing the tab must not lose the last 700 ms.
  useEffect(() => {
    const onHide = () => {
      flush()
    }
    const onVisibility = () => {
      if (document.visibilityState === 'hidden') flush()
    }
    window.addEventListener('pagehide', onHide)
    document.addEventListener('visibilitychange', onVisibility)
    return () => {
      window.removeEventListener('pagehide', onHide)
      document.removeEventListener('visibilitychange', onVisibility)
    }
  }, [])

  // Another tab saved. Without this, the next edit here would write an old
  // copy of the day over it.
  // shortcut: a date with unsaved edits in both tabs keeps the last write.
  const sync = useEffectEvent(async () => {
    const stored = (await storage.load()).days
    const mine = unwritten()
    const next = Object.fromEntries([
      ...Object.entries(stored).filter(([date]) => !mine.has(date)),
      ...Object.entries(latest.current).filter(([date]) => mine.has(date)),
    ])
    latest.current = next
    setDays(next)
  })

  // The browser fires this only for writes made by other tabs.
  useEffect(() => {
    const onStorage = () => {
      void sync()
    }
    window.addEventListener('storage', onStorage)
    return () => {
      window.removeEventListener('storage', onStorage)
    }
  }, [])

  if (!days) return null

  const draftFor = (date: string) => {
    let draft = drafts.get(date)
    if (!draft) {
      draft = makeDay(date, WEEKLY_PLAN[weekdayOf(date)])
      drafts.set(date, draft)
    }
    return draft
  }

  const view = (date: string) => days[date] ?? draftFor(date)

  const update = (next: Days) => {
    latest.current = next
    setDays(next)
  }

  const edit = (date: string, action: DayAction) => {
    const saved = latest.current[date]
    const current = saved ?? draftFor(date)
    const next = dayReducer(current, action)
    if (next === current) return
    // Picking another session on an untouched day is not worth saving yet.
    if (!saved && action.type === 'switchSession') {
      drafts.set(date, next)
      // A new object, so the changed draft renders.
      setDays({ ...latest.current })
      return
    }
    update({ ...latest.current, [date]: { ...next, updatedAt: Date.now() } })
    cancel(date)
    timers.current.set(
      date,
      window.setTimeout(() => {
        void write(date)
      }, SAVE_DELAY),
    )
    report()
  }

  const clearDay = (date: string) => {
    cancel(date)
    drafts.delete(date)
    update(
      Object.fromEntries(
        Object.entries(latest.current).filter(([key]) => key !== date),
      ),
    )
    void write(date)
  }

  // The last 700 ms of edits are still in memory, so write them first. A file
  // that silently lacks them would look like a good backup, so refuse.
  const exportAll = async () => {
    await flushNow()
    if (failed.current.size > 0) {
      throw new Error(
        'Some edits are not saved yet, so the backup would miss them.',
      )
    }
    return storage.exportAll().catch((error: unknown) => {
      throw plain(error)
    })
  }

  // Pending edits are written first so a refused file loses nothing.
  const importAll = async (json: string) => {
    await flushNow()
    if (failed.current.size > 0) {
      throw new Error(
        'Some edits are not saved yet, so importing would lose them.',
      )
    }
    const state = await storage.importAll(json).catch((error: unknown) => {
      throw plain(error)
    })
    failed.current.clear()
    for (const date of [...timers.current.keys()]) cancel(date)
    drafts.clear()
    update(state.days)
    report()
  }

  const restorePrevious = async () => {
    const json = await storage.previous()
    if (json === null) throw new Error('No earlier log was kept.')
    await importAll(json)
  }

  return (
    <LogContext
      value={{
        days,
        view,
        edit,
        clearDay,
        exportAll,
        importAll,
        restorePrevious,
        status,
      }}
    >
      {children}
    </LogContext>
  )
}
