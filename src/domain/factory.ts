import {
  DEFAULT_CARDIO_KIND,
  SESSIONS,
  type ExerciseTemplate,
} from '../data/templates'
import { isLogged } from './history'
import type {
  CardioLog,
  DayLog,
  ExerciseLog,
  SessionType,
  SetEntry,
} from './types'

/**
 * A unique id for an exercise. crypto.randomUUID() only exists on https and
 * localhost, so a phone opening the dev server over http falls back to a
 * timestamp plus a random part.
 */
export const newId = (): string =>
  typeof crypto.randomUUID === 'function'
    ? crypto.randomUUID()
    : `${Date.now().toString(36)}-${Math.random().toString(36).slice(2)}`

const makeExercise = ({
  name,
  sets,
  target,
}: ExerciseTemplate): ExerciseLog => ({
  id: newId(),
  name,
  target,
  sets: Array.from({ length: sets }, blankSet),
})

/** A new object per call, so editing one set never changes another. */
export const blankSet = (): SetEntry => ({ w: null, r: null })

export const blankCardio = (): CardioLog => ({
  kind: DEFAULT_CARDIO_KIND,
  min: null,
  dist: null,
})

/** A blank day built from a session template. */
export function makeDay(date: string, type: SessionType): DayLog {
  return {
    date,
    type,
    exercises: SESSIONS[type].exercises.map(makeExercise),
    cardio: type === 'cardio' ? blankCardio() : null,
    notes: '',
    // 0 means never edited.
    updatedAt: 0,
  }
}

/** Number of sets with a weight or reps filled in. */
export function loggedSets(day: DayLog): number {
  return day.exercises.reduce(
    (total, exercise) => total + exercise.sets.filter(isLogged).length,
    0,
  )
}

/** True once the day holds something the user typed: sets, cardio or notes. */
export function hasContent(day: DayLog): boolean {
  const cardio = day.cardio
  const hasCardio =
    cardio !== null && (cardio.min !== null || cardio.dist !== null)
  return loggedSets(day) > 0 || hasCardio || day.notes.trim() !== ''
}
