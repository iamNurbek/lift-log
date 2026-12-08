import { render, screen } from '@testing-library/react'
import { describe, expect, it, vi } from 'vitest'
import { WEEKLY_PLAN } from '../data/templates'
import { weekdayOf } from '../domain/dates'
import { makeDay } from '../domain/factory'
import type { DayLog } from '../domain/types'
import { LogContext, type Log } from '../state/logContext'
import DayHeader from './DayHeader'

// Monday 2026-11-09 plans Chest & Back A.
function setup(date: string, saved: Record<string, DayLog> = {}) {
  const log: Log = {
    days: saved,
    view: (d) => saved[d] ?? makeDay(d, WEEKLY_PLAN[weekdayOf(d)]),
    edit: vi.fn(),
    clearDay: vi.fn(),
    exportAll: vi.fn(),
    importAll: vi.fn(),
    restorePrevious: vi.fn(),
    status: null,
  }
  render(
    <LogContext value={log}>
      <DayHeader date={date} today="2026-11-10" />
    </LogContext>,
  )
}

describe('DayHeader', () => {
  it('shows the date and that the day is on plan', () => {
    setup('2026-11-09')
    expect(screen.getByRole('heading', { name: 'Mon, Nov 9' })).toBeVisible()
    expect(screen.getByText('Yesterday · On plan')).toBeVisible()
  })

  it('names the planned session after a different one was chosen', () => {
    setup('2026-11-09', { '2026-11-09': makeDay('2026-11-09', 'legs') })
    expect(
      screen.getByText('Yesterday · Planned: Chest & Back A'),
    ).toBeVisible()
  })

  it('leaves out the relative word for a far date', () => {
    setup('2026-11-20')
    expect(screen.getByText('On plan')).toBeVisible()
  })
})
