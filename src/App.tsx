import { useEffect, useState } from 'react'
import AddExercise from './components/AddExercise'
import BackupPanel from './components/BackupPanel'
import CardioPanel from './components/CardioPanel'
import DayHeader from './components/DayHeader'
import DaySummary from './components/DaySummary'
import Exercises from './components/Exercises'
import Header from './components/Header'
import JumpToDate from './components/JumpToDate'
import NotesPanel from './components/NotesPanel'
import SessionChips from './components/SessionChips'
import WeekStrip from './components/WeekStrip'
import { todayYmd } from './domain/dates'
import { LogProvider } from './state/LogProvider'

function App() {
  const [today, setToday] = useState(todayYmd)
  // Until the user picks a date, follow today, so the app opened overnight
  // moves to the new day.
  const [picked, setPicked] = useState<string | null>(null)
  const selected = picked ?? today

  useEffect(() => {
    const refresh = () => {
      setToday(todayYmd())
    }
    document.addEventListener('visibilitychange', refresh)
    window.addEventListener('focus', refresh)
    return () => {
      document.removeEventListener('visibilitychange', refresh)
      window.removeEventListener('focus', refresh)
    }
  }, [])

  return (
    <LogProvider>
      <Header>
        <WeekStrip selected={selected} today={today} onSelect={setPicked} />
        <JumpToDate selected={selected} onSelect={setPicked} />
      </Header>
      <div className="mx-auto max-w-[560px] px-4">
        <main className="flex flex-col gap-3 py-4">
          <DayHeader date={selected} today={today} />
          <SessionChips key={selected} date={selected} />
          <Exercises date={selected} />
          <AddExercise date={selected} />
          <CardioPanel date={selected} />
          <NotesPanel date={selected} />
          <DaySummary date={selected} />
          <BackupPanel />
        </main>
      </div>
    </LogProvider>
  )
}

export default App
