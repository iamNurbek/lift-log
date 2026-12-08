import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { describe, expect, it, vi } from 'vitest'
import { makeDay } from '../domain/factory'
import type { DayLog } from '../domain/types'
import { LogContext, type Log } from '../state/logContext'
import SessionChips from './SessionChips'

const DATE = '2026-11-09' // Monday, plans Chest & Back A.

function setup(day: DayLog = makeDay(DATE, 'cb-a')) {
  const edit = vi.fn()
  const log: Log = {
    days: {},
    view: () => day,
    edit,
    clearDay: vi.fn(),
    exportAll: vi.fn(),
    importAll: vi.fn(),
    restorePrevious: vi.fn(),
    status: null,
  }
  render(
    <LogContext value={log}>
      <SessionChips date={DATE} />
    </LogContext>,
  )
  return { edit }
}

// makeDay gives every exercise a new random id, so compare type and names.
function expectSwitchedToLegs(edit: ReturnType<typeof vi.fn>) {
  expect(edit).toHaveBeenCalledOnce()
  const [date, action] = edit.mock.calls[0] as [
    string,
    { type: string; fresh: DayLog },
  ]
  expect(date).toBe(DATE)
  expect(action.type).toBe('switchSession')
  expect(action.fresh.type).toBe('legs')
  expect(action.fresh.exercises.map((e) => e.name)).toEqual(
    makeDay(DATE, 'legs').exercises.map((e) => e.name),
  )
}

function withLoggedSet(): DayLog {
  const day = makeDay(DATE, 'cb-a')
  const [first, ...rest] = day.exercises
  if (!first) throw new Error('template has no exercises')
  const sets = [{ w: 50, r: 8 }, ...first.sets.slice(1)]
  return { ...day, exercises: [{ ...first, sets }, ...rest] }
}

describe('SessionChips', () => {
  it('marks the current session', () => {
    setup()
    expect(
      screen.getByRole('button', { name: 'Chest & Back A' }),
    ).toHaveAttribute('aria-pressed', 'true')
    expect(screen.getByRole('button', { name: 'Legs' })).toHaveAttribute(
      'aria-pressed',
      'false',
    )
  })

  it('switches at once when nothing is logged', async () => {
    const { edit } = setup()
    await userEvent.click(screen.getByRole('button', { name: 'Legs' }))
    expectSwitchedToLegs(edit)
  })

  it('asks first when sets are logged, and keeps them on Keep', async () => {
    const { edit } = setup(withLoggedSet())
    await userEvent.click(screen.getByRole('button', { name: 'Legs' }))
    expect(edit).not.toHaveBeenCalled()
    expect(screen.getByRole('alert')).toHaveTextContent(
      'Switch to Legs? This clears the 1 set logged for this day.',
    )
    await userEvent.click(screen.getByRole('button', { name: 'Keep' }))
    expect(edit).not.toHaveBeenCalled()
    expect(screen.queryByRole('alert')).toBeNull()
  })

  it('switches after the user confirms', async () => {
    const { edit } = setup(withLoggedSet())
    await userEvent.click(screen.getByRole('button', { name: 'Legs' }))
    await userEvent.click(screen.getByRole('button', { name: 'Switch' }))
    expectSwitchedToLegs(edit)
  })

  it('switches at once when only notes are typed, since they survive', async () => {
    const { edit } = setup({ ...makeDay(DATE, 'cb-a'), notes: 'felt strong' })
    await userEvent.click(screen.getByRole('button', { name: 'Legs' }))
    expectSwitchedToLegs(edit)
  })

  it('switches at once when only cardio is typed, since it survives', async () => {
    const { edit } = setup({
      ...makeDay(DATE, 'cb-a'),
      cardio: { kind: 'Run', min: 20, dist: null },
    })
    await userEvent.click(screen.getByRole('button', { name: 'Legs' }))
    expectSwitchedToLegs(edit)
  })

  it('asks about the latest choice when another chip is tapped', async () => {
    setup(withLoggedSet())
    await userEvent.click(screen.getByRole('button', { name: 'Legs' }))
    await userEvent.click(screen.getByRole('button', { name: 'Cardio' }))
    expect(screen.getByRole('alert')).toHaveTextContent('Switch to Cardio?')
  })

  it('does nothing when the current session is tapped', async () => {
    const { edit } = setup()
    await userEvent.click(
      screen.getByRole('button', { name: 'Chest & Back A' }),
    )
    expect(edit).not.toHaveBeenCalled()
  })
})
