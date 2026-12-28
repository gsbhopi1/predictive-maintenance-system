import { Activity } from 'lucide-react'

function Navbar({ activePage, setActivePage }) {

  const navItems = [
    "Dashboard",
    "Model Analytics",
    "Model Information"
  ]

  return (
    <header className="bg-[#0d1421] border-b border-slate-800">

      <div className="page-shell flex flex-wrap items-center justify-between gap-4 py-4 sm:py-5">

        {/* Logo and Title */}
        <div className="flex items-center gap-3">

          <div className="bg-cyan-500/10 p-2 rounded-lg">
            <Activity className="text-cyan-400" size={26} />
          </div>

          <div className="text-xl font-bold tracking-tight">
            Predictive
            <span className="text-cyan-400"> Maintenance</span>
          </div>

        </div>

        {/* Navigation Buttons */}
        <nav aria-label="Main" className="grid w-full grid-cols-3 gap-1 sm:flex sm:w-auto sm:gap-2">

          {navItems.map((item) => (

            <button
              key={item}
              aria-current={activePage === item ? "page" : undefined}
              onClick={() => setActivePage(item)}
              className={`min-h-11 cursor-pointer rounded-lg px-1 py-2 text-xs font-medium transition-colors focus-visible:outline-cyan-400 sm:min-h-0 sm:px-4 sm:text-sm ${
                activePage === item
                  ? "bg-cyan-500/10 text-cyan-400"
                  : "text-slate-400"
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
