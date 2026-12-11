import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { useState } from 'react'
import { describe, expect, it, vi } from 'vitest'
import { makeDay } from '../domain/factory'
import type { DayLog, ExerciseLog } from '../domain/types'
import { dayReducer } from '../state/reducer'
import { LogContext, type Log } from '../state/logContext'
import ExerciseCard from './ExerciseCard'

const DATE = '2026-11-09'

const exercise: ExerciseLog = {
  id: 'press',
  name: 'Incline DB press',
  target: '6–8',
  sets: [
    { w: 55, r: 8 },
    { w: null, r: null },
  ],
}

// Applies edits with the real reducer, as the log provider does, so inputs
// see their stored value change.
function Harness({
  initial,
  spy,
  days = {},
}: {
  initial: ExerciseLog
  spy: Log['edit']
  days?: Log['days']
}) {
  const [day, setDay] = useState<DayLog>({
    ...makeDay(DATE, 'cb-a'),
    exercises: [initial],
  })
  const log: Log = {
    days,
    view: () => day,
    edit: (date, action) => {
      spy(date, action)
      setDay((d) => dayReducer(d, action))
    },
    clearDay: vi.fn(),
    exportAll: vi.fn(),
    importAll: vi.fn(),
    restorePrevious: vi.fn(),
    status: null,
  }
  return (
    <LogContext value={log}>
      {day.exercises.map((e) => (
        <ExerciseCard key={e.id} date={DATE} exercise={e} />
      ))}
    </LogContext>
  )
}

function setup(ex: ExerciseLog = exercise, days: Log['days'] = {}) {
  const edit = vi.fn()
  render(<Harness initial={ex} spy={edit} days={days} />)
  return { edit }
}

