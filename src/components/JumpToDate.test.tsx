import { fireEvent, render, screen } from '@testing-library/react'
import { describe, expect, it, vi } from 'vitest'
import JumpToDate from './JumpToDate'

function setup() {
  const onSelect = vi.fn()
  render(<JumpToDate selected="2026-11-11" onSelect={onSelect} />)
  return { onSelect, input: screen.getByLabelText('Jump to date') }
}

describe('JumpToDate', () => {
  it('shows the selected date', () => {
    expect(setup().input).toHaveValue('2026-11-11')
  })

  it('selects a valid date', () => {
    const { onSelect, input } = setup()
    fireEvent.change(input, { target: { value: '2026-12-25' } })
    expect(onSelect).toHaveBeenCalledWith('2026-12-25')
  })

  it('ignores a cleared input', () => {
    const { onSelect, input } = setup()
    fireEvent.change(input, { target: { value: '' } })
    expect(onSelect).not.toHaveBeenCalled()
  })

  it('ignores a year typed halfway, like 0002', () => {
    const { onSelect, input } = setup()
    fireEvent.change(input, { target: { value: '0002-11-11' } })
    expect(onSelect).not.toHaveBeenCalled()
  })
})
