import { describe, expect, it } from 'vitest'
import { makeDay } from '../domain/factory'
import type { PersistedState } from '../domain/types'
import { migrate } from './migrate'

const empty: PersistedState = { version: 1, days: {} }
const day = makeDay('2026-11-09', 'cb-a')
const cardioDay = makeDay('2026-11-10', 'cardio')

describe('migrate', () => {
  it.each([
    undefined,
    null,
    'text',
    [],
    { version: 1 },
    { version: 1, days: [] },
    { version: 2, days: { [day.date]: day } },
  ])('returns an empty state for %j', (raw) => {
    expect(migrate(raw)).toEqual(empty)
  })

  it('keeps valid v1 data unchanged', () => {
    const state = {
      version: 1,
      days: { [day.date]: day, [cardioDay.date]: cardioDay },
    }
    expect(migrate(JSON.parse(JSON.stringify(state)))).toEqual(state)
  })

  it('keeps logged weights, reps and cardio numbers', () => {
    const logged = {
      ...cardioDay,
      exercises: [
        { id: 'a', name: 'Row', target: '8', sets: [{ w: 72.5, r: 8 }] },
      ],
      cardio: { kind: 'Run', min: 20, dist: 1.5 },
      updatedAt: 1_795_000_000_000,
    }
    const state = { version: 1, days: { [logged.date]: logged } }
    expect(migrate(JSON.parse(JSON.stringify(state)))).toEqual(state)
  })

  const exercise = {
    id: 'a',
    name: 'Row',
    target: '8',
    sets: [{ w: null, r: null }],
  }

  it.each([
    ['not an object', null],
    ['an impossible date', { ...day, date: '2026-02-31' }],
    ['an unknown session type', { ...day, type: 'yoga' }],
    ['exercises that are not a list', { ...day, exercises: {} }],
    ['an exercise without a name', { ...day, exercises: [{ id: 'a' }] }],
    [
      'a negative weight',
      { ...day, exercises: [{ ...exercise, sets: [{ w: -5, r: 8 }] }] },
    ],
    [
      'an exercise with no sets',
      { ...day, exercises: [{ ...exercise, sets: [] }] },
    ],
    [
      'a weight that prints in exponent form',
      { ...day, exercises: [{ ...exercise, sets: [{ w: 1e21, r: 8 }] }] },
    ],
    [
      'reps stored as text',
      { ...day, exercises: [{ ...exercise, sets: [{ w: 5, r: '8' }] }] },
    ],
    [
      'cardio minutes in exponent form',
      { ...day, cardio: { kind: 'run', min: 1e-7, dist: null } },
    ],
    ['cardio without a kind', { ...day, cardio: { min: 1, dist: null } }],
    ['a repeated exercise id', { ...day, exercises: [exercise, exercise] }],
    ['missing notes', { ...day, notes: undefined }],
    ['a missing updatedAt', { ...day, updatedAt: undefined }],
    // What JSON.parse makes of 1e999. It would be saved back as null.
    ['an infinite updatedAt', { ...day, updatedAt: Infinity }],
  ])('drops a day with %s and keeps the others', (_label, bad) => {
    const key = bad?.date ?? day.date
    const raw = {
      version: 1,
      days: { [key]: bad, [cardioDay.date]: cardioDay },
    }
    expect(migrate(raw).days).toEqual({ [cardioDay.date]: cardioDay })
  })

  it('drops a day stored under the wrong date', () => {
    const raw = { version: 1, days: { '2026-11-12': day } }
    expect(migrate(raw)).toEqual(empty)
  })
})
