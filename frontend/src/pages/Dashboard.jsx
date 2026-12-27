import MachineForm from '../components/MachineForm'
import { SlidersHorizontal, Gauge } from 'lucide-react'
import PredictionResult from '../components/PredictionResult'
import { useAnalysis } from '../hooks/useAnalysis'
import ShapChart from '../components/ShapChart'

function Dashboard() {
  const { result, busy, error, analyze, clear } = useAnalysis()
  return (
    <div className="space-y-8">

      {/* Dashboard Header */}

      <div>
        <h1 className="text-3xl font-bold tracking-tight">
          Machine Health Dashboard
        </h1>

        <p className="text-slate-400 mt-2">
          Analyze machine operating conditions and assess failure risk.
        </p>
      </div>

      {/* Dashboard Grid */}

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">

        {/* Machine Input Panel */}

        <div className="bg-[#0d1421] border border-slate-800 rounded-2xl p-6">

          <div className="flex items-center gap-3 mb-6">

            <div className="bg-cyan-500/10 p-2 rounded-lg">
              <SlidersHorizontal
                size={22}
                className="text-cyan-400"
              />
            </div>

            <h2 className="text-xl font-semibold">
              Machine Parameters
            </h2>

          </div>

          <MachineForm
            onAnalyze={analyze}
            onEdit={clear}
            busy={busy}
          />

        </div>

        {/* Prediction Result Panel */}

        <div className="bg-[#0d1421] border border-slate-800 rounded-2xl p-6">

          <div className="flex items-center gap-3 mb-6">

            <div className="bg-cyan-500/10 p-2 rounded-lg">
              <Gauge
                size={22}
                className="text-cyan-400"
              />
            </div>

            <h2 className="text-xl font-semibold">
              Failure Risk Assessment
            </h2>

          </div>

          <PredictionResult
            result={result}
            busy={busy}
            error={error}
          />

        </div>

      </div>

      {/* SHAP Explainability */}
      <ShapChart result={result} />

    </div>
  )
}

export default Dashboard