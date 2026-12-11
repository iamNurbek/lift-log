import { afterEach, describe, expect, it, vi } from 'vitest'
import { makeDay } from '../domain/factory'
import type { DayLog } from '../domain/types'
import { localStorageAdapter as storage } from './localStorageAdapter'

const KEY = 'liftlog:v1'
const BACKUP = 'liftlog:v1:backup:1'

const logged: DayLog = {
  ...makeDay('2026-11-09', 'cardio'),
  exercises: [{ id: 'a', name: 'Row', target: '8', sets: [{ w: 72.5, r: 8 }] }],
  cardio: { kind: 'Run', min: 20, dist: 1.5 },
  updatedAt: 1_795_000_000_000,
}
const other = makeDay('2026-11-10', 'rest')

const quota = () =>
  vi.spyOn(Storage.prototype, 'setItem').mockImplementation(() => {
    throw new DOMException('full', 'QuotaExceededError')
  })

const blocked = () =>
  vi.spyOn(Storage.prototype, 'getItem').mockImplementation(() => {
    throw new DOMException('blocked', 'SecurityError')
  })

afterEach(() => {
  vi.restoreAllMocks()
  localStorage.clear()
})

describe('localStorageAdapter', () => {
  it('gives back the days it saved', async () => {
    await storage.saveDay(logged)
    await storage.saveDay(other)

    expect(await storage.load()).toEqual({
      version: 1,
      days: { [logged.date]: logged, [other.date]: other },
    })
    expect(localStorage.getItem(BACKUP)).toBeNull()
  })

  it('deletes one day and keeps the rest', async () => {
    await storage.saveDay(logged)
    await storage.saveDay(other)
    await storage.deleteDay(logged.date)

    expect((await storage.load()).days).toEqual({ [other.date]: other })
  })

  it('loads an empty log from corrupt JSON without touching it', async () => {
    localStorage.setItem(KEY, '{oops')

    expect(await storage.load()).toEqual({ version: 1, days: {} })
    expect(localStorage.getItem(KEY)).toBe('{oops')
  })

  it.each([
    ['corrupt JSON', '{oops'],
    ['a damaged day', '{"version":1,"days":{"2026-11-09":{}}}'],
  ])('backs up %s before the first save replaces it', async (_, text) => {
    localStorage.setItem(KEY, text)
    await storage.saveDay(other)
    await storage.saveDay(other)

    expect(localStorage.getItem(BACKUP)).toBe(text)
    expect(localStorage.getItem('liftlog:v1:backup:2')).toBeNull()
  })

  it('refuses to write over data from a newer version', async () => {
    const newer = '{"version":2,"days":{}}'
    localStorage.setItem(KEY, newer)

    await expect(storage.saveDay(other)).rejects.toThrow('newer version')
    await expect(storage.deleteDay(other.date)).rejects.toThrow('newer version')
    await expect(storage.importAll(newer.replace('2', '1'))).rejects.toThrow(
      'newer version',
    )
    expect(localStorage.getItem(KEY)).toBe(newer)
  })

  it('never overwrites an older backup', async () => {
    localStorage.setItem(BACKUP, 'first')
    localStorage.setItem(KEY, 'second')
    await storage.saveDay(other)

    expect(localStorage.getItem(BACKUP)).toBe('first')
    expect(localStorage.getItem('liftlog:v1:backup:2')).toBe('second')
  })

  it('leaves unreadable data alone when the backup cannot be written', async () => {
    localStorage.setItem(KEY, '{oops')
    quota()

    await expect(storage.saveDay(other)).rejects.toThrow('full')
    expect(localStorage.getItem(KEY)).toBe('{oops')
  })

  it('reports a full storage and keeps what was there', async () => {
    await storage.saveDay(logged)
    quota()

    await expect(storage.saveDay(other)).rejects.toMatchObject({
      name: 'QuotaExceededError',
    })
    expect((await storage.load()).days).toEqual({ [logged.date]: logged })
  })

  it('loads empty but refuses to save when storage cannot be read', async () => {
    blocked()
    const write = vi.spyOn(Storage.prototype, 'setItem')

    expect(await storage.load()).toEqual({ version: 1, days: {} })
    await expect(storage.saveDay(other)).rejects.toThrow('blocked')
    expect(write).not.toHaveBeenCalled()
  })
})

describe('export and import', () => {
  const file = (days: unknown) => JSON.stringify({ version: 1, days })
  const twin = { ...logged.exercises[0] }

  it('restores an export into empty storage', async () => {
    await storage.saveDay(logged)
    await storage.saveDay(other)
    const json = await storage.exportAll()
    localStorage.clear()

    const state = await storage.importAll(json)

    expect(state.days).toEqual({ [logged.date]: logged, [other.date]: other })
    expect(await storage.load()).toEqual(state)
  })

  it('replaces everything that was stored', async () => {
    await storage.saveDay(logged)
    await storage.importAll(file({ [other.date]: other }))

    expect((await storage.load()).days).toEqual({ [other.date]: other })
  })

  it.each([
    ['not JSON', '{oops'],
    ['one damaged day', file({ [other.date]: other, '2026-11-11': {} })],
    [
      'a repeated exercise id',
      file({ [logged.date]: { ...logged, exercises: [twin, twin] } }),
    ],
  ])('rejects a file with %s and changes nothing', async (_, json) => {
    await storage.saveDay(logged)
    const before = localStorage.getItem(KEY)

    await expect(storage.importAll(json)).rejects.toThrow(
      'not a Lift Log backup',
    )
    expect(localStorage.getItem(KEY)).toBe(before)
  })

  it('keeps the log it replaced', async () => {
    await storage.saveDay(logged)
    const before = localStorage.getItem(KEY)
    await storage.importAll(file({ [other.date]: other }))

    expect(localStorage.getItem(`${KEY}:before-import`)).toBe(before)
    expect(await storage.previous()).toBe(before)
  })

  it('forgets an older previous log when importing into an empty one', async () => {
    await storage.saveDay(logged)
    await storage.importAll(file({ [other.date]: other }))
    await storage.deleteDay(other.date)
    await storage.importAll(file({ [logged.date]: logged }))

    expect(await storage.previous()).toBeNull()
  })

  it('says so when the file is from a newer version', async () => {
    await expect(storage.importAll('{"version":2,"days":{}}')).rejects.toThrow(
      'newer version of Lift Log',
    )
  })

  it('backs up unreadable stored data before an import replaces it', async () => {
    localStorage.setItem(KEY, '{oops')
    await storage.importAll(file({ [other.date]: other }))

    expect(localStorage.getItem(BACKUP)).toBe('{oops')
  })

  it.each([
    ['corrupt JSON', '{oops'],
    ['a damaged day', file({ [other.date]: other, '2026-11-11': {} })],
  ])('does not export a partial log over %s', async (_, text) => {
    localStorage.setItem(KEY, text)

    await expect(storage.exportAll()).rejects.toThrow('cannot be read')
  })

  it('exports an empty log when nothing is stored yet', async () => {
    expect(await storage.exportAll()).toBe('{"version":1,"days":{}}')
  })

  it('does not export an empty log when storage cannot be read', async () => {
    blocked()

    await expect(storage.exportAll()).rejects.toThrow('blocked')
  })
})
