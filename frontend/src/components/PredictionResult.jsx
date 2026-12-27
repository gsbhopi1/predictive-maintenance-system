import { CircleCheck, TriangleAlert, LoaderCircle } from 'lucide-react'
import RiskGauge from './RiskGauge'

export default function PredictionResult({ result, busy, error }) {
  const alert = result?.prediction === 1
  const reason = result?.feature_contributions?.find(item => item.shap_value > 0)
  const statusStyle = alert
    ? 'border-rose-400/25 bg-rose-400/10 text-rose-300'
    : 'border-emerald-400/25 bg-emerald-400/10 text-emerald-300'

  return (
    <div aria-live="polite" aria-atomic="true"
      className="flex min-h-[330px] flex-col items-center justify-center gap-4 text-center">
      {error ? (
        <>
          <TriangleAlert className="text-amber-400" size={36} aria-hidden="true" />
          <p className="font-semibold text-amber-200">Analysis unavailable</p>
          <p className="max-w-xs text-sm text-slate-300">{error}</p>
        </>
      ) : busy ? (
        <p className="flex items-center gap-3 text-cyan-300">
          <LoaderCircle className="motion-safe:animate-spin" aria-hidden="true" />
          Analyzing readings…
        </p>
      ) : (
        <>
          <RiskGauge result={result} />
          {result ? (
            <>
              <div className={`flex items-center gap-2 rounded-full border px-4 py-1.5 text-sm font-semibold ${statusStyle}`}>
                {alert ? <TriangleAlert size={17} aria-hidden="true" /> : <CircleCheck size={17} aria-hidden="true" />}
                {result.status}
                <span className="sr-only">. Failure probability {(result.model_probability * 100).toFixed(2)} percent.</span>
              </div>
              <p className="text-sm text-slate-300">
                Alert threshold <strong className="font-mono text-white">{(result.threshold * 100).toFixed(2)}%</strong>
              </p>
              <p className="text-xs text-slate-400">The white mark shows the alert threshold.</p>
              {alert && reason && (
                <p className="text-sm text-slate-200"><strong>{reason.feature}</strong> raised the model’s score the most for this reading.</p>
              )}
              <div className="max-w-sm text-sm text-slate-200">
                <p className="font-semibold">Suggestions from preset rules</p>
                {result.actions?.map(action => <p key={action}>{action}</p>)}
              </div>
            </>
          ) : (
            <>
              <p className="font-medium text-slate-200">Awaiting analysis</p>
              <p className="max-w-sm text-sm text-slate-400">Enter readings or choose a sample, then select Analyze machine.</p>
            </>
          )}
        </>
      )}
    </div>
  )
}
