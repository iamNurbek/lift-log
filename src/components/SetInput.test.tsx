import { render, screen } from '@testing-library/react'
import { describe, expect, it } from 'vitest'
import SetInput from './SetInput'

const noop = () => undefined

describe('SetInput', () => {
  it('shows a stored value that changes from outside', () => {
    const props = {
      label: 'Weight',
      unit: 'lb',
      inputMode: 'decimal' as const,
      onChange: noop,
    }
    const { rerender } = render(<SetInput value={50} {...props} />)
    expect(screen.getByLabelText('Weight')).toHaveValue('50')
    rerender(<SetInput value={null} {...props} />)
    expect(screen.getByLabelText('Weight')).toHaveValue('')
  })
})
