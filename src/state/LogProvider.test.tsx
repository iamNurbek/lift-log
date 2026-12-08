import { act, renderHook } from '@testing-library/react'
import type { ReactNode } from 'react'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { makeDay } from '../domain/factory'
import type { DayLog } from '../domain/types'
import type { LogStorage } from '../storage/types'
import { useLog } from './logContext'
import { LogProvider } from './LogProvider'

// 2026-11-09 is a Monday, so its plan is Chest & Back A.
const MON = '2026-11-09'
const TUE = '2026-11-10'
const NOW = new Date('2026-11-09T18:00:00Z')

const fakeStorage = (days: Record<string, DayLog> = {}) => ({
  load: vi.fn<LogStorage['load']>(() => Promise.resolve({ version: 1, days })),
  saveDay: vi.fn<LogStorage['saveDay']>(() => Promise.resolve()),
  deleteDay: vi.fn<LogStorage['deleteDay']>(() => Promise.resolve()),
  exportAll: vi.fn<LogStorage['exportAll']>(),
  importAll: vi.fn<LogStorage['importAll']>(),
  previous: vi.fn<LogStorage['previous']>(() => Promise.resolve(null)),
})

const wait = (ms: number) => act(() => vi.advanceTimersByTimeAsync(ms))

async function setup(storage = fakeStorage()) {
  const { result } = renderHook(useLog, {
    wrapper: ({ children }: { children: ReactNode }) => (
      <LogProvider storage={storage}>{children}</LogProvider>
    ),
  })
  await wait(0)
  const note = (date: string, notes: string) => {
    act(() => {
      result.current.edit(date, { type: 'setNotes', notes })
    })
  }
  return { storage, log: result, note }
}

