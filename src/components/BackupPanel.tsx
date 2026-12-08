import { useState } from 'react'
import { todayYmd } from '../domain/dates'
import { useLog } from '../state/logContext'

export default function BackupPanel() {
  const { exportAll } = useLog()
  const [error, setError] = useState<string | null>(null)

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
      URL.revokeObjectURL(url)
      setError(null)
    } catch (e) {
      setError(e instanceof Error ? e.message : "Couldn't export the log.")
    }
  }

  return (
    <div className="flex flex-col items-start gap-1">
      <button
        type="button"
        onClick={() => {
          void download()
        }}
        className="text-muted hover:text-ink min-h-11 rounded-lg text-[13px] font-medium"
      >
        Export backup
      </button>
      {error && (
        <p role="alert" className="text-danger text-[13px]">
          {error}
        </p>
      )}
    </div>
  )
}
