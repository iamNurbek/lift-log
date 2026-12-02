import { DEFAULT_CARDIO_KIND, NEW_EXERCISE_DEFAULTS } from '../data/templates'
import type { CardioLog, DayLog, ExerciseLog, SetEntry } from '../domain/types'

export type DayAction =
  | {
      type: 'setValue'
      exerciseId: string
      setIndex: number
      field: keyof SetEntry
      value: number | null
    }
  | { type: 'addSet'; exerciseId: string }
  | { type: 'removeSet'; exerciseId: string }
  // The caller creates the id, which keeps the reducer pure.
  | { type: 'addExercise'; exerciseId: string; name: string }
  | { type: 'removeExercise'; exerciseId: string }
  | { type: 'renameExercise'; exerciseId: string; name: string }
  // `fresh` is makeDay(date, newType). It is built by the caller because it
  // holds new random ids.
  | { type: 'switchSession'; fresh: DayLog }
  | { type: 'addCardio' }
  | { type: 'removeCardio' }
  | { type: 'setCardioKind'; kind: string }
  | { type: 'setCardioValue'; field: 'min' | 'dist'; value: number | null }
  | { type: 'setNotes'; notes: string }

/**
 * Applies `change` to one exercise. Returns the same day object when nothing
 * changed, so callers can tell a real edit from a no-op.
 */
function updateExercise(
  day: DayLog,
  exerciseId: string,
  change: (exercise: ExerciseLog) => ExerciseLog,
): DayLog {
  const current = day.exercises.find((e) => e.id === exerciseId)
  if (!current) return day
  const next = change(current)
  if (next === current) return day
  return {
    ...day,
    exercises: day.exercises.map((e) => (e === current ? next : e)),
  }
}

/** Applies `change` to the cardio block. Same no-op rule as updateExercise. */
function updateCardio(
  day: DayLog,
  change: (cardio: CardioLog) => CardioLog,
): DayLog {
  if (!day.cardio) return day
  const next = change(day.cardio)
  return next === day.cardio ? day : { ...day, cardio: next }
}

/**
 * Pure: never mutates `day`. removeSet, removeExercise and switchSession drop
 * typed numbers, so callers must confirm first when loggedSets(day) > 0.
 */
export function dayReducer(day: DayLog, action: DayAction): DayLog {
  switch (action.type) {
    case 'setValue':
      return updateExercise(day, action.exerciseId, (exercise) => {
        const { setIndex, field, value } = action
        const current = exercise.sets[setIndex]
        if (!current || current[field] === value) return exercise
        return {
          ...exercise,
          sets: exercise.sets.map((set, i) =>
            i === setIndex ? { ...set, [field]: value } : set,
          ),
        }
      })

    case 'addSet':
      return updateExercise(day, action.exerciseId, (exercise) => ({
        ...exercise,
        // Same weight as the set before, reps left to fill in.
        sets: [
          ...exercise.sets,
          { w: exercise.sets.at(-1)?.w ?? null, r: null },
        ],
      }))

    case 'removeSet':
      return updateExercise(day, action.exerciseId, (exercise) =>
        exercise.sets.length > 1
          ? { ...exercise, sets: exercise.sets.slice(0, -1) }
          : exercise,
      )

    case 'addExercise': {
      const name = action.name.trim()
      if (name === '') return day
      const exercise: ExerciseLog = {
        id: action.exerciseId,
        name,
        target: NEW_EXERCISE_DEFAULTS.target,
        sets: Array.from({ length: NEW_EXERCISE_DEFAULTS.sets }, () => ({
          w: null,
          r: null,
        })),
      }
      return { ...day, exercises: [...day.exercises, exercise] }
    }

    case 'removeExercise': {
      const exercises = day.exercises.filter((e) => e.id !== action.exerciseId)
      return exercises.length === day.exercises.length
        ? day
        : { ...day, exercises }
    }

    case 'renameExercise':
      return updateExercise(day, action.exerciseId, (exercise) => {
        const name = action.name.trim()
        // An empty name keeps the old one.
        return name === '' || name === exercise.name
          ? exercise
          : { ...exercise, name }
      })

    case 'switchSession':
      if (action.fresh.type === day.type) return day
      return {
        ...day,
        type: action.fresh.type,
        exercises: action.fresh.exercises,
        // Cardio the user already typed always survives. A cardio session only
        // gets its blank block when the day had none.
        cardio: day.cardio ?? action.fresh.cardio,
      }

    case 'addCardio':
      return day.cardio
        ? day
        : {
            ...day,
            cardio: { kind: DEFAULT_CARDIO_KIND, min: null, dist: null },
          }

    case 'removeCardio':
      // A cardio session is its cardio block, so it can't be removed.
      return day.cardio === null || day.type === 'cardio'
        ? day
        : { ...day, cardio: null }

    case 'setCardioKind':
      return updateCardio(day, (cardio) =>
        cardio.kind === action.kind ? cardio : { ...cardio, kind: action.kind },
      )

    case 'setCardioValue':
      return updateCardio(day, (cardio) =>
        cardio[action.field] === action.value
          ? cardio
          : { ...cardio, [action.field]: action.value },
      )

    case 'setNotes':
      // Not trimmed: the user may be mid-sentence.
      return action.notes === day.notes ? day : { ...day, notes: action.notes }
  }
}
