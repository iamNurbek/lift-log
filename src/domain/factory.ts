import {
  DEFAULT_CARDIO_KIND,
  SESSIONS,
  type ExerciseTemplate,
} from '../data/templates'
import { isLogged } from './history'
import type { DayLog, ExerciseLog, SessionType } from './types'

const makeExercise = ({
  name,
  sets,
  target,
}: ExerciseTemplate): ExerciseLog => ({
  id: crypto.randomUUID(),
  name,
  target,
  // A new object per set, so editing one never changes another.
  sets: Array.from({ length: sets }, () => ({ w: null, r: null })),
})

/** A blank day built from a session template. */
export function makeDay(date: string, type: SessionType): DayLog {
  return {
    date,
    type,
    exercises: SESSIONS[type].exercises.map(makeExercise),
    cardio:
      type === 'cardio'
        ? { kind: DEFAULT_CARDIO_KIND, min: null, dist: null }
        : null,
    notes: '',
    // 0 means never edited. The first edit stamps the real time.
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
