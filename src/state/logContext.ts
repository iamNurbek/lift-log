import { createContext, useContext } from 'react'
import type { DayLog, PersistedState } from '../domain/types'
import type { DayAction } from './reducer'

export type SaveStatus = 'Saving…' | 'Saved' | "Couldn't save" | 'Storage full'

export interface Log {
  /** Stored and edited days by date, including any still waiting to save. */
  days: PersistedState['days']
  /** The saved day, or an unsaved draft of the planned session. */
  view: (date: string) => DayLog
  edit: (date: string, action: DayAction) => void
  clearDay: (date: string) => void
  /** Saves pending edits, then returns everything as a JSON string. */
  exportAll: () => Promise<string>
  /** Saves pending edits, then replaces everything with the backup file. */
  importAll: (json: string) => Promise<void>
  /** Swaps back to the log kept by the last import. */
  restorePrevious: () => Promise<void>
  /** null until something has been edited. */
  status: SaveStatus | null
}

export const LogContext = createContext<Log | null>(null)

export function useLog(): Log {
  const log = useContext(LogContext)
  if (!log) throw new Error('useLog needs a LogProvider above it')
  return log
}
