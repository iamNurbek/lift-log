import { afterEach, describe, expect, it, vi } from 'vitest'
import { hasContent, loggedSets, makeDay, newId } from './factory'
import type { DayLog } from './types'

const DATE = '2026-11-09'

describe('newId', () => {
  afterEach(() => {
    vi.unstubAllGlobals()
  })

  it('uses crypto.randomUUID when it exists', () => {
    expect(newId()).toMatch(/^[0-9a-f-]{36}$/)
  })

  it('still gives unique ids on plain http, where randomUUID is missing', () => {
    vi.stubGlobal('crypto', {})
    const ids = new Set(Array.from({ length: 100 }, newId))
    expect(ids.size).toBe(100)
  })
})

describe('makeDay', () => {
  it('builds blank exercises from the session template', () => {
    const day = makeDay(DATE, 'cb-a')

    expect(day).toMatchObject({
      date: DATE,
      type: 'cb-a',
      cardio: null,
      notes: '',
      updatedAt: 0,
    })
    expect(day.exercises).toHaveLength(8)
    expect(day.exercises[0]).toMatchObject({
      name: 'Incline DB press',
      target: '6–8',
    })
    expect(day.exercises[0]?.sets).toEqual(
      Array.from({ length: 4 }, () => ({ w: null, r: null })),
    )
  })

  it('gives every exercise its own id and every set its own object', () => {
    const exercises = [
      ...makeDay(DATE, 'cb-a').exercises,
      ...makeDay(DATE, 'cb-a').exercises,
    ]
    const sets = exercises.flatMap((e) => e.sets)

    expect(new Set(exercises.map((e) => e.id)).size).toBe(exercises.length)
    expect(new Set(sets).size).toBe(sets.length)
  })

  it('adds a cardio block only on cardio days', () => {
    expect(makeDay(DATE, 'cardio')).toMatchObject({
      exercises: [],
      cardio: { kind: 'Incline walk', min: null, dist: null },
    })
    expect(makeDay(DATE, 'rest')).toMatchObject({
      exercises: [],
      cardio: null,
    })
  })
})

describe('loggedSets', () => {
  it('counts sets with a weight, reps or both', () => {
    const day = makeDay(DATE, 'cb-a')
    day.exercises[0]?.sets.splice(0, 2, { w: 50, r: 8 }, { w: 50, r: null })
    day.exercises[1]?.sets.splice(0, 1, { w: null, r: 10 })

    expect(loggedSets(day)).toBe(3)
  })
})

describe('hasContent', () => {
  const withChange = (change: Partial<DayLog>): DayLog => ({
    ...makeDay(DATE, 'rest'),
    ...change,
  })

  it('is false for an untouched day, even on a cardio day', () => {
    expect(hasContent(makeDay(DATE, 'cb-a'))).toBe(false)
    expect(hasContent(makeDay(DATE, 'cardio'))).toBe(false)
  })

  it('is true once a set is logged', () => {
    const day = makeDay(DATE, 'cb-a')
    day.exercises[0]?.sets.splice(0, 1, { w: null, r: 12 })

    expect(hasContent(day)).toBe(true)
  })

  it('counts cardio minutes or distance, including zero', () => {
    const kind = 'Run'

    expect(
      hasContent(withChange({ cardio: { kind, min: 0, dist: null } })),
    ).toBe(true)
    expect(
      hasContent(withChange({ cardio: { kind, min: null, dist: 1.5 } })),
    ).toBe(true)
  })

  it('ignores notes that are only whitespace', () => {
    expect(hasContent(withChange({ notes: '  \n ' }))).toBe(false)
    expect(hasContent(withChange({ notes: 'Felt strong' }))).toBe(true)
  })
})
