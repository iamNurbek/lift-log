import Header from './components/Header'
import { LogProvider } from './state/LogProvider'

function App() {
  return (
    <LogProvider>
      <div className="mx-auto max-w-[560px] px-4">
        <Header />
      </div>
    </LogProvider>
  )
}

export default App