describe('ExerciseCard', () => {
  it('groups the fields under a region named after the exercise', () => {
    setup()
    expect(
      screen.getByRole('region', { name: 'Incline DB press' }),
    ).toContainElement(screen.getByLabelText('Set 1 weight'))
  })

  it('shows the name, the sets by target pill and one row per set', () => {
    setup()
    expect(screen.getByLabelText(/Exercise name/)).toHaveValue(
      'Incline DB press',
    )
    expect(screen.getByText('2 × 6–8')).toBeVisible()
    expect(screen.getByLabelText('Set 1 weight')).toHaveValue('55')
    expect(screen.getByLabelText('Set 1 reps')).toHaveValue('8')
    expect(screen.getByLabelText('Set 2 weight')).toHaveValue('')
  })

  it('sends typed numbers for the right set and field', async () => {
    const { edit } = setup()
    await userEvent.type(screen.getByLabelText('Set 2 reps'), '9')
    expect(edit).toHaveBeenCalledWith(DATE, {
      type: 'setValue',
      exerciseId: 'press',
      setIndex: 1,
      field: 'r',
      value: 9,
    })
  })

  it('accepts a comma as the decimal separator and keeps what was typed', async () => {
    const { edit } = setup()
    const weight = screen.getByLabelText('Set 2 weight')
    await userEvent.type(weight, '52,5')
    expect(edit).toHaveBeenLastCalledWith(
      DATE,
      expect.objectContaining({ field: 'w', value: 52.5 }),
    )
    expect(weight).toHaveValue('52,5')
  })

  it('sends null when a field is cleared or not a number', async () => {
    const { edit } = setup()
    await userEvent.type(
      screen.getByLabelText('Set 1 weight'),
      '{Backspace>2/}',
    )
    expect(edit).toHaveBeenLastCalledWith(
      DATE,
      expect.objectContaining({ field: 'w', value: null }),
    )
  })

  it('says there is no history for a new exercise', () => {
    setup()
    expect(screen.getByText('No previous log for this one yet.')).toBeVisible()
  })

  it('shows the latest earlier session of the same exercise', () => {
    const earlier = {
      ...makeDay('2026-11-02', 'cb-a'),
      exercises: [
        {
          ...exercise,
          id: 'old',
          sets: [
            { w: 50, r: 8 },
            { w: null, r: 12 },
          ],
        },
      ],
    }
    setup(exercise, { '2026-11-02': earlier })
    expect(screen.getByText('50×8 · BW×12')).toBeVisible()
    expect(screen.getByText(/^Last \(Nov 2\):/)).toBeVisible()
  })

  it('uses last time per set as faint placeholders', () => {
    const earlier = {
      ...makeDay('2026-11-02', 'cb-a'),
      exercises: [
        {
          ...exercise,
          id: 'old',
          sets: [
            { w: 50, r: 8 },
            { w: null, r: 12 },
          ],
        },
      ],
    }
    setup(
      {
        ...exercise,
        sets: [
          { w: null, r: null },
          { w: null, r: null },
          { w: null, r: null },
        ],
      },
      { '2026-11-02': earlier },
    )
    expect(screen.getByLabelText('Set 1 weight')).toHaveAttribute(
      'placeholder',
      '50',
    )
    expect(screen.getByLabelText('Set 1 reps')).toHaveAttribute(
      'placeholder',
      '8',
    )
    expect(screen.getByLabelText('Set 2 weight')).toHaveAttribute(
      'placeholder',
      '',
    )
    expect(screen.getByLabelText('Set 2 reps')).toHaveAttribute(
      'placeholder',
      '12',
    )
    expect(screen.getByLabelText('Set 3 reps')).toHaveAttribute(
      'placeholder',
      '',
    )
  })

  it('has no placeholders without history', () => {
    setup()
    expect(screen.getByLabelText('Set 2 reps')).toHaveAttribute(
      'placeholder',
      '',
    )
  })

  it('adds an empty set with + Set', async () => {
    setup()
    await userEvent.click(screen.getByRole('button', { name: '+ Set' }))
    expect(screen.getByText('3 × 6–8')).toBeVisible()
    expect(screen.getByLabelText('Set 3 weight')).toHaveValue('')
    expect(screen.getByLabelText('Set 3 reps')).toHaveValue('')
  })

  it('removes the last set with − Set but never goes below one', async () => {
    setup()
    await userEvent.click(screen.getByRole('button', { name: '− Set' }))
    expect(screen.getByText('1 × 6–8')).toBeVisible()
    expect(screen.queryByLabelText('Set 2 weight')).toBeNull()
    expect(screen.getByRole('button', { name: '− Set' })).toBeDisabled()
  })

  it('renames on blur and updates last time for the new name', async () => {
    const earlier = {
      ...makeDay('2026-11-02', 'cb-a'),
      exercises: [
        {
          ...exercise,
          id: 'old',
          name: 'Machine press',
          sets: [{ w: 90, r: 10 }],
        },
      ],
    }
    const { edit } = setup(exercise, { '2026-11-02': earlier })
    const name = screen.getByLabelText(/Exercise name/)
    await userEvent.clear(name)
    await userEvent.type(name, 'Machine press')
    await userEvent.tab()
    expect(edit).toHaveBeenCalledWith(DATE, {
      type: 'renameExercise',
      exerciseId: 'press',
      name: 'Machine press',
    })
    expect(screen.getByText('90×10')).toBeVisible()
  })

  it('restores the old name when it is left empty', async () => {
    const { edit } = setup()
    const name = screen.getByLabelText(/Exercise name/)
    await userEvent.clear(name)
    await userEvent.tab()
    expect(name).toHaveValue('Incline DB press')
    expect(edit).not.toHaveBeenCalled()
  })

  it('renames when Enter is pressed', async () => {
    const { edit } = setup()
    const name = screen.getByLabelText(/Exercise name/)
    await userEvent.type(name, ' 2{Enter}')
    expect(edit).toHaveBeenCalledWith(
      DATE,
      expect.objectContaining({ name: 'Incline DB press 2' }),
    )
  })

  it('removes the exercise only after a second tap', async () => {
    const { edit } = setup()
    await userEvent.click(screen.getByRole('button', { name: 'Remove' }))
    expect(edit).not.toHaveBeenCalled()
    await userEvent.click(
      screen.getByRole('button', { name: 'Tap again to remove' }),
    )
    expect(edit).toHaveBeenCalledWith(DATE, {
      type: 'removeExercise',
      exerciseId: 'press',
    })
    expect(screen.queryByLabelText(/Exercise name/)).toBeNull()
  })

  it('suggests more weight when every set last time hit the top of the target', () => {
    const earlier = {
      ...makeDay('2026-11-02', 'cb-a'),
      exercises: [
        {
          ...exercise,
          id: 'old',
          sets: [
            { w: 55, r: 8 },
            { w: 55, r: 8 },
          ],
        },
      ],
    }
    setup(exercise, { '2026-11-02': earlier })
    expect(screen.getByText('Hit 8 on every set. Add weight.')).toBeVisible()
  })

  it('shows no hint when a set missed the top of the target', () => {
    const earlier = {
      ...makeDay('2026-11-02', 'cb-a'),
      exercises: [
        {
          ...exercise,
          id: 'old',
          sets: [
            { w: 55, r: 8 },
            { w: 55, r: 6 },
          ],
        },
      ],
    }
    setup(exercise, { '2026-11-02': earlier })
    expect(screen.queryByText(/Add weight/)).toBeNull()
  })

  it('drops a trailing space after a rename that changes nothing', async () => {
    setup()
    const name = screen.getByLabelText(/Exercise name/)
    await userEvent.type(name, ' ')
    await userEvent.tab()
    expect(name).toHaveValue('Incline DB press')
  })

  it('asks before removing a set that has numbers in it', async () => {
    setup({
      ...exercise,
      sets: [
        { w: 55, r: 8 },
        { w: 60, r: 6 },
      ],
    })
    await userEvent.click(screen.getByRole('button', { name: '− Set' }))
    expect(screen.getByLabelText('Set 2 weight')).toHaveValue('60')
    await userEvent.click(
      screen.getByRole('button', { name: 'Tap again to remove set' }),
    )
    expect(screen.queryByLabelText('Set 2 weight')).toBeNull()
  })

  it('lines placeholders up with the set they came from', () => {
    const earlier = {
      ...makeDay('2026-11-02', 'cb-a'),
      exercises: [
        {
          ...exercise,
          id: 'old',
          sets: [
            { w: null, r: null },
            { w: 60, r: 10 },
          ],
        },
      ],
    }
    setup(exercise, { '2026-11-02': earlier })
    expect(screen.getByLabelText('Set 1 weight')).toHaveAttribute(
      'placeholder',
      '',
    )
    expect(screen.getByLabelText('Set 2 weight')).toHaveAttribute(
      'placeholder',
      '60',
    )
  })
})
