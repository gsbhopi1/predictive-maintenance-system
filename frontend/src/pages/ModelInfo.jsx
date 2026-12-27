import { useState } from 'react'
import { Activity, ChartBar, SlidersHorizontal } from 'lucide-react'
import report from '../data/modelAnalytics.json'

// These are saved examples from the evaluated pipeline. The dashboard handles live requests.
const examples = [
  {
    label: 'Threshold case', type: 'L', air: 302.5, process: 311.4,
    rpm: 1559, torque: 37.6, wear: 209, score: 0.04172048046882437,
    note: 'Test row 3858 had no recorded failure. An alert on this row counts as a false positive.',
  },
  {
    label: 'Normal load', type: 'M', air: 298.1, process: 308.6,
    rpm: 1551, torque: 42.8, wear: 20, score: 0.002957145391293242,
    note: 'This is the normal-load example from the dashboard. Tool wear had the largest downward contribution.',
  },
  {
    label: 'High load', type: 'L', air: 302.5, process: 310,
    rpm: 1200, torque: 70, wear: 240, score: 0.9921919483938235,
    note: 'This is the high-load example from the dashboard. Wear load had the largest upward contribution.',
  },
]

const card = 'min-w-0 rounded-2xl border border-slate-800 bg-[#0d1421] p-5 sm:p-6'
const caption = 'text-xs font-medium uppercase tracking-wider text-slate-400'
const percent = n => (100 * n).toFixed(2) + '%'
const count = n => n.toLocaleString('en-IN')
const rupees = n => '₹' + count(n)

function Decision({ name, threshold, score }) {
  // Compare unrounded values, using the same strict cutoff as /explain.
  const alert = score > threshold
  return (
    <div className="flex flex-wrap items-center justify-between gap-2 border-t border-slate-800 py-3">
      <span className="text-sm text-slate-300">{name} · {percent(threshold)}</span>
      <span className={`rounded-full border px-3 py-1 text-xs font-semibold ${alert
        ? 'border-rose-400/25 bg-rose-400/10 text-rose-300'
        : 'border-emerald-400/25 bg-emerald-400/10 text-emerald-300'}`}>
        {alert ? 'Inspection Recommended' : 'Normal'}
      </span>
    </div>
  )
}

function WorkedExample() {
  const [sample, setSample] = useState(examples[0])
  const { type, air, process, rpm, torque, wear, score } = sample
  const inputs = [
    ['Product type', type], ['Air temperature', air + ' K'],
    ['Process temperature', process + ' K'], ['Speed', count(rpm) + ' rpm'],
    ['Torque', torque + ' N·m'], ['Tool wear', wear + ' min'],
  ]
  const derived = [
    ['Temperature difference', 'Process − air', (process - air).toFixed(1) + ' K'],
    ['Mechanical power', 'Torque × rpm × 2π / 60', (torque * rpm * 2 * Math.PI / 60).toFixed(1) + ' W'],
    ['Wear load', 'Tool wear × torque', count(wear * torque) + ' min·N·m'],
  ]

  return (
    <section className={card} aria-label="Worked examples">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div className="flex items-center gap-3">
          <SlidersHorizontal size={21} className="text-cyan-400" aria-hidden="true" />
          <h2 className="text-xl font-semibold">From readings to an alert</h2>
        </div>
        <div role="group" aria-label="Saved example"
          className="flex flex-wrap gap-1 rounded-xl border border-slate-700 bg-[#080d16] p-1">
          {examples.map(item => (
            <button key={item.label} type="button" aria-pressed={sample === item}
              onClick={() => setSample(item)}
              className={`cursor-pointer rounded-lg px-3 py-2 text-sm font-medium focus-visible:outline-cyan-300 ${sample === item
                ? 'bg-cyan-400/10 text-cyan-300' : 'text-slate-400 hover:text-white'}`}>
              {item.label}
            </button>
          ))}
        </div>
      </div>

      <div className="mt-6 grid items-start gap-6 lg:grid-cols-[3fr_2fr] lg:gap-9">
        <div className="min-w-0">
          <h3 className={caption}>Six inputs</h3>
          <dl className="mt-3 grid grid-cols-2 gap-x-3 gap-y-4 sm:grid-cols-3">
            {inputs.map(([label, value]) => (
              <div key={label}>
                <dt className="text-sm text-slate-400">{label}</dt>
                <dd className="mt-1 font-mono text-sm font-medium text-slate-100">{value}</dd>
              </div>
            ))}
          </dl>
          <h3 className={`${caption} mt-6 border-t border-slate-800 pt-5`}>Three calculated features</h3>
          <dl className="mt-3 space-y-3">
            {derived.map(([name, formula, value]) => (
              <div key={name} className="flex flex-wrap items-center justify-between gap-x-3 gap-y-1">
                <dt>
                  <span className="text-sm font-medium text-slate-200">{name}</span>
                  <span className="mt-0.5 block text-xs text-slate-400">{formula}</span>
                </dt>
                <dd className="font-mono text-sm text-cyan-300">{value}</dd>
              </div>
            ))}
          </dl>
        </div>

        <div aria-live="polite" aria-atomic="true" className="rounded-xl border border-slate-800 bg-[#080d16] p-5">
          <p className={caption}>Saved failure probability</p>
          <p className="mb-5 mt-2 text-4xl font-semibold tabular-nums text-slate-50">{percent(score)}</p>
          <Decision name="Default" threshold={report.default.threshold} score={score} />
          <Decision name="Optimized" threshold={report.optimized.threshold} score={score} />
          <p className="mt-3 text-sm leading-6 text-slate-300">{sample.note}</p>
          <p className="mt-3 text-xs leading-5 text-slate-400">
            A score must exceed the threshold to trigger an alert. Both rules use the same saved score.
          </p>
        </div>
      </div>
    </section>
  )
}

