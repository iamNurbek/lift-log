import { describe, expect, it } from 'vitest'
import { loggedSets, makeDay } from '../domain/factory'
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

describe('dayReducer session, cardio and notes', () => {
  const withNotes: DayLog = {
    ...day,
    notes: 'Left shoulder tight',
    cardio: { kind: 'Run', min: 20, dist: 2 },
  }

  it('switches session, rebuilds exercises and keeps notes and cardio', () => {
    const fresh = makeDay(day.date, 'legs')
    const result = dayReducer(withNotes, { type: 'switchSession', fresh })

    expect(result.type).toBe('legs')
    expect(result.exercises).toBe(fresh.exercises)
    expect(result.notes).toBe('Left shoulder tight')
    expect(result.cardio).toEqual({ kind: 'Run', min: 20, dist: 2 })
  })

  it('drops typed sets when the session changes, so the screen must confirm first', () => {
    const result = dayReducer(day, {
      type: 'switchSession',
      fresh: makeDay(day.date, 'legs'),
    })

    expect(loggedSets(day)).toBeGreaterThan(0)
    expect(loggedSets(result)).toBe(0)
  })

  it('gives a cardio session an empty cardio block when the day had none', () => {
    const fresh = makeDay(day.date, 'cardio')
    const result = dayReducer(day, { type: 'switchSession', fresh })

    expect(result.exercises).toEqual([])
    expect(result.cardio).toEqual({
      kind: 'Incline walk',
      min: null,
      dist: null,
    })
  })

  it('keeps typed cardio when switching to a cardio session', () => {
    const fresh = makeDay(day.date, 'cardio')
    const result = dayReducer(withNotes, { type: 'switchSession', fresh })

    expect(result.type).toBe('cardio')
    expect(result.cardio).toEqual({ kind: 'Run', min: 20, dist: 2 })
    expect(result.notes).toBe('Left shoulder tight')
  })

  it('adds a default cardio block once and removes it', () => {
    const added = dayReducer(day, { type: 'addCardio' })
    expect(added.cardio).toEqual({
      kind: 'Incline walk',
      min: null,
      dist: null,
    })
    expect(dayReducer(added, { type: 'addCardio' })).toBe(added)
    expect(dayReducer(added, { type: 'removeCardio' }).cardio).toBeNull()
  })

  it('cannot remove the cardio block of a cardio session', () => {
    const cardioDay = makeDay(day.date, 'cardio')
    expect(dayReducer(cardioDay, { type: 'removeCardio' })).toBe(cardioDay)
  })

  it('edits the cardio kind, minutes and miles', () => {
    let result = dayReducer(withNotes, { type: 'setCardioKind', kind: 'Bike' })
    result = dayReducer(result, {
      type: 'setCardioValue',
      field: 'min',
      value: 35,
    })
    result = dayReducer(result, {
      type: 'setCardioValue',
      field: 'dist',
      value: null,
    })

    expect(result.cardio).toEqual({ kind: 'Bike', min: 35, dist: null })
  })

  it('sets notes without trimming them', () => {
    expect(
      dayReducer(day, { type: 'setNotes', notes: 'felt strong ' }).notes,
    ).toBe('felt strong ')
  })

  it('does not mutate the day it was given', () => {
    const before = structuredClone(withNotes)
    dayReducer(withNotes, {
      type: 'switchSession',
      fresh: makeDay(day.date, 'legs'),
    })
    dayReducer(withNotes, { type: 'setCardioKind', kind: 'Bike' })
    dayReducer(withNotes, { type: 'setNotes', notes: 'x' })

    expect(withNotes).toEqual(before)
  })

  it.each<[string, DayAction]>([
    [
      'switching to the current session',
      { type: 'switchSession', fresh: makeDay(day.date, 'cb-a') },
    ],
    [
      'editing cardio that does not exist',
      { type: 'setCardioKind', kind: 'Bike' },
    ],
    ['removing cardio that does not exist', { type: 'removeCardio' }],
    ['setting the same notes', { type: 'setNotes', notes: '' }],
  ])('returns the same day when %s', (_, action) => {
    expect(dayReducer(day, action)).toBe(day)
  })
})
