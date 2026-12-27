import { useState } from 'react'
import { ChartBar } from 'lucide-react'

// Preserve the sign even for very small SHAP contributions.
function signed(value) {
  if (value === 0) return '0'
  const magnitude = Math.abs(value)
  const digits = magnitude < 0.0001 ? magnitude.toExponential(2) : magnitude.toFixed(4)
  return (value > 0 ? '+' : '−') + digits
}

function ContributionRow({ row, scale }) {
  const { feature, shap_value: value } = row
  const positive = value > 0
  const color = positive ? 'text-rose-400' : value < 0 ? 'text-emerald-400' : 'text-slate-400'
  const direction = positive ? 'Raises' : value < 0 ? 'Lowers' : 'No change to'

  // The left and right halves share a zero line. Only bar length uses magnitude.
  const width = 50 * Math.abs(value) / scale

  return (
    <li className="grid grid-cols-[1fr_auto] items-center gap-x-4 gap-y-1.5 rounded-lg px-2 py-2 text-sm hover:bg-slate-800/50 md:grid-cols-[12rem_1fr_6.5rem] md:py-2.5">
      <span className="font-medium text-slate-200">{feature}</span>
      <div aria-hidden="true" className="relative col-span-2 row-start-2 h-5 md:col-span-1 md:col-start-2 md:row-start-1">
        <span className="absolute inset-x-0 top-1/2 h-px bg-slate-700/60" />
        <span className="absolute inset-y-0 left-1/2 w-px bg-slate-500" />
        {value !== 0 && (
          <span
            className={`absolute inset-y-1 ${positive
              ? 'left-1/2 rounded-r bg-rose-400'
              : 'right-1/2 rounded-l bg-emerald-400'}`}
            style={{ width: `${width}%` }}
          />
        )}
      </div>
      <span className={`col-start-2 row-start-1 text-right font-mono text-sm tabular-nums md:col-start-3 ${color}`}>
        <span className="sr-only">{direction} the model score. SHAP value </span>
        {signed(value)}
      </span>
    </li>
  )
}

export default function ShapChart({ result }) {
  const [showAll, setShowAll] = useState(false)

  // The existing dashboard hook resets result when the inputs change.
  if (!result) return null

  const rows = result.feature_contributions
  const valid = result.is_consistent === true && Array.isArray(rows) && rows.length > 0 &&
    rows.every(row => typeof row?.feature === 'string' && Number.isFinite(row.shap_value))

  if (!valid) {
    return <p role="alert" className="text-amber-300">A verified feature explanation is unavailable for this prediction.</p>
  }

  // Sort a copy so other dashboard components can safely reuse the response.
  const ranked = [...rows].sort((a, b) => Math.abs(b.shap_value) - Math.abs(a.shap_value))
  const visible = showAll ? ranked : ranked.slice(0, 5)
  const scale = Math.abs(ranked[0].shap_value) || 1
  const total = rows.reduce((sum, row) => sum + row.shap_value, 0)
  const hasScores = [result.base_value, result.raw_score, result.model_probability].every(Number.isFinite)

  return (
    <section aria-label="Prediction explainability" className="rounded-2xl border border-slate-800 bg-[#0d1421] p-4 sm:p-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div className="flex items-center gap-3">
          <span className="rounded-lg bg-cyan-500/10 p-2 text-cyan-400">
            <ChartBar size={22} aria-hidden="true" />
          </span>
          <h2 className="text-lg font-semibold text-white sm:text-xl">Prediction Explainability</h2>
        </div>

        {rows.length > 5 && (
          <div role="group" aria-label="Number of features" className="flex rounded-lg border border-slate-700 bg-[#080d16] p-1">
            {[false, true].map(all => (
              <button key={String(all)} type="button" aria-pressed={showAll === all}
                onClick={() => setShowAll(all)}
                className={`cursor-pointer rounded-md px-3 py-1.5 text-sm font-medium focus-visible:outline-2 focus-visible:outline-cyan-300 ${showAll === all
                  ? 'bg-cyan-400/10 text-cyan-300'
                  : 'text-slate-400 hover:text-white'}`}>
                {all ? `All ${rows.length}` : 'Top 5'}
              </button>
            ))}
          </div>
        )}
      </div>

      <div className="mt-4 flex flex-wrap items-center justify-between gap-3 text-sm text-slate-400">
        <p>SHAP contributions for this reading, ranked by absolute size.</p>
        <div className="flex flex-wrap gap-x-5 gap-y-1 text-xs font-medium">
          <span className="text-emerald-400">← Lowers the score</span>
          <span className="text-rose-400">Raises the score →</span>
        </div>
      </div>

      <div className="mt-5 border-y border-slate-800 py-3">
        <div aria-hidden="true" className="mb-1 hidden grid-cols-[12rem_1fr_6.5rem] gap-x-4 px-2 font-mono text-xs text-slate-400 md:grid">
          <span>Feature</span>
          <span className="flex justify-between">
            <span>{signed(-scale)}</span><span>0</span><span>{signed(scale)}</span>
          </span>
          <span className="text-right">Log-odds</span>
        </div>
        <ol aria-label="Feature contributions in log-odds">
          {visible.map(row => <ContributionRow key={row.feature} row={row} scale={scale} />)}
        </ol>
      </div>

      <p className="mt-4 text-xs leading-5 text-slate-400">
        Each bar shows a change in log-odds. The scale adjusts to the largest contribution for this reading.
      </p>

      {hasScores && (
        <details className="mt-3 text-sm">
          <summary className="cursor-pointer font-medium text-cyan-300 focus-visible:outline-cyan-400">
            How the model reached {(100 * result.model_probability).toFixed(2)}%
          </summary>
          <dl className="mt-3 grid grid-cols-2 gap-4 rounded-xl bg-[#080d16] p-4 sm:grid-cols-4">
            {[
              ['Baseline', result.base_value.toFixed(4)],
              [`Sum of all ${rows.length} contributions`, signed(total)],
              ['Raw score', result.raw_score.toFixed(4)],
              ['Failure probability', (100 * result.model_probability).toFixed(2) + '%'],
            ].map(([label, value]) => (
              <div key={label}>
                <dt className="text-xs text-slate-400">{label}</dt>
                <dd className="mt-1 font-mono text-base text-slate-100">{value}</dd>
              </div>
            ))}
          </dl>
          <p className="mt-3 leading-6 text-slate-400">
            Add all {rows.length} contributions to the baseline to get the raw score.
            The sigmoid function converts that score to a probability.
            These values explain the model’s decision and do not establish the physical cause of a failure.
          </p>
        </details>
      )}
    </section>
  )
}