function TrainingSummary() {
  return (
    <section className={card}>
      <div className="flex items-center gap-3">
        <Activity size={21} className="text-cyan-400" aria-hidden="true" />
        <h2 className="text-xl font-semibold">Training pipeline</h2>
      </div>
      <ol className="mt-5 space-y-5">
        {[
          ['Prepare the data', 'We removed record and product IDs. We excluded all five failure indicators because those columns reveal outcomes.'],
          ['Transform the inputs', 'The fitted pipeline standardizes the eight numeric features and expands product type into L, M and H indicators. The classifier receives 11 columns.'],
          ['Train and evaluate', `We used stratified five-fold cross-validation on 8,000 training readings. The final evaluation used ${count(report.size)} held-out readings with ${count(report.failures)} failures.`],
          ['Explain each prediction', 'Tree SHAP assigns each column a contribution in log-odds. Adding these to the baseline and applying the sigmoid function reconstructs the model probability.'],
        ].map(([title, description], i) => (
          <li key={title} className="flex items-start gap-3">
            <span aria-hidden="true" className="mt-0.5 font-mono text-sm text-cyan-400">0{i + 1}</span>
            <div>
              <h3 className="text-sm font-semibold">{title}</h3>
              <p className="mt-1 text-sm leading-6 text-slate-400">{description}</p>
            </div>
          </li>
        ))}
      </ol>
      <details className="mt-5 border-t border-slate-800 pt-4">
        <summary className="cursor-pointer text-sm font-medium text-cyan-300 focus-visible:outline-cyan-300">
          Gradient Boosting settings
        </summary>
        <dl className="mt-4 grid grid-cols-2 gap-3 text-sm">
          {[
            ['Boosting stages', 500], ['Learning rate', 0.01], ['Maximum depth', 3],
            ['Subsample', '90%'], ['Minimum samples per split', 2],
            ['Minimum samples per leaf', 4], ['Random seed', 42],
          ].map(([label, value]) => (
            <div key={label}>
              <dt className="text-slate-400">{label}</dt>
              <dd className="font-mono text-white">{value}</dd>
            </div>
          ))}
        </dl>
      </details>
    </section>
  )
}

function DecisionContext() {
  const { default: base, optimized, fnCost, fpCost } = report
  return (
    <section className={card}>
      <div className="flex items-center gap-3">
        <ChartBar size={21} className="text-cyan-400" aria-hidden="true" />
        <h2 className="text-xl font-semibold">Why {percent(optimized.threshold)}?</h2>
      </div>
      <p className="mt-5 text-sm leading-6 text-slate-300">
        We selected the threshold on out-of-fold training predictions to minimize simulated cost.
        Each missed failure cost {rupees(fnCost)} in the simulation, compared with {rupees(fpCost)} for a false alarm.
      </p>
      <div className="mt-5 grid grid-cols-2 gap-3">
        {[
          ['Failures detected', base.tp, optimized.tp, 'text-emerald-300'],
          ['False alarms', base.fp, optimized.fp, 'text-amber-300'],
        ].map(([label, before, after, style]) => (
          <div className="rounded-xl bg-[#080d16] p-3 sm:p-4" key={label}>
            <p className="text-xs text-slate-400">{label}</p>
            <p className="mt-1 text-xl font-semibold tabular-nums">
              {count(before)} <span className="text-slate-500">→</span> <span className={style}>{count(after)}</span>
            </p>
          </div>
        ))}
      </div>
      <p className="mt-2 text-xs text-slate-400">Test set · Default → optimized threshold</p>
      <h3 className="mt-5 border-t border-slate-800 pt-4 text-sm font-semibold">Limits of this model</h3>
      <ul className="mt-2 list-disc space-y-2 pl-4 text-sm leading-6 text-slate-400 marker:text-cyan-400">
        <li>The label describes a failure at the current reading. The model cannot estimate time until failure.</li>
        <li>SHAP explains how the model scored a reading. A technician would need separate evidence to diagnose the cause.</li>
        <li>The data are synthetic. Real equipment and site-specific costs require independent validation before operational use.</li>
      </ul>
    </section>
  )
}

export default function ModelInfo() {
  return (
    <div className="space-y-6">
      <header>
        <h1 className="text-3xl font-bold tracking-tight">Model Information</h1>
        <p className="mt-2 text-sm leading-6 text-slate-400">
          Gradient Boosting classifies current machine conditions using six operating inputs.
          Explore a saved example to see how the same score can lead to two different decisions.
        </p>
      </header>

      <WorkedExample />
      <div className="grid gap-6 lg:grid-cols-2">
        <TrainingSummary />
        <DecisionContext />
      </div>

      <footer className="flex flex-wrap gap-x-2 gap-y-1 border-t border-slate-800 py-4 text-xs leading-5 text-slate-400">
        <a href="https://doi.org/10.24432/C5HS5C" target="_blank" rel="noopener noreferrer"
          className="text-cyan-300 underline-offset-4 hover:underline">AI4I 2020 Predictive Maintenance Dataset</a>
        <span>· UCI Machine Learning Repository · 10,000 synthetic readings ·</span>
        <a href="https://creativecommons.org/licenses/by/4.0/" target="_blank" rel="noopener noreferrer"
          className="text-cyan-300 underline-offset-4 hover:underline">CC BY 4.0</a>
        <span>· Cleaned and augmented with three calculated features.</span>
      </footer>
    </div>
  )
}
