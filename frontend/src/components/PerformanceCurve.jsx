import { useState } from 'react'

const x = value => 58 + 490 * value
const y = value => 260 - 232 * value
const ticks = [0, 0.25, 0.5, 0.75, 1]
const percent = value => (value * 100).toFixed(2) + '%'

// ROC uses straight segments. The PR steps follow the average precision convention.
function trace(points, stepped) {
  return points.map(([a, b], i) => {
    if (!i) return `M ${x(a)} ${y(b)}`
    return stepped ? `H ${x(a)} V ${y(b)}` : `L ${x(a)} ${y(b)}`
  }).join(' ')
}

export default function PerformanceCurve({ report, selected }) {
  const [showPR, setShowPR] = useState(true)
  const points = showPR ? report.pr : report.roc
  const horizontal = showPR ? 'Recall' : 'False positive rate'
  const vertical = showPR ? 'Precision' : 'True positive rate'
  const a = showPR ? selected.recall : selected.fpr
  const b = showPR ? selected.precision : selected.recall
  const prevalence = report.failures / report.size

  return (
    <section className="grid gap-6 rounded-2xl border border-slate-800 bg-[#0d1421] p-5 sm:p-6 lg:grid-cols-[2fr_3fr] lg:items-center">
      <div>
        <h2 className="text-xl font-semibold">Ranking performance</h2>
        <div className="mt-5 inline-flex flex-wrap gap-1 rounded-xl border border-slate-700 bg-[#080d16] p-1" role="group" aria-label="Curve">
          {[true, false].map(pr => (
            <button key={String(pr)} type="button" aria-pressed={showPR === pr} onClick={() => setShowPR(pr)}
              className={`cursor-pointer rounded-lg px-3 py-2 text-sm font-medium focus-visible:outline-cyan-300 ${pr === showPR ? 'bg-cyan-400/10 text-cyan-300' : 'text-slate-400 hover:text-white'}`}>
              {pr ? 'Precision–recall' : 'ROC'}
            </button>
          ))}
        </div>
        <div className="mt-5 flex flex-wrap gap-8">
          <div><p className="text-sm text-slate-400">Average precision</p>
            <p className={`mt-1 text-2xl font-semibold tabular-nums ${showPR ? 'text-cyan-300' : 'text-white'}`}>{report.ap.toFixed(4)}</p></div>
          <div><p className="text-sm text-slate-400">ROC-AUC</p>
            <p className={`mt-1 text-2xl font-semibold tabular-nums ${showPR ? 'text-white' : 'text-cyan-300'}`}>{report.auc.toFixed(4)}</p></div>
        </div>
        <p className="mt-5 text-sm leading-relaxed text-slate-300">
          The white dot marks the selected threshold. Switching thresholds moves the dot while the model scores stay the same.
        </p>
        <p className="mt-3 text-xs leading-5 text-slate-400">
          {showPR ? `The dashed line marks the share of failures in the test set (${percent(prevalence)}).`
            : 'The dashed line shows the expected performance of a random ranking.'}
        </p>
      </div>

      <figure className="min-w-0">
        <svg className="w-full" viewBox="0 0 580 320" role="img" aria-label={`${vertical} versus ${horizontal}. Selected point at ${percent(a)}, ${percent(b)}.`}>
          {ticks.map(t => (
            <g key={t} fontSize="14" fill="#a5b4c8">
              <path d={`M ${x(t)} 28 V 260 M 58 ${y(t)} H 548`} stroke="#253246" fill="none" />
              <text textAnchor="middle" x={x(t)} y="282">{t * 100}%</text>
              <text textAnchor="end" x="48" y={y(t) + 5}>{t * 100}%</text>
            </g>
          ))}
          <g fill="#cbd5e1" fontSize="14" fontWeight="500">
            <text x="58" y="15">{vertical}</text>
            <text textAnchor="middle" x="303" y="310">{horizontal}</text>
          </g>
          <path d={showPR ? `M 58 ${y(prevalence)} H 548` : 'M 58 260 L 548 28'} stroke="#94a3b8" strokeDasharray="6 5" strokeWidth="1.5" fill="none" />
          <path d={trace(points, showPR)} stroke="#22d3ee" strokeWidth="2.5" strokeLinejoin="round" fill="none" />
          <circle cx={x(a)} cy={y(b)} r="11" fill="#22d3ee" opacity="0.2" />
          <circle cx={x(a)} cy={y(b)} r="5.5" fill="#fff" stroke="#0f172a" strokeWidth="2">
            <title>{horizontal} {percent(a)} · {vertical} {percent(b)}</title>
          </circle>
        </svg>
        <figcaption className="mt-2 flex flex-wrap justify-center gap-x-5 gap-y-1 text-sm tabular-nums text-slate-300">
          <span>{horizontal} {percent(a)}</span>
          <span>{vertical} {percent(b)}</span>
        </figcaption>
      </figure>
    </section>
  )
}
