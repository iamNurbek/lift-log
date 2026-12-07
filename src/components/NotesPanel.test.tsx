import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { describe, expect, it, vi } from 'vitest'
import { makeDay } from '../domain/factory'
import { LogContext, type Log } from '../state/logContext'
import Exercises from './Exercises'
import NotesPanel from './NotesPanel'

const DATE = '2026-11-09'

function setup(type: 'cb-a' | 'rest' = 'cb-a', notes = '') {
  const edit = vi.fn()
  const log: Log = {
    days: {},
    view: () => ({ ...makeDay(DATE, type), notes }),
    edit,
    clearDay: vi.fn(),
    status: null,
  }
  render(
    <LogContext value={log}>
      <Exercises date={DATE} />
      <NotesPanel date={DATE} />
    </LogContext>,
  )
  return { edit }
}

describe('NotesPanel', () => {
  it('shows the saved notes', () => {
    setup('cb-a', 'felt strong')
    expect(screen.getByLabelText('Notes')).toHaveValue('felt strong')
  })

  it('sends typed notes untrimmed', async () => {
    const { edit } = setup()
    await userEvent.type(screen.getByLabelText('Notes'), 'a ')
    expect(edit).toHaveBeenLastCalledWith(DATE, {
      type: 'setNotes',
      notes: ' ',
    })
  })
})

describe('rest day message', () => {
  it('shows only on a rest day', () => {
    setup('rest')
    expect(screen.getByText(/Rest day\. Walk/)).toBeVisible()
  })

  it('is absent on a training day', () => {
    setup('cb-a')
    expect(screen.queryByText(/Rest day\. Walk/)).toBeNull()
  })
})
