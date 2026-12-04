import { createContext, useContext } from 'react'
import type { DayLog, PersistedState } from '../domain/types'
import type { DayAction } from './reducer'

export type SaveStatus = 'Saving…' | 'Saved' | "Couldn't save" | 'Storage full'

export interface Log {
  /** Saved days only, by date. */
  days: PersistedState['days']
  /** The saved day, or an unsaved draft of the planned session. */
  view: (date: string) => DayLog
  edit: (date: string, action: DayAction) => void
  clearDay: (date: string) => void
  /** null until something has been edited. */
  status: SaveStatus | null
}

export const LogContext = createContext<Log | null>(null)

export function useLog(): Log {
  const log = useContext(LogContext)
  if (!log) throw new Error('useLog needs a LogProvider above it')
  return log
}
