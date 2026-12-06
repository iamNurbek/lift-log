import { useState } from 'react'
import DayHeader from './components/DayHeader'
import Header from './components/Header'
import JumpToDate from './components/JumpToDate'
import SessionChips from './components/SessionChips'
import WeekStrip from './components/WeekStrip'
import { todayYmd } from './domain/dates'
import { LogProvider } from './state/LogProvider'

function App() {
  const [today] = useState(todayYmd)
  const [selected, setSelected] = useState(today)

  return (
    <LogProvider>
      <div className="mx-auto max-w-[560px] px-4">
        <Header>
          <WeekStrip selected={selected} today={today} onSelect={setSelected} />
          <JumpToDate selected={selected} onSelect={setSelected} />
        </Header>
        <main className="flex flex-col gap-3 py-4">
          <DayHeader date={selected} today={today} />
          <SessionChips key={selected} date={selected} />
        </main>
      </div>
    </LogProvider>
  )
}

export default App
