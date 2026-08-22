import { useState, useEffect, useRef, useCallback } from 'react'
import { useAuth } from '../context/AuthContext'

/**
 * Fetches live data from the API on every mount and whenever the logged-in user
 * or backend availability changes. Falls back to static default data ONLY when
 * the backend is unreachable (network error). Never persists stale data across
 * sessions or user switches.
 *
 * @param {Function} apiFn    - async function that returns the API response
 * @param {*} defaultData     - static fallback shown only when backend is offline
 */
export function useApiData(apiFn, defaultData) {
  const { user, token } = useAuth()
  const [data, setData] = useState(null)
  const [loading, setLoading] = useState(true)
  const [isLive, setIsLive] = useState(false)

  // Track the previous user/token so we can detect identity changes inside
  // a single effect, avoiding the race condition of two separate effects.
  const prevIdentityRef = useRef({ userId: user?.id, token })

  useEffect(() => {
    let cancelled = false
    const prevIdentity = prevIdentityRef.current
    const currentUserId = user?.id
    const identityChanged =
      prevIdentity.userId !== currentUserId || prevIdentity.token !== token
    prevIdentityRef.current = { userId: currentUserId, token }

    // Reset stale data immediately when user identity changes
    if (identityChanged) {
      setData(null)
      setIsLive(false)
    }

    // No token = not authenticated, show static defaults immediately
    if (!token) {
      setData(defaultData)
      setIsLive(false)
      setLoading(false)
      return
    }

    setLoading(true)

    const doFetch = async () => {
      try {
        const response = await apiFn()
        if (!cancelled) {
          if (response?.success) {
            setData(response.data)
            setIsLive(true)
          } else {
            // API responded but returned failure — show static fallback
            setData(defaultData)
            setIsLive(false)
          }
        }
      } catch (err) {
        if (!cancelled) {
          setData(defaultData)
          setIsLive(false)
        }
      } finally {
        if (!cancelled) setLoading(false)
      }
    }

    doFetch()
    return () => { cancelled = true }
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [user?.id, token])

  const refetch = useCallback(async () => {
    if (!token) return
    try {
      const response = await apiFn()
      if (response?.success) {
        setData(response.data)
        setIsLive(true)
      }
    } catch { /* silent */ }
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [token])

  // While loading: return null so consumers can show a skeleton instead of stale static data.
  // After load: return live data if available, otherwise static fallback (backend offline).
  return { data: loading ? null : (data ?? defaultData), loading, isLive, refetch }
}