describe('LogProvider', () => {
  beforeEach(() => {
    vi.useFakeTimers()
    vi.setSystemTime(NOW)
  })
  afterEach(() => {
    vi.useRealTimers()
    vi.restoreAllMocks()
  })

  it('shows a stable, unsaved draft of the planned session', async () => {
    const { log, storage } = await setup()
    const draft = log.current.view(MON)
    expect(draft.type).toBe('cb-a')
    expect(log.current.view(MON)).toBe(draft)
    expect(log.current.days).toEqual({})
    await wait(1000)
    expect(storage.saveDay).not.toHaveBeenCalled()
    expect(log.current.status).toBeNull()
  })

  it('saves once, 700 ms after the last edit, with the final values', async () => {
    const { log, storage } = await setup()
    const id = log.current.view(MON).exercises[0]?.id ?? ''
    const set = (field: 'w' | 'r', value: number) => {
      act(() => {
        log.current.edit(MON, {
          type: 'setValue',
          exerciseId: id,
          setIndex: 0,
          field,
          value,
        })
      })
    }
    set('w', 7)
    set('w', 75)
    await wait(500)
    set('r', 8)
    expect(log.current.status).toBe('Saving…')
    await wait(699)
    expect(storage.saveDay).not.toHaveBeenCalled()
    await wait(1)
    expect(storage.saveDay).toHaveBeenCalledOnce()
    const saved = storage.saveDay.mock.lastCall?.[0]
    expect(saved?.exercises[0]?.sets[0]).toEqual({ w: 75, r: 8 })
    expect(saved?.updatedAt).toBe(Date.now() - 700)
    expect(log.current.status).toBe('Saved')
  })

  it('debounces each date on its own', async () => {
    const { storage, note } = await setup()
    note(MON, 'a')
    note(TUE, 'b')
    await wait(700)
    expect(storage.saveDay.mock.calls.map(([day]) => day.date)).toEqual([
      MON,
      TUE,
    ])
  })

  it('edits a stored day', async () => {
    const stored = { ...makeDay(MON, 'legs'), notes: 'old', updatedAt: 1 }
    const { log, note } = await setup(fakeStorage({ [MON]: stored }))
    expect(log.current.view(MON)).toBe(stored)
    note(MON, 'new')
    expect(log.current.view(MON)).toMatchObject({ type: 'legs', notes: 'new' })
  })

  it('ignores an edit that changes nothing', async () => {
    const { log, storage, note } = await setup()
    note(MON, '')
    await wait(700)
    expect(storage.saveDay).not.toHaveBeenCalled()
    expect(log.current.days).toEqual({})
  })

  it('switches an untouched draft without saving it', async () => {
    const { log, storage } = await setup()
    act(() => {
      log.current.edit(MON, {
        type: 'switchSession',
        fresh: makeDay(MON, 'legs'),
      })
    })
    expect(log.current.view(MON).type).toBe('legs')
    await wait(700)
    expect(storage.saveDay).not.toHaveBeenCalled()
  })

  it('clears a day and cancels its pending save', async () => {
    const { log, storage, note } = await setup()
    note(MON, 'gone')
    act(() => {
      log.current.clearDay(MON)
    })
    await wait(700)
    expect(storage.saveDay).not.toHaveBeenCalled()
    expect(storage.deleteDay).toHaveBeenCalledWith(MON)
    expect(log.current.days).toEqual({})
    expect(log.current.view(MON).notes).toBe('')
  })

  it('starts from the template when an edit follows a clear at once', async () => {
    const { log, note } = await setup()
    note(MON, 'gone')
    act(() => {
      log.current.clearDay(MON)
      log.current.edit(MON, { type: 'addCardio' })
    })
    expect(log.current.view(MON).notes).toBe('')
  })

  const hide = () => {
    act(() => {
      window.dispatchEvent(new Event('pagehide'))
    })
  }
  const setVisibility = (state: DocumentVisibilityState) => {
    vi.spyOn(document, 'visibilityState', 'get').mockReturnValue(state)
    act(() => {
      document.dispatchEvent(new Event('visibilitychange'))
    })
  }

  it.each([
    ['the page is closed', hide],
    [
      'the page is hidden',
      () => {
        setVisibility('hidden')
      },
    ],
  ])('saves pending edits at once when %s', async (_, leave) => {
    const { storage, note } = await setup()
    note(MON, 'a')
    note(TUE, 'b')
    leave()
    expect(storage.saveDay.mock.calls.map(([day]) => day.date)).toEqual([
      MON,
      TUE,
    ])
    await wait(700)
    expect(storage.saveDay).toHaveBeenCalledTimes(2)
  })

  it('waits for the timer when the page becomes visible', async () => {
    const { storage, note } = await setup()
    note(MON, 'a')
    setVisibility('visible')
    expect(storage.saveDay).not.toHaveBeenCalled()
  })

  it('retries a failed save when the page hides', async () => {
    const { log, storage, note } = await setup()
    storage.saveDay.mockRejectedValueOnce(new Error('blocked'))
    note(MON, 'a')
    await wait(700)
    hide()
    await wait(0)
    expect(storage.saveDay).toHaveBeenCalledTimes(2)
    expect(log.current.status).toBe('Saved')
  })

  it('picks up days written by another tab, keeping its own unsaved ones', async () => {
    const { log, storage, note } = await setup()
    const theirs = (date: string) => ({
      ...makeDay(date, 'legs'),
      notes: 'other tab',
      updatedAt: 1,
    })
    note(MON, 'mine, not saved yet')
    storage.load.mockResolvedValueOnce({
      version: 1,
      days: { [MON]: theirs(MON), [TUE]: theirs(TUE) },
    })
    act(() => {
      window.dispatchEvent(new StorageEvent('storage'))
    })
    await wait(0)
    expect(log.current.view(TUE).notes).toBe('other tab')
    expect(log.current.view(MON).notes).toBe('mine, not saved yet')
    // The next edit builds on the other tab's day instead of replacing it.
    note(TUE, 'added here')
    expect(log.current.view(TUE).type).toBe('legs')
  })

  it.each([
    [new DOMException('full', 'QuotaExceededError'), 'Storage full'],
    [new Error('blocked'), "Couldn't save"],
  ])('reports a failed save: %s', async (error, status) => {
    const { log, storage, note } = await setup()
    storage.saveDay.mockRejectedValueOnce(error)
    note(MON, 'a')
    await wait(700)
    expect(log.current.status).toBe(status)
    // Another day saving does not hide that MON is still unsaved.
    note(TUE, 'b')
    expect(log.current.status).toBe(status)
    await wait(700)
    expect(log.current.status).toBe(status)
    note(MON, 'again')
    await wait(700)
    expect(log.current.status).toBe('Saved')
  })

  it('saves pending edits before exporting', async () => {
    const { log, storage, note } = await setup()
    storage.exportAll.mockResolvedValue('{}')
    note(MON, 'late')
    await act(() => log.current.exportAll())
    expect(storage.saveDay).toHaveBeenCalledOnce()
    expect(storage.exportAll).toHaveBeenCalledAfter(storage.saveDay)
  })

  it('refuses to export when a pending edit could not be saved', async () => {
    const { log, storage, note } = await setup()
    storage.saveDay.mockRejectedValueOnce(new Error('blocked'))
    note(MON, 'late')
    await expect(act(() => log.current.exportAll())).rejects.toThrow(
      'not saved',
    )
    expect(storage.exportAll).not.toHaveBeenCalled()
  })

  it('saves pending edits, then shows the imported days', async () => {
    const { log, storage, note } = await setup()
    storage.importAll.mockResolvedValue({
      version: 1,
      days: { [TUE]: makeDay(TUE, 'legs') },
    })
    note(MON, 'late')
    await act(() => log.current.importAll('{}'))

    expect(storage.saveDay).toHaveBeenCalledOnce()
    expect(Object.keys(log.current.days)).toEqual([TUE])
  })

  it('keeps the current log when the file is refused', async () => {
    const { log, storage, note } = await setup()
    storage.importAll.mockRejectedValue(new Error('damaged'))
    note(MON, 'keep')
    await expect(act(() => log.current.importAll('x'))).rejects.toThrow(
      'damaged',
    )

    expect(log.current.days[MON]?.notes).toBe('keep')
  })

  it('refuses to import while an edit is unsaved', async () => {
    const { log, storage, note } = await setup()
    storage.saveDay.mockRejectedValueOnce(new Error('blocked'))
    note(MON, 'late')
    await expect(act(() => log.current.importAll('{}'))).rejects.toThrow(
      'not saved',
    )
    expect(storage.importAll).not.toHaveBeenCalled()
  })

  it('shows a full disk on import in plain words', async () => {
    const { log, storage } = await setup()
    storage.importAll.mockRejectedValue(
      new DOMException('x', 'QuotaExceededError'),
    )
    await expect(act(() => log.current.importAll('{}'))).rejects.toThrow(
      'Storage is full',
    )
  })

  it('restores the log kept by the last import', async () => {
    const { log, storage } = await setup()
    storage.previous.mockResolvedValue('{"old":true}')
    storage.importAll.mockResolvedValue({ version: 1, days: {} })
    await act(() => log.current.restorePrevious())
    expect(storage.importAll).toHaveBeenCalledWith('{"old":true}')
  })

  it('says so when no earlier log was kept', async () => {
    const { log } = await setup()
    await expect(act(() => log.current.restorePrevious())).rejects.toThrow(
      'No earlier log',
    )
  })
})
