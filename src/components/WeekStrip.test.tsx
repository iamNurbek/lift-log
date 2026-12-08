import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { describe, expect, it, vi } from 'vitest'
import { WEEKLY_PLAN } from '../data/templates'
import { weekdayOf } from '../domain/dates'
import { makeDay } from '../domain/factory'
import type { DayLog } from '../domain/types'
import { LogContext, type Log } from '../state/logContext'
import WeekStrip from './WeekStrip'

// Monday 2026-11-09 to Sunday 2026-11-15.
function setup(saved: Record<string, DayLog> = {}, selected = '2026-11-11') {
  const onSelect = vi.fn()
  const log: Log = {
    days: saved,
    view: (date) => saved[date] ?? makeDay(date, WEEKLY_PLAN[weekdayOf(date)]),
    edit: vi.fn(),
    clearDay: vi.fn(),
    exportAll: vi.fn(),
    importAll: vi.fn(),
    restorePrevious: vi.fn(),
    status: null,
  }
  render(
    <LogContext value={log}>
      <WeekStrip selected={selected} today="2026-11-10" onSelect={onSelect} />
    </LogContext>,
  )
  return { onSelect }
}

describe('WeekStrip', () => {
  it('shows the selected date’s week from Monday to Sunday', () => {
    setup()
    const names = screen
      .getAllByRole('button')
      .map((b) => b.ariaLabel)
      .slice(1, 8)
    expect(names).toHaveLength(7)
    expect(names[0]).toBe('Mon, Nov 9, C&B A')
    expect(names[6]).toMatch(/^Sun, Nov 15/)
  })

  it('marks the selected day and today', () => {
    setup()
    expect(
      screen.getByRole('button', { name: /^Wed, Nov 11/ }),
    ).toHaveAttribute('aria-pressed', 'true')
    expect(screen.getByRole('button', { name: /^Mon, Nov 9/ })).toHaveAttribute(
      'aria-pressed',
      'false',
    )
    expect(
      screen.getByRole('button', { name: /^Tue, Nov 10/ }),
    ).toHaveAttribute('aria-current', 'date')
  })

  it('shows the saved session instead of the planned one', () => {
    setup({ '2026-11-09': makeDay('2026-11-09', 'legs') })
    expect(
      screen.getByRole('button', { name: /^Mon, Nov 9, Legs/ }),
    ).toBeVisible()
  })

  it('flags only days with typed content as logged', () => {
    const logged = { ...makeDay('2026-11-10', 'sh-a'), notes: 'felt strong' }
    setup({ '2026-11-10': logged })
    expect(
      screen.getByRole('button', { name: /^Tue, Nov 10.*logged$/ }),
    ).toBeVisible()
    expect(
      screen.getByRole('button', { name: /^Thu, Nov 12, Rest$/ }),
    ).toBeVisible()
    expect(screen.getAllByRole('button', { name: /logged$/ })).toHaveLength(1)
  })

  it('moves a week back or forward keeping the weekday', async () => {
    const { onSelect } = setup()
    await userEvent.click(screen.getByRole('button', { name: 'Previous week' }))
    expect(onSelect).toHaveBeenLastCalledWith('2026-11-04')
    await userEvent.click(screen.getByRole('button', { name: 'Next week' }))
    expect(onSelect).toHaveBeenLastCalledWith('2026-11-18')
  })

  it('selects the tapped date', async () => {
    const { onSelect } = setup()
    await userEvent.click(screen.getByRole('button', { name: /^Fri, Nov 13/ }))
    expect(onSelect).toHaveBeenCalledWith('2026-11-13')
  })
})
