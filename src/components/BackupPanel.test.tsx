import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { LogContext, type Log } from '../state/logContext'
import BackupPanel from './BackupPanel'

function setup(exportAll: Log['exportAll']) {
  const log: Log = {
    days: {},
    view: vi.fn(),
    edit: vi.fn(),
    clearDay: vi.fn(),
    exportAll,
    status: null,
  }
  render(
    <LogContext value={log}>
      <BackupPanel />
    </LogContext>,
  )
}

describe('BackupPanel', () => {
  afterEach(() => {
    vi.restoreAllMocks()
    vi.unstubAllGlobals()
  })

  it('downloads the exported log as a dated json file', async () => {
    const create = vi.fn(() => 'blob:backup')
    vi.stubGlobal('URL', { createObjectURL: create, revokeObjectURL: vi.fn() })
    let name = ''
    vi.spyOn(HTMLAnchorElement.prototype, 'click').mockImplementation(function (
      this: HTMLAnchorElement,
    ) {
      name = this.download
    })
    setup(() => Promise.resolve('{"days":{}}'))

    await userEvent.click(screen.getByRole('button', { name: 'Export backup' }))

    expect(name).toMatch(/^lift-log-\d{4}-\d{2}-\d{2}\.json$/)
    expect(create).toHaveBeenCalledOnce()
    expect(screen.queryByRole('alert')).toBeNull()
  })

  it('shows why the export failed and downloads nothing', async () => {
    const click = vi.spyOn(HTMLAnchorElement.prototype, 'click')
    setup(() =>
      Promise.reject(new Error('Some of the stored log cannot be read.')),
    )

    await userEvent.click(screen.getByRole('button', { name: 'Export backup' }))

    expect((await screen.findByRole('alert')).textContent).toBe(
      'Some of the stored log cannot be read.',
    )
    expect(click).not.toHaveBeenCalled()
  })
})
