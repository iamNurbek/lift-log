import type { ReactNode } from 'react'
import { useLog } from '../state/logContext'

export default function Header({ children }: { children?: ReactNode }) {
  const { status } = useLog()
  const failed = status === "Couldn't save" || status === 'Storage full'

  return (
    <header className="border-line bg-bg sticky top-[env(safe-area-inset-top)] z-10 border-b">
      <div className="mx-auto max-w-[560px] px-4 pt-3.5 pb-2.5">
        <div className="flex items-baseline justify-between gap-3">
          <h1 className="font-display text-[26px] font-bold tracking-[0.01em] uppercase">
            Lift Log
          </h1>
          <span
            role="status"
            className={`text-xs whitespace-nowrap ${failed ? 'text-warn' : 'text-muted'}`}
          >
            {status}
          </span>
        </div>
        {children}
      </div>
    </header>
  )
}
