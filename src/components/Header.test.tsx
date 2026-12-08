import { render, screen } from '@testing-library/react'
import { describe, expect, it, vi } from 'vitest'
import { LogContext, type Log, type SaveStatus } from '../state/logContext'
import Header from './Header'

function renderWith(status: SaveStatus | null) {
  const log: Log = {
    days: {},
    view: vi.fn(),
    edit: vi.fn(),
    clearDay: vi.fn(),
    exportAll: vi.fn(),
    importAll: vi.fn(),
    restorePrevious: vi.fn(),
    status,
  }
  render(
    <LogContext value={log}>
      <Header />
    </LogContext>,
  )
}

describe('Header', () => {
  it('shows the app title', () => {
    renderWith(null)
    expect(
      screen.getByRole('heading', { level: 1, name: 'Lift Log' }),
    ).toBeInTheDocument()
  })

  it('shows nothing in the status area before the first edit', () => {
    renderWith(null)
    expect(screen.getByRole('status')).toBeEmptyDOMElement()
  })

  it.each<[SaveStatus, boolean]>([
    ['Saving…', false],
    ['Saved', false],
    ["Couldn't save", true],
    ['Storage full', true],
  ])('shows "%s" and warns only on failures', (status, warns) => {
    renderWith(status)
    const label = screen.getByRole('status')
    expect(label).toHaveTextContent(status)
    expect(label.classList.contains('text-warn')).toBe(warns)
  })
})
