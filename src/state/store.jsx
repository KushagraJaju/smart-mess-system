// ---------------------------------------------------------------
// Store: holds the whole app state with React's useReducer and
// saves it to localStorage, so the demo survives a page refresh.
// ---------------------------------------------------------------
import { createContext, useCallback, useContext, useEffect, useReducer, useState } from 'react'
import { reducer } from './reducer.js'
import { createInitialState, STATE_VERSION } from '../data/demoData.js'

const STORAGE_KEY = 'smart-mess-demo'
const StoreContext = createContext(null)

function loadState() {
  try {
    const saved = JSON.parse(localStorage.getItem(STORAGE_KEY))
    if (saved && saved.version === STATE_VERSION) return { ...saved, notice: null }
  } catch {
    // ignore broken saved data and start fresh
  }
  return createInitialState()
}

export function StoreProvider({ children }) {
  const [state, dispatch] = useReducer(reducer, undefined, loadState)
  const [autoSim, setAutoSim] = useState(false)

  // Persist every change.
  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(state))
    } catch {
      // storage full or blocked: the demo still works without saving
    }
  }, [state])

  // act('SCAN_ENTRY', { studentId, method }) – adds time + random numbers.
  const act = useCallback((type, payload = {}) => {
    dispatch({ type, ...payload, now: Date.now(), rnd: Array.from({ length: 24 }, () => Math.random()) })
  }, [])

  // Record occupancy every 15 s for the trend chart.
  useEffect(() => {
    const id = setInterval(() => act('SNAPSHOT'), 15000)
    return () => clearInterval(id)
  }, [act])

  // Auto-simulation: a random crowd movement every 3 s.
  useEffect(() => {
    if (!autoSim) return undefined
    const id = setInterval(() => act('SIM_TICK'), 3000)
    return () => clearInterval(id)
  }, [autoSim, act])

  return <StoreContext.Provider value={{ state, act, autoSim, setAutoSim }}>{children}</StoreContext.Provider>
}

export function useStore() {
  return useContext(StoreContext)
}

// Re-renders the component every `ms` milliseconds (for clocks and timers).
export function useNow(ms = 1000) {
  const [now, setNow] = useState(Date.now())
  useEffect(() => {
    const id = setInterval(() => setNow(Date.now()), ms)
    return () => clearInterval(id)
  }, [ms])
  return now
}
