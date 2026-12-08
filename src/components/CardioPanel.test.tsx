import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { describe, expect, it, vi } from 'vitest'
import { makeDay } from '../domain/factory'
import type { DayLog } from '../domain/types'
import { LogContext, type Log } from '../state/logContext'
import CardioPanel from './CardioPanel'

const DATE = '2026-11-09'

function setup(day: DayLog) {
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
      <CardioPanel date={DATE} />
    </LogContext>,
  )
  return { edit }
}

const withCardio = (type: 'cb-a' | 'cardio') => ({
  ...makeDay(DATE, type),
  cardio: { kind: 'Run', min: 20, dist: null },
})

describe('CardioPanel', () => {
  it('offers to add cardio when the day has none', async () => {
    const { edit } = setup(makeDay(DATE, 'cb-a'))
    await userEvent.click(screen.getByRole('button', { name: '+ Add cardio' }))
    expect(edit).toHaveBeenCalledWith(DATE, { type: 'addCardio' })
  })

  it('shows the saved kind, minutes and miles', () => {
    setup(withCardio('cb-a'))
    expect(screen.getByLabelText('Cardio type')).toHaveValue('Run')
    expect(screen.getByLabelText('Cardio minutes')).toHaveValue('20')
    expect(screen.getByLabelText('Cardio miles')).toHaveValue('')
  })

  it('sends the chosen kind and typed numbers', async () => {
    const { edit } = setup(withCardio('cb-a'))
    await userEvent.selectOptions(screen.getByLabelText('Cardio type'), 'Bike')
    expect(edit).toHaveBeenCalledWith(DATE, {
      type: 'setCardioKind',
      kind: 'Bike',
    })
    await userEvent.type(screen.getByLabelText('Cardio miles'), '2')
    expect(edit).toHaveBeenLastCalledWith(DATE, {
      type: 'setCardioValue',
      field: 'dist',
      value: 2,
    })
  })

  it('removes cardio after a second tap', async () => {
    const { edit } = setup(withCardio('cb-a'))
    await userEvent.click(screen.getByRole('button', { name: 'Remove' }))
    expect(edit).not.toHaveBeenCalled()
    await userEvent.click(
      screen.getByRole('button', { name: 'Tap again to remove' }),
    )
    expect(edit).toHaveBeenCalledWith(DATE, { type: 'removeCardio' })
  })

  it('has no Remove on a cardio session', () => {
    setup(withCardio('cardio'))
    expect(screen.queryByRole('button', { name: 'Remove' })).toBeNull()
  })
})
