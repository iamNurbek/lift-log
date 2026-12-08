import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { LogContext, type Log } from '../state/logContext'
import BackupPanel from './BackupPanel'

function setup(
  exportAll: Log['exportAll'] = vi.fn(),
  importAll: Log['importAll'] = vi.fn(),
  restorePrevious: Log['restorePrevious'] = vi.fn(),
) {
  const log: Log = {
    days: {},
    view: vi.fn(),
    edit: vi.fn(),
    clearDay: vi.fn(),
    exportAll,
    importAll,
    restorePrevious,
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
    vi.useRealTimers()
  })

  it('downloads the exported log as a dated json file', async () => {
    vi.useFakeTimers({ shouldAdvanceTime: true })
    const create = vi.fn(() => 'blob:backup')
    const revoke = vi.fn()
    vi.stubGlobal('URL', { createObjectURL: create, revokeObjectURL: revoke })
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
    expect(revoke).not.toHaveBeenCalled()
    vi.runAllTimers()
    expect(revoke).toHaveBeenCalledWith('blob:backup')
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

  async function pick(importAll: Log['importAll'], text: string) {
    setup(undefined, importAll)
    await userEvent.click(screen.getByRole('button', { name: 'Import backup' }))
    await userEvent.click(
      screen.getByRole('button', { name: 'Replace everything with a file?' }),
    )
    await userEvent.upload(
      screen.getByLabelText('Backup file'),
      new File([text], 'b.json', { type: 'application/json' }),
    )
  }

  it('imports the chosen file after a second tap', async () => {
    const importAll = vi.fn(() => Promise.resolve())
    await pick(importAll, '{"version":1,"days":{}}')

    expect(importAll).toHaveBeenCalledWith('{"version":1,"days":{}}')
    expect((await screen.findByRole('status')).textContent).toBe(
      'Backup restored. The old log was kept in this browser.',
    )
  })

  it('refuses a file that is too big to be a backup', async () => {
    const importAll = vi.fn()
    await pick(importAll, 'x'.repeat(5_000_001))

    expect((await screen.findByRole('alert')).textContent).toContain('too big')
    expect(importAll).not.toHaveBeenCalled()
  })

  it('does not import on the first tap', async () => {
    const importAll = vi.fn()
    setup(undefined, importAll)
    await userEvent.click(screen.getByRole('button', { name: 'Import backup' }))
    expect(importAll).not.toHaveBeenCalled()
  })

  it('shows the reason a file was refused', async () => {
    const importAll = vi.fn(() =>
      Promise.reject(
        new Error('That backup is from a newer version of Lift Log.'),
      ),
    )
    await pick(importAll, '{"version":2}')

    expect((await screen.findByRole('alert')).textContent).toContain(
      'newer version',
    )
    expect(screen.queryByRole('status')).toBeNull()
  })

  it('restores the previous log after a second tap', async () => {
    const restorePrevious = vi.fn(() => Promise.resolve())
    setup(undefined, undefined, restorePrevious)
    await userEvent.click(
      screen.getByRole('button', { name: 'Restore previous log' }),
    )
    expect(restorePrevious).not.toHaveBeenCalled()
    await userEvent.click(
      screen.getByRole('button', {
        name: 'Swap back to the log before the last import?',
      }),
    )
    expect((await screen.findByRole('status')).textContent).toBe(
      'Previous log restored.',
    )
  })
})
