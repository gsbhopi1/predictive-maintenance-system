// Vite forwards /explain to FastAPI during local development.
export async function analyzeMachine(readings, signal) {
  const response = await fetch('/explain', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(readings),
    signal,
  })

  if (response.status === 422) {
    throw new Error('Check the input ranges. Process temperature must be above air temperature.')
  }
  if (!response.ok) {
    throw new Error(`Analysis failed (HTTP ${response.status}). Please try again.`)
  }
  if (!response.headers.get('content-type')?.includes('application/json')) {
    throw new Error('The analysis service returned an unexpected response. Please try again.')
  }

  const result = await response.json()
  const { model_probability: score, threshold, prediction, status } = result
  const validNumber = value => Number.isFinite(value) && value >= 0 && value <= 1

  if (!validNumber(score) || !validNumber(threshold) ||
      prediction !== Number(score > threshold) ||
      status !== (prediction === 1 ? 'Inspection Recommended' : 'Normal')) {
    throw new Error('The prediction and threshold do not agree. Please retry the analysis.')
  }
  if (result.is_consistent !== true || !Array.isArray(result.feature_contributions)) {
    throw new Error('The analysis service could not verify the explanation.')
  }

  if (!Array.isArray(result.actions) || !result.actions.length ||
      !result.actions.every(action => typeof action === 'string' && action.trim())) {
    throw new Error('The analysis service returned incomplete suggestions.')
  }

  // Preserve all fields so the SHAP chart can use the same response.
  return result
}
