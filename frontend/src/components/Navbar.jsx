import { Activity } from 'lucide-react'

function Navbar({ activePage, setActivePage }) {

  const navItems = [
    "Dashboard",
    "Model Analytics",
    "Model Information"
  ]

  return (
    <header className="bg-[#0d1421] border-b border-slate-800">

      <div className="max-w-7xl mx-auto px-6 py-5 flex flex-wrap items-center justify-between gap-5">

        {/* Logo and Title */}
        <div className="flex items-center gap-3">

          <div className="bg-cyan-500/10 p-2 rounded-lg">
            <Activity className="text-cyan-400" size={26} />
          </div>

          <h1 className="text-xl font-bold tracking-tight">
            Predictive
            <span className="text-cyan-400"> Maintenance</span>
          </h1>

        </div>

        {/* Navigation Buttons */}
        <nav className="flex flex-wrap items-center gap-2">

          {navItems.map((item) => (

            <button
              key={item}
              onClick={() => setActivePage(item)}
              className={`px-4 py-2 rounded-lg text-sm font-medium cursor-pointer transition-colors ${
                activePage === item
                  ? "bg-cyan-500/10 text-cyan-400"
                  : "text-slate-400 hover:text-white"
              }`}
            >
              {item}
            </button>

          ))}

        </nav>

      </div>

    </header>
  )
}

export default Navbar