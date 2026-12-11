import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { describe, expect, it, vi } from 'vitest'
import ConfirmButton from './ConfirmButton'

function setup() {
  const onConfirm = vi.fn()
  render(
    <>
      <ConfirmButton
        label="Remove"
        armedLabel="Tap again to remove"
        onConfirm={onConfirm}
      />
      <button type="button">Elsewhere</button>
    </>,
  )
  return { onConfirm }
}

describe('ConfirmButton', () => {
  it('announces the armed label to screen readers', async () => {
    setup()
    const live = document.querySelector('[aria-live="polite"]')
    expect(live).toBeEmptyDOMElement()
    await userEvent.click(screen.getByRole('button', { name: 'Remove' }))
    expect(live).toHaveTextContent('Tap again to remove')
    await userEvent.click(
      screen.getByRole('button', { name: 'Tap again to remove' }),
    )
    expect(live).toBeEmptyDOMElement()
  })

  it('arms on the first tap and acts on the second', async () => {
    const { onConfirm } = setup()
    await userEvent.click(screen.getByRole('button', { name: 'Remove' }))
    expect(onConfirm).not.toHaveBeenCalled()
    await userEvent.click(
      screen.getByRole('button', { name: 'Tap again to remove' }),
    )
    expect(onConfirm).toHaveBeenCalledOnce()
    expect(screen.getByRole('button', { name: 'Remove' })).toBeVisible()
  })

  it('disarms when anything else is tapped', async () => {
    const { onConfirm } = setup()
    await userEvent.click(screen.getByRole('button', { name: 'Remove' }))
    await userEvent.click(screen.getByRole('button', { name: 'Elsewhere' }))
    expect(screen.getByRole('button', { name: 'Remove' })).toBeVisible()
    await userEvent.click(screen.getByRole('button', { name: 'Remove' }))
    expect(onConfirm).not.toHaveBeenCalled()
  })

  it('disarms when focus moves away by keyboard', async () => {
    setup()
    await userEvent.click(screen.getByRole('button', { name: 'Remove' }))
    await userEvent.tab()
    expect(screen.getByRole('button', { name: 'Remove' })).toBeVisible()
  })
})
