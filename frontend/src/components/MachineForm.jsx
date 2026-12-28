import { useState } from 'react'

// These are the two sets of readings we tested in Swagger.
const samples = {
  'Normal load': {
    product_type: 'M', air_temperature: 298.1, process_temperature: 308.6,
    rotational_speed: 1551, torque: 42.8, tool_wear: 20,
  },
  'High load': {
    product_type: 'L', air_temperature: 302.5, process_temperature: 310,
    rotational_speed: 1200, torque: 70, tool_wear: 240,
  },
}

const readings = [
  { name: 'air_temperature', label: 'Air temperature', unit: 'K', min: 290, max: 310 },
  { name: 'process_temperature', label: 'Process temperature', unit: 'K', min: 300, max: 320 },
  { name: 'rotational_speed', label: 'Rotational speed', unit: 'rpm', min: 1100, max: 2900, integer: true },
  { name: 'torque', label: 'Torque', unit: 'N·m', min: 3, max: 80 },
  { name: 'tool_wear', label: 'Tool wear', unit: 'min', min: 0, max: 260, integer: true },
]

const fieldStyle = 'mt-2 block w-full min-w-0 rounded-lg border border-slate-700 bg-[#080d16] h-12 px-3 text-base 2xl:h-13 2xl:px-4 font-medium text-slate-100 tabular-nums outline-none focus:border-cyan-400 focus:ring-2 focus:ring-cyan-400/20'

export default function MachineForm({ onAnalyze, onEdit, busy = false }) {
  const [values, setValues] = useState({ product_type: 'M' })
  const [error, setError] = useState('')

  function update(next) {
    setError('')
    setValues(next)
    onEdit?.() // Let the dashboard clear any result for the previous inputs.
  }

  function changeField(event) {
    const { name, value } = event.target
    update({ ...values, [name]: value })
  }

  function submit(event) {
    event.preventDefault()
    // Inputs stay editable as strings. Send the five readings as JSON numbers.
    const payload = { product_type: values.product_type }
    for (const { name, label, unit, min, max, integer } of readings) {
      const value = Number(values[name])
      let message = ''
      if (values[name] === '' || !Number.isFinite(value)) {
        message = 'Enter a number for ' + label.toLowerCase() + '.'
      } else if (value < min || value > max) {
        message = `${label} must be between ${min} and ${max} ${unit}.`
      } else if (integer && !Number.isInteger(value)) {
        message = label + ' must be a whole number.'
      }
      if (message) {
        setError(message)
        event.currentTarget.elements.namedItem(name).focus()
        return
      }
      payload[name] = value
    }
    if (payload.process_temperature <= payload.air_temperature) {
      setError('Process temperature must be above air temperature.')
      event.currentTarget.elements.namedItem('process_temperature').focus()
      return
    }
    onAnalyze(payload)
  }

  return (
    <form noValidate onSubmit={submit}>
      <fieldset disabled={busy} className="min-w-0 space-y-5 disabled:opacity-70 2xl:space-y-6">
        <legend className="sr-only">Machine operating conditions</legend>

        <div className="flex flex-wrap items-center gap-2">
          <span className="mr-1 hidden text-xs font-medium uppercase sm:inline tracking-wider text-slate-400">Samples</span>
          {Object.entries(samples).map(([label, sample]) => (
            <button key={label} type="button" onClick={() => update(sample)}
              className="cursor-pointer rounded-md border border-slate-700 px-2 py-2 text-sm sm:px-3 text-cyan-300 hover:border-cyan-500 hover:bg-cyan-400/10 focus-visible:outline-2 focus-visible:outline-cyan-300">
              {label}
            </button>
          ))}
          <button type="button" onClick={() => update({ product_type: 'M' })}
            className="ml-auto cursor-pointer py-2 text-sm text-slate-400 hover:text-white">
            Clear
          </button>
        </div>

        <div className="grid grid-cols-1 gap-x-4 gap-y-5 sm:grid-cols-2 2xl:gap-6">
          <label className="min-w-0 text-sm text-slate-300">
            Product type
            <select className={fieldStyle} name="product_type" value={values.product_type} onChange={changeField}>
              {['L', 'M', 'H'].map(type => <option key={type}>{type}</option>)}
            </select>
          </label>

          {readings.map(({ name, label, unit, min, max, integer }) => (
            <label key={name} className="min-w-0 text-sm text-slate-300">
              <span className="flex justify-between gap-1">
                {label}
                <span className="font-mono text-slate-400">{unit}</span>
              </span>
              <input
                className={fieldStyle}
                name={name}
                type="number"
                required
                min={min}
                max={max}
                step={integer ? 1 : 'any'}
                value={values[name] ?? ''}
                onChange={changeField}
              />
            </label>
          ))}
        </div>

        {error && <p role="alert" className="text-sm text-rose-300">{error}</p>}

        <button type="submit"
          className="w-full cursor-pointer rounded-lg bg-cyan-400 px-5 py-3 font-semibold text-slate-950 hover:bg-cyan-300 focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-cyan-300 disabled:cursor-wait">
          {busy ? 'Analyzing…' : 'Analyze machine'}
        </button>
      </fieldset>
    </form>
  )
}
