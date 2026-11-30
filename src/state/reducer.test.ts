import { describe, expect, it } from 'vitest'
import type { DayLog } from '../domain/types'
import { dayReducer, type DayAction } from './reducer'

const day: DayLog = {
  date: '2026-11-09',
  type: 'cb-a',
  exercises: [
    {
      id: 'press',
      name: 'Incline DB press',
      target: '6–8',
      sets: [
        { w: 50, r: 8 },
        { w: 55, r: 6 },
      ],
    },
    {
      id: 'pullups',
      name: 'Pull-ups',
      target: '6–10',
      sets: [{ w: null, r: 10 }],
    },
  ],
  cardio: null,
  notes: '',
  updatedAt: 0,
}

const setsOf = (result: DayLog, id: string) =>
  result.exercises.find((e) => e.id === id)?.sets

describe('dayReducer set edits', () => {
  it('changes only the targeted value', () => {
    const result = dayReducer(day, {
      type: 'setValue',
      exerciseId: 'press',
      setIndex: 1,
      field: 'r',
      value: 7,
    })

    expect(setsOf(result, 'press')).toEqual([
      { w: 50, r: 8 },
      { w: 55, r: 7 },
    ])
    expect(result.exercises[1]).toBe(day.exercises[1])
  })

  it('clears a value with null', () => {
    const result = dayReducer(day, {
      type: 'setValue',
      exerciseId: 'press',
      setIndex: 0,
      field: 'w',
      value: null,
    })

    expect(setsOf(result, 'press')?.[0]).toEqual({ w: null, r: 8 })
  })

  it('adds a set with the previous weight and empty reps', () => {
    const weighted = dayReducer(day, { type: 'addSet', exerciseId: 'press' })
    const bodyweight = dayReducer(day, {
      type: 'addSet',
      exerciseId: 'pullups',
    })

    expect(setsOf(weighted, 'press')?.at(-1)).toEqual({ w: 55, r: null })
    expect(setsOf(bodyweight, 'pullups')?.at(-1)).toEqual({ w: null, r: null })
  })

  it('removes the last set', () => {
    const result = dayReducer(day, { type: 'removeSet', exerciseId: 'press' })

    expect(setsOf(result, 'press')).toEqual([{ w: 50, r: 8 }])
  })

  it('does not mutate the day it was given', () => {
    const before = structuredClone(day)
    dayReducer(day, { type: 'addSet', exerciseId: 'press' })
    dayReducer(day, { type: 'removeSet', exerciseId: 'press' })

    expect(day).toEqual(before)
  })

  it.each<[string, DayAction]>([
    ['removing the only set', { type: 'removeSet', exerciseId: 'pullups' }],
    ['an unknown exercise', { type: 'addSet', exerciseId: 'nope' }],
    [
      'a set that does not exist',
      {
        type: 'setValue',
        exerciseId: 'press',
        setIndex: 9,
        field: 'w',
        value: 60,
      },
    ],
    [
      'an unchanged value',
      {
        type: 'setValue',
        exerciseId: 'press',
        setIndex: 0,
        field: 'w',
        value: 50,
      },
    ],
  ])('returns the same day for %s', (_, action) => {
    expect(dayReducer(day, action)).toBe(day)
  })
})

describe('dayReducer exercise edits', () => {
  it('adds an exercise at the end with 3 empty sets', () => {
    const result = dayReducer(day, {
      type: 'addExercise',
      exerciseId: 'face-pull',
      name: '  Face pull ',
    })

    expect(result.exercises).toHaveLength(3)
    expect(result.exercises.at(-1)).toEqual({
      id: 'face-pull',
      name: 'Face pull',
      target: '8–12',
      sets: Array.from({ length: 3 }, () => ({ w: null, r: null })),
    })
  })

  it('removes only the targeted exercise', () => {
    const result = dayReducer(day, {
      type: 'removeExercise',
      exerciseId: 'press',
    })

    expect(result.exercises).toEqual([day.exercises[1]])
  })

  it('renames an exercise and keeps its sets', () => {
    const result = dayReducer(day, {
      type: 'renameExercise',
      exerciseId: 'press',
      name: ' Incline machine press ',
    })

    expect(result.exercises[0]).toEqual({
      ...day.exercises[0],
      name: 'Incline machine press',
    })
  })

  it('does not mutate the day it was given', () => {
    const before = structuredClone(day)
    dayReducer(day, { type: 'addExercise', exerciseId: 'x', name: 'Dips' })
    dayReducer(day, { type: 'removeExercise', exerciseId: 'press' })
    dayReducer(day, {
      type: 'renameExercise',
      exerciseId: 'press',
      name: 'Dips',
    })

    expect(day).toEqual(before)
  })

  it.each<[string, DayAction]>([
    [
      'adding a blank name',
      { type: 'addExercise', exerciseId: 'x', name: '   ' },
    ],
    [
      'removing an unknown exercise',
      { type: 'removeExercise', exerciseId: 'nope' },
    ],
    [
      'renaming to a blank name',
      { type: 'renameExercise', exerciseId: 'press', name: ' ' },
    ],
    [
      'renaming to the same name',
      {
        type: 'renameExercise',
        exerciseId: 'press',
        name: 'Incline DB press ',
      },
    ],
  ])('returns the same day when %s', (_, action) => {
    expect(dayReducer(day, action)).toBe(day)
  })
})
