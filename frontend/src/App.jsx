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

      <main className="page-shell py-6 sm:py-8 2xl:py-10">

        {activePage === "Dashboard" && <Dashboard />}

        {activePage === "Model Analytics" && <ModelAnalytics />}

        {activePage === "Model Information" && <ModelInfo />}

      </main>

    </div>
  )
}

export default App
