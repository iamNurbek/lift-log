import { useState } from 'react'
import Header from './components/Header'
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
        </Header>
      </div>
    </LogProvider>
  )
}

export default App
