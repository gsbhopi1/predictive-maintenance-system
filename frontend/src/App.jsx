import { useState } from 'react'
import Navbar from './components/Navbar'
import Dashboard from './pages/Dashboard'
import ModelAnalytics from './pages/ModelAnalytics'
import ModelInfo from './pages/ModelInfo'

function App() {

  const [activePage, setActivePage] = useState("Dashboard")

  return (
    <div className="min-h-screen bg-[#080d16] text-white">

      <Navbar
        activePage={activePage}
        setActivePage={setActivePage}
      />

      <main className="max-w-7xl mx-auto px-6 py-8">

        {activePage === "Dashboard" && <Dashboard />}

        {activePage === "Model Analytics" && <ModelAnalytics />}

        {activePage === "Model Information" && <ModelInfo />}

      </main>

    </div>
  )
}

export default App