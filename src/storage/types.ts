import type { DayLog, PersistedState } from '../domain/types'

/**
 * Where the log is kept. Components never touch the browser's storage
 * directly, so a server-backed version can replace it later.
 */
export interface LogStorage {
  load(): Promise<PersistedState>
  saveDay(day: DayLog): Promise<void>
  deleteDay(date: string): Promise<void>
  /** Everything as a JSON string. */
  exportAll(): Promise<string>
  /** The log as it was before the last import, or null if none. */
  previous(): Promise<string | null>
  /** Validates the file first, then replaces everything. */
  importAll(json: string): Promise<PersistedState>
}
