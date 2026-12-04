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
    ['a newer version', '{"version":2,"days":{}}'],
    ['a damaged day', '{"version":1,"days":{"2026-11-09":{}}}'],
  ])('backs up %s before the first save replaces it', async (_, text) => {
    localStorage.setItem(KEY, text)
    await storage.saveDay(other)
    await storage.saveDay(other)

    expect(localStorage.getItem(BACKUP)).toBe(text)
    expect(localStorage.getItem('liftlog:v1:backup:2')).toBeNull()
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
    vi.spyOn(Storage.prototype, 'getItem').mockImplementation(() => {
      throw new DOMException('blocked', 'SecurityError')
    })
    const write = vi.spyOn(Storage.prototype, 'setItem')

    expect(await storage.load()).toEqual({ version: 1, days: {} })
    await expect(storage.saveDay(other)).rejects.toThrow('blocked')
    expect(write).not.toHaveBeenCalled()
  })
})
