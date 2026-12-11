import { useState } from 'react'
import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { describe, expect, it, vi } from 'vitest'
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

  it('drops letters as they are typed', async () => {
    const onChange = vi.fn()
    function Holder() {
      const [value, setValue] = useState<number | null>(null)
      return (
        <SetInput
          value={value}
          label="Weight"
          unit="lb"
          inputMode="decimal"
          onChange={(next) => {
            onChange(next)
            setValue(next)
          }}
        />
      )
    }
    render(<Holder />)
    await userEvent.type(screen.getByLabelText('Weight'), 'a7b2,5')
    expect(screen.getByLabelText('Weight')).toHaveValue('72,5')
    expect(onChange).toHaveBeenLastCalledWith(72.5)
  })
})
