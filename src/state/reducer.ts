import { NEW_EXERCISE_DEFAULTS } from '../data/templates'
import type { DayLog, ExerciseLog, SetEntry } from '../domain/types'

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

/** Every edit to a day goes through here. Pure: it never mutates `day`. */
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
  }
}
