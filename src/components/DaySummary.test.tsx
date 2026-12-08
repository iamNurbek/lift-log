import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { describe, expect, it, vi } from 'vitest'
import { makeDay } from '../domain/factory'
import { LogContext, type Log } from '../state/logContext'
import DaySummary from './DaySummary'

const DATE = '2026-11-09'

function setup(logged: number, saved = false) {
  const base = makeDay(DATE, 'cb-a')
  const day = {
    ...base,
    exercises: [
      {
        id: 'press',
        name: 'Press',
        target: '8',
        sets: Array.from({ length: 3 }, (_, i) =>
          i < logged ? { w: 50, r: 8 } : { w: null, r: null },
        ),
      },
    ],
  }
  const clearDay = vi.fn()
  const log: Log = {
    days: saved ? { [DATE]: day } : {},
    view: () => day,
    edit: vi.fn(),
    clearDay,
    exportAll: vi.fn(),
    importAll: vi.fn(),
    restorePrevious: vi.fn(),
    status: null,
  }
  render(
    <LogContext value={log}>
      <DaySummary date={DATE} />
    </LogContext>,
  )
  return { clearDay }
}

describe('DaySummary', () => {
  it('counts only sets with numbers', () => {
    setup(2)
    expect(screen.getByText(/sets logged/)).toHaveTextContent('2 sets logged')
  })

  it('says 0 sets when nothing is logged', () => {
    setup(0)
    expect(screen.getByText(/sets logged/)).toHaveTextContent('0 sets logged')
  })

  it('uses the singular for one set', () => {
    setup(1)
    expect(screen.getByText(/set logged/)).toHaveTextContent('1 set logged')
  })

  it('hides Clear this day until the day is saved', () => {
    setup(2)
    expect(screen.queryByRole('button', { name: 'Clear this day' })).toBeNull()
  })

  it('clears the day after a second tap', async () => {
    const { clearDay } = setup(2, true)
    await userEvent.click(
      screen.getByRole('button', { name: 'Clear this day' }),
    )
    expect(clearDay).not.toHaveBeenCalled()
    await userEvent.click(
      screen.getByRole('button', { name: 'Tap again to clear this day' }),
    )
    expect(clearDay).toHaveBeenCalledWith(DATE)
  })
})
