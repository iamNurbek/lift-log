import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { describe, expect, it, vi } from 'vitest'
import { makeDay } from '../domain/factory'
import { LogContext, type Log } from '../state/logContext'
import AddExercise from './AddExercise'

function setup() {
  const edit = vi.fn()
  const log: Log = {
    days: {},
    view: (date) => makeDay(date, 'cb-a'),
    edit,
    clearDay: vi.fn(),
    exportAll: vi.fn(),
    importAll: vi.fn(),
    restorePrevious: vi.fn(),
    status: null,
  }
  render(
    <LogContext value={log}>
      <AddExercise date="2026-11-09" />
    </LogContext>,
  )
  return { edit, input: screen.getByLabelText('New exercise name') }
}

describe('AddExercise', () => {
  it('adds with a new id and clears the input, from the button', async () => {
    const { edit, input } = setup()
    await userEvent.type(input, 'Face pull')
    await userEvent.click(screen.getByRole('button', { name: 'Add' }))
    expect(edit).toHaveBeenCalledWith(
      '2026-11-09',
      expect.objectContaining({ type: 'addExercise', name: 'Face pull' }),
    )
    expect(input).toHaveValue('')
  })

  it('adds when Enter is pressed', async () => {
    const { edit, input } = setup()
    await userEvent.type(input, 'Dips{Enter}')
    expect(edit).toHaveBeenCalledOnce()
  })

  it('ignores a blank name and keeps the typed text', async () => {
    const { edit, input } = setup()
    await userEvent.type(input, '   {Enter}')
    expect(edit).not.toHaveBeenCalled()
    expect(input).toHaveValue('   ')
  })
})
