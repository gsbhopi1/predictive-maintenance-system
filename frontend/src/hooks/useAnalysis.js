import { useEffect, useRef, useState } from 'react'
import { analyzeMachine } from '../services/api'

const idle = { result: null, busy: false, error: '' }

export function useAnalysis() {
  const [state, setState] = useState(idle)
  const pending = useRef(null)

  // Stop the active request if the user leaves the dashboard.
  useEffect(() => () => pending.current?.abort(), [])

  function clear() {
    pending.current?.abort()
    pending.current = null
    setState(idle)
  }

  async function analyze(readings) {
    pending.current?.abort()
    const controller = new AbortController()
    pending.current = controller
    setState({ ...idle, busy: true })

    const timer = setTimeout(() => {
      if (pending.current !== controller) return
      controller.abort()
      pending.current = null
      setState({ ...idle, error: 'The API took longer than 20 seconds. Check FastAPI and retry.' })
    }, 20000)

    try {
      const result = await analyzeMachine(readings, controller.signal)
      if (pending.current === controller && !controller.signal.aborted) {
        setState({ ...idle, result })
      }
    } catch (error) {
      if (pending.current !== controller || controller.signal.aborted) return
      const message = error instanceof TypeError
        ? 'Cannot reach the API. Check that FastAPI is running and retry.'
        : error.message
      setState({ ...idle, error: message })
    } finally {
      clearTimeout(timer)
      if (pending.current === controller) pending.current = null
    }
  }

  return { ...state, analyze, clear }
}
