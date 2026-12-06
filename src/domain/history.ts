import type { DayLog, SetEntry } from './types'

export interface LastTime {
  /** Date of the earlier session, YYYY-MM-DD. */
  date: string
  /** Only the sets that had a weight or reps logged, in order. */
  sets: SetEntry[]
  /** Every set in its original position, so set 3 lines up with set 3. */
  slots: SetEntry[]
}

const normalize = (name: string) => name.trim().toLowerCase()

export const isLogged = (set: SetEntry) => set.w !== null || set.r !== null

/**
 * The most recent log of an exercise strictly before `before`.
 * Names match case-insensitively after trimming, so "lat pulldown " finds
 * "Lat Pulldown". Days where the exercise has no logged sets are skipped.
 */
export function lastFor(
  days: Readonly<Record<string, DayLog>>,
  name: string,
  before: string,
): LastTime | null {
  const key = normalize(name)
  if (key === '') return null

  // YYYY-MM-DD strings compare in date order, so one pass finds the latest.
  let latest: LastTime | null = null
  for (const [date, day] of Object.entries(days)) {
    if (date >= before || (latest && date <= latest.date)) continue
    // A day can hold the same name twice, so skip an unlogged one.
    const exercise = day.exercises.find(
      (e) => normalize(e.name) === key && e.sets.some(isLogged),
    )
    if (exercise)
      latest = {
        date,
        sets: exercise.sets.filter(isLogged),
        slots: exercise.sets,
      }
  }
  return latest
}

/** "75×8 · BW×12 · 80×?" */
export function formatSets(sets: readonly SetEntry[]): string {
  return sets
    .map(
      (s) =>
        `${s.w === null ? 'BW' : String(s.w)}×${s.r === null ? '?' : String(s.r)}`,
    )
    .join(' · ')
}
