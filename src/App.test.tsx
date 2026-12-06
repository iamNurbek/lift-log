import { render, screen } from '@testing-library/react'
import { describe, expect, it } from 'vitest'
import App from './App'

describe('App', () => {
  it('renders the app title once saved days have loaded', async () => {
    render(<App />)
    expect(
      await screen.findByRole('heading', { level: 1, name: 'Lift Log' }),
    ).toBeInTheDocument()
  })
})
