import { useState } from 'react'
import { ChartBar, IndianRupee } from 'lucide-react'
import PerformanceCurve from '../components/PerformanceCurve'
import report from '../data/modelAnalytics.json'

const pct = value => (value * 100).toFixed(2) + '%'
const count = value => value.toLocaleString('en-IN')
const money = value => '₹' + count(value)
const panel = 'min-w-0 rounded-2xl border border-slate-800 bg-[#0d1421] p-5 sm:p-6'

function ConfusionMatrix({ selected }) {
  const { tn, fp, fn, tp } = selected
  return (
    <section className={panel}>
      <div className="flex items-center gap-3">
        <ChartBar className="text-cyan-400" size={21} aria-hidden="true" />
        <h2 className="text-xl font-semibold">Confusion matrix</h2>
      </div>
      <table className="mt-4 w-full table-fixed border-separate border-spacing-1 text-center sm:border-spacing-2">
        <caption className="sr-only">Rows give actual outcomes and columns give predicted outcomes.</caption>
        <thead className="text-xs text-slate-400 sm:text-sm">
          <tr>
            <th className="w-[26%] font-normal">Actual ↓</th>
            <th scope="col" className="pb-1 font-medium">No alert</th>
            <th scope="col" className="pb-1 font-medium">Alert</th>
          </tr>
        </thead>
        <tbody>
          {[
            ['Normal', tn, 'Correct normal', 'bg-emerald-400/10 text-emerald-300', fp, 'False alarm', 'bg-amber-400/10 text-amber-300'],
            ['Failure', fn, 'Missed failure', 'bg-rose-400/10 text-rose-300', tp, 'Detected failure', 'bg-cyan-400/10 text-cyan-300'],
          ].map(([actual, a, aLabel, aStyle, b, bLabel, bStyle]) => (
            <tr key={actual}>
              <th scope="row" className="text-left text-xs font-medium text-slate-300 sm:text-sm">{actual}</th>
              {[[a, aLabel, aStyle], [b, bLabel, bStyle]].map(([number, label, style]) => (
                <td key={label} className={`rounded-xl px-1 py-4 ${style}`}>
                  <strong className="block text-xl font-semibold tabular-nums sm:text-2xl">{count(number)}</strong>
                  <span className="text-xs">{label}</span>
                </td>
              ))}
            </tr>
          ))}
        </tbody>
      </table>
      <p className="mt-4 text-sm leading-6 text-slate-300">
        The model detected <strong className="text-white">{tp} of {tp + fn}</strong> failures and
        raised <strong className="text-white">{count(tp + fp)}</strong> alerts in total.
      </p>
    </section>
  )
}

function CostComparison({ mode }) {
  const base = report.default
  const optimized = report.optimized
  const difference = base.cost - optimized.cost
  const maxCost = Math.max(base.cost, optimized.cost, 1)
  return (
    <section className={panel}>
      <div className="flex items-center gap-3">
        <IndianRupee className="text-cyan-400" size={21} aria-hidden="true" />
        <h2 className="text-xl font-semibold">Simulated cost</h2>
      </div>
      <div className="mt-5 space-y-5">
        {['default', 'optimized'].map(key => {
          const row = report[key]
          const missed = row.fn * report.fnCost
          const falseAlarms = row.fp * report.fpCost
          return (
            <div key={key}>
              <div className="flex flex-wrap items-center justify-between gap-1 text-sm">
                <span className={mode === key ? 'font-semibold text-cyan-300' : 'text-slate-300'}>
                  {key === 'default' ? 'Default' : 'Optimized'} · {pct(row.threshold)}
                </span>
                <strong className="font-mono font-medium text-white">{money(row.cost)}</strong>
              </div>
              <div aria-hidden="true" className="mt-2 flex h-3 overflow-hidden rounded-full bg-slate-800">
                <div className="bg-rose-400" style={{ width: (100 * missed / maxCost) + '%' }} />
                <div className="bg-amber-400" style={{ width: (100 * falseAlarms / maxCost) + '%' }} />
              </div>
              <div className="mt-2 flex flex-wrap gap-x-4 gap-y-1 text-xs">
                <span className="text-rose-300">Missed failures {money(missed)}</span>
                <span className="text-amber-300">False alarms {money(falseAlarms)}</span>
              </div>
            </div>
          )
        })}
      </div>
      <div className="mt-5 border-t border-slate-800 pt-4">
        <p className="text-base font-semibold text-slate-100">
          {difference === 0 ? 'Both thresholds have the same simulated cost.' :
            `${money(Math.abs(difference))} ${difference > 0 ? 'lower' : 'higher'} at the optimized threshold`}
          {base.cost > 0 && difference !== 0 && <span className="ml-2 text-cyan-300">({pct(Math.abs(difference) / base.cost)})</span>}
        </p>
        <p className="mt-2 text-xs leading-5 text-slate-400">
          The simulation assumes {money(report.fnCost)} per missed failure and {money(report.fpCost)} per false alarm.
          These are illustrative costs for the test set.
        </p>
      </div>
    </section>
  )
}

export default function ModelAnalytics() {
  const [mode, setMode] = useState('optimized')
  const selected = report[mode]
  const stats = [
    ['Recall', selected.recall, 'Share of failures detected'],
    ['Precision', selected.precision, 'Share of alerts that were correct'],
    ['F1 score', selected.f1, 'Harmonic mean of precision and recall'],
    ['Accuracy', selected.accuracy, 'Share of all correct predictions'],
  ]

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-end justify-between gap-5">
        <div>
          <h1 className="text-3xl font-bold tracking-tight">Model Analytics</h1>
          <p className="mt-2 text-sm text-slate-400">Gradient Boosting · AI4I 2020 synthetic test set · {count(report.size)} readings · {count(report.failures)} failures</p>
        </div>
        <div role="group" aria-label="Compare alert thresholds" className="flex flex-wrap gap-1 rounded-xl border border-slate-700 bg-[#080d16] p-1">
          {['default', 'optimized'].map(key => (
            <button key={key} type="button" onClick={() => setMode(key)} aria-pressed={mode === key}
              className={`cursor-pointer rounded-lg px-3 py-2 text-sm font-medium focus-visible:outline-cyan-300 ${mode === key ? 'bg-cyan-400/10 text-cyan-300' : 'text-slate-400 hover:text-white'}`}>
              {key === 'default' ? 'Default' : 'Optimized'} · {pct(report[key].threshold)}
            </button>
          ))}
        </div>
      </div>

      <div aria-live="polite" aria-atomic="true" className="grid grid-cols-2 gap-3 sm:gap-4 xl:grid-cols-4">
        {stats.map(([label, metric, description]) => (
          <div key={label} className="min-w-0 rounded-2xl border border-slate-800 bg-[#0d1421] p-4 sm:p-5">
            <p className="text-sm font-medium text-slate-300">{label}</p>
            <p className="my-2 text-xl font-semibold tracking-tight text-white tabular-nums sm:text-3xl">{pct(metric)}</p>
            <p className="text-xs leading-5 text-slate-400">{description}</p>
          </div>
        ))}
      </div>
      <div className="grid gap-6 lg:grid-cols-2">
        <ConfusionMatrix selected={selected} />
        <CostComparison mode={mode} />
      </div>
      <PerformanceCurve report={report} selected={selected} />
      <p className="pb-3 text-xs leading-5 text-slate-400">
        Source · Notebook 09, held-out predictions. Changing this view compares saved decisions.
        The dashboard continues to use the threshold configured in FastAPI.
      </p>
    </div>
  )
}
