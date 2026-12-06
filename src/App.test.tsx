import { act, render, screen } from '@testing-library/react'
import { afterEach, describe, expect, it, vi } from 'vitest'
import App from './App'

afterEach(() => {
  vi.useRealTimers()
})

describe('App', () => {
  it('renders the app title once saved days have loaded', async () => {
    render(<App />)
    expect(
      await screen.findByRole('heading', { level: 1, name: 'Lift Log' }),
    ).toBeInTheDocument()
  })

  it('moves to the new day when the app is reopened after midnight', async () => {
    vi.useFakeTimers({ toFake: ['Date'], now: new Date(2026, 10, 9, 23, 0) })
    render(<App />)
    expect(await screen.findByText('Today · On plan')).toBeVisible()
    expect(screen.getByRole('heading', { name: 'Mon, Nov 9' })).toBeVisible()

    vi.setSystemTime(new Date(2026, 10, 10, 8, 0))
    act(() => {
      document.dispatchEvent(new Event('visibilitychange'))
    })

    expect(screen.getByRole('heading', { name: 'Tue, Nov 10' })).toBeVisible()
  })
})
