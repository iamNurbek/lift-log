import { render, screen } from '@testing-library/react'
import { describe, expect, it, vi } from 'vitest'
import { makeDay } from '../domain/factory'
import { LogContext, type Log } from '../state/logContext'
import DaySummary from './DaySummary'

const DATE = '2026-11-09'

function setup(logged: number) {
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
  const log: Log = {
    days: {},
    view: () => day,
    edit: vi.fn(),
    clearDay: vi.fn(),
    status: null,
  }
  render(
    <LogContext value={log}>
      <DaySummary date={DATE} />
    </LogContext>,
  )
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
})
