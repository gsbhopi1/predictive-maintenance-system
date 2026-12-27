// Vite forwards /explain to FastAPI during local development.
export async function analyzeMachine(readings, signal) {
  const response = await fetch('/explain', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(readings),
    signal,
  })

  if (response.status === 422) {
    throw new Error('Check the product type and all five readings, then try again.')
  }
  if (!response.ok) {
    throw new Error(`Analysis failed (HTTP ${response.status}). Check the FastAPI terminal.`)
  }
  if (!response.headers.get('content-type')?.includes('application/json')) {
    throw new Error('Expected a JSON response. Check the /explain proxy in vite.config.js.')
  }

  const result = await response.json()
  const { model_probability: score, threshold, prediction, status } = result
  const validNumber = value => Number.isFinite(value) && value >= 0 && value <= 1

  if (!validNumber(score) || !validNumber(threshold) ||
      prediction !== Number(score > threshold) ||
      status !== (prediction === 1 ? 'Failure Alert' : 'Normal')) {
    throw new Error('The prediction and threshold do not agree. Check the /explain response.')
  }
  if (result.is_consistent !== true || !Array.isArray(result.feature_contributions)) {
    throw new Error('The API could not verify the explanation. Check the backend.')
  }

  // Preserve all fields so the SHAP chart can use the same response.
  return result
}
