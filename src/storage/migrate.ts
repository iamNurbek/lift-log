import { SESSIONS } from '../data/templates'
import { parseYmd } from '../domain/dates'
import { isAmount } from '../domain/parse'
import type { DayLog, ExerciseLog, PersistedState } from '../domain/types'

const isObject = (value: unknown): value is Record<string, unknown> =>
  typeof value === 'object' && value !== null && !Array.isArray(value)

const isAmountOrNull = (value: unknown): value is number | null =>
  value === null || isAmount(value)

const isSet = (value: unknown) =>
  isObject(value) && isAmountOrNull(value.w) && isAmountOrNull(value.r)

const isExercise = (value: unknown): value is ExerciseLog =>
  isObject(value) &&
  typeof value.id === 'string' &&
  typeof value.name === 'string' &&
  typeof value.target === 'string' &&
  Array.isArray(value.sets) &&
  value.sets.length > 0 &&
  value.sets.every(isSet)

const isCardio = (value: unknown) =>
  value === null ||
  (isObject(value) &&
    typeof value.kind === 'string' &&
    isAmountOrNull(value.min) &&
    isAmountOrNull(value.dist))

function isDate(value: unknown) {
  if (typeof value !== 'string') return false
  try {
    parseYmd(value)
    return true
  } catch {
    return false
  }
}

/** True when a stored value has the full shape of a day. */
const isDayLog = (value: unknown): value is DayLog =>
  isObject(value) &&
  isDate(value.date) &&
  typeof value.type === 'string' &&
  Object.hasOwn(SESSIONS, value.type) &&
  Array.isArray(value.exercises) &&
  value.exercises.every(isExercise) &&
  // Two exercises sharing an id would be edited and removed together.
  new Set(value.exercises.map((e) => e.id)).size === value.exercises.length &&
  isCardio(value.cardio) &&
  typeof value.notes === 'string' &&
  Number.isFinite(value.updatedAt)

/** The version 1 wrapper around the days. */
const isEnvelope = (
  raw: unknown,
): raw is { version: 1; days: Record<string, unknown> } =>
  isObject(raw) && raw.version === 1 && isObject(raw.days)

/**
 * Turns parsed stored data into the current shape. Never throws: data it
 * cannot read gives an empty state, and a damaged day is left out. Only
 * version 1 exists, so upgrades from older versions will go here.
 */
export function migrate(raw: unknown): PersistedState {
  const days: PersistedState['days'] = {}
  if (isEnvelope(raw)) {
    for (const [date, day] of Object.entries(raw.days)) {
      if (isDayLog(day) && day.date === date) days[date] = day
    }
  }
  return { version: 1, days }
}

/** True when migrate keeps everything: a v1 envelope with no damaged day. */
export const isComplete = (raw: unknown) =>
  isEnvelope(raw) &&
  Object.keys(migrate(raw).days).length === Object.keys(raw.days).length

/** True for data written by a later version of the app. */
export const isNewer = (raw: unknown) =>
  isObject(raw) && typeof raw.version === 'number' && raw.version > 1
