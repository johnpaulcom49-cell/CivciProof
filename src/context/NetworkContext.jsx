import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
} from 'react'
import { fetchNetworkSnapshot } from '@/services/network'

const NetworkContext = createContext(null)

const initialState = {
  status: 'loading',
  snapshot: null,
  error: null,
  lastUpdated: null,
}

export function NetworkProvider({ children }) {
  const [state, setState] = useState(initialState)

  const refresh = useCallback(async ({ silent = false } = {}) => {
    if (!silent) {
      setState((current) => ({ ...current, status: 'loading', error: null }))
    }

    try {
      const snapshot = await fetchNetworkSnapshot()
      setState({
        status: 'ready',
        snapshot,
        error: null,
        lastUpdated: Date.now(),
      })
      return snapshot
    } catch (error) {
      setState((current) => ({
        ...current,
        status: current.snapshot ? 'ready' : 'error',
        error: error?.message || 'Unable to reach the QDay RPC endpoint.',
        lastUpdated: current.lastUpdated,
      }))
      return null
    }
  }, [])

  useEffect(() => {
    let active = true

    const load = async () => {
      if (!active) return
      await refresh()
    }

    load()
    const interval = window.setInterval(() => {
      if (document.visibilityState === 'visible') {
        refresh({ silent: true })
      }
    }, 30_000)

    return () => {
      active = false
      window.clearInterval(interval)
    }
  }, [refresh])

  const value = useMemo(
    () => ({
      ...state,
      refresh,
      isLive: state.status === 'ready' && Boolean(state.snapshot),
    }),
    [state, refresh],
  )

  return (
    <NetworkContext.Provider value={value}>{children}</NetworkContext.Provider>
  )
}

export function useNetwork() {
  const context = useContext(NetworkContext)
  if (!context) {
    throw new Error('useNetwork must be used within a NetworkProvider')
  }
  return context
}
