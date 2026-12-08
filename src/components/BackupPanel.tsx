import { useRef, useState } from 'react'
import { todayYmd } from '../domain/dates'
import { useLog } from '../state/logContext'
import ConfirmButton from './ConfirmButton'

// A real log is well under 1 MB. Anything this big is the wrong file.
const MAX_BACKUP_BYTES = 5_000_000

export default function BackupPanel() {
  const { exportAll, importAll, restorePrevious } = useLog()
  const [message, setMessage] = useState<{ ok: boolean; text: string } | null>(
    null,
  )
  const picker = useRef<HTMLInputElement>(null)

  const upload = async (file: File | undefined) => {
    if (!file) return
    setMessage(null)
    if (file.size > MAX_BACKUP_BYTES) {
      setMessage({ ok: false, text: 'That file is too big to be a backup.' })
      return
    }
    try {
      await importAll(await file.text())
      setMessage({
        ok: true,
        text: 'Backup restored. The old log was kept in this browser.',
      })
    } catch (e) {
      setMessage({
        ok: false,
        text: e instanceof Error ? e.message : "Couldn't read that file.",
      })
    }
  }

  const restore = async () => {
    try {
      await restorePrevious()
      setMessage({ ok: true, text: 'Previous log restored.' })
    } catch (e) {
      setMessage({
        ok: false,
        text: e instanceof Error ? e.message : "Couldn't restore.",
      })
    }
  }

  const download = async () => {
    try {
      const json = await exportAll()
      const url = URL.createObjectURL(
        new Blob([json], { type: 'application/json' }),
      )
      const link = document.createElement('a')
      link.href = url
      link.download = `lift-log-${todayYmd()}.json`
      link.click()
      // Safari can cancel the download if the URL is revoked at once.
      setTimeout(() => {
        URL.revokeObjectURL(url)
      }, 1000)
      setMessage(null)
    } catch (e) {
      setMessage({
        ok: false,
        text: e instanceof Error ? e.message : "Couldn't export the log.",
      })
    }
  }

  return (
    <div className="flex flex-wrap items-center">
      <button
        type="button"
        onClick={() => {
          void download()
        }}
        className="text-muted hover:text-ink min-h-11 rounded-lg px-3 text-[13px] font-medium"
      >
        Export backup
      </button>
      <ConfirmButton
        label="Import backup"
        armedLabel="Replace everything with a file?"
        onConfirm={() => picker.current?.click()}
      />
      <ConfirmButton
        label="Restore previous log"
        armedLabel="Swap back to the log before the last import?"
        onConfirm={() => {
          void restore()
        }}
      />
      <input
        ref={picker}
        type="file"
        accept="application/json,.json"
        aria-label="Backup file"
        hidden
        onChange={(e) => {
          void upload(e.target.files?.[0])
          e.target.value = ''
        }}
      />
      {message && (
        <p
          role={message.ok ? 'status' : 'alert'}
          className={`basis-full px-3 text-[13px] ${message.ok ? 'text-muted' : 'text-danger'}`}
        >
          {message.text}
        </p>
      )}
    </div>
  )
}
