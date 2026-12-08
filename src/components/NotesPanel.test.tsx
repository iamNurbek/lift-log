import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { useState } from 'react'
import { describe, expect, it, vi } from 'vitest'
import { makeDay } from '../domain/factory'
import { dayReducer } from '../state/reducer'
import { LogContext, type Log } from '../state/logContext'
import Exercises from './Exercises'
import NotesPanel from './NotesPanel'

const DATE = '2026-11-09'

// Applies edits with the real reducer so the stored notes change as typed.
function Harness({
  type,
  notes,
  spy,
}: {
  type: 'cb-a' | 'rest'
  notes: string
  spy: Log['edit']
}) {
  const [day, setDay] = useState({ ...makeDay(DATE, type), notes })
  const log: Log = {
    days: {},
    view: () => day,
    edit: (date, action) => {
      spy(date, action)
      setDay((current) => dayReducer(current, action))
    },
    clearDay: vi.fn(),
    exportAll: vi.fn(),
    importAll: vi.fn(),
    restorePrevious: vi.fn(),
    status: null,
  }
  return (
    <LogContext value={log}>
      <Exercises date={DATE} />
      <NotesPanel date={DATE} />
    </LogContext>
  )
}

function setup(type: 'cb-a' | 'rest' = 'cb-a', notes = '') {
  const edit = vi.fn()
  render(<Harness type={type} notes={notes} spy={edit} />)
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
      notes: 'a ',
    })
    expect(screen.getByLabelText('Notes')).toHaveValue('a ')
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
