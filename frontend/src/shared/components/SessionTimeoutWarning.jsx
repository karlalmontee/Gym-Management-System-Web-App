import { useState, useEffect, useCallback, useRef } from 'react'
import { AlertTriangle } from 'lucide-react'
import { useAuth } from '../../context/AuthContext'

const IDLE_TIMEOUT = 15 * 60 * 1000 // 15 minutes
const WARNING_BEFORE = 2 * 60 * 1000 // Show warning 2 minutes before timeout

function SessionTimeoutWarning() {
  const { isAuthenticated, logout } = useAuth()
  const [showWarning, setShowWarning] = useState(false)
  const [countdown, setCountdown] = useState(120)
  const idleTimerRef = useRef(null)
  const warningTimerRef = useRef(null)
  const countdownRef = useRef(null)

  const resetTimers = useCallback(() => {
    if (!isAuthenticated) return

    // Clear existing timers
    if (idleTimerRef.current) clearTimeout(idleTimerRef.current)
    if (warningTimerRef.current) clearTimeout(warningTimerRef.current)
    if (countdownRef.current) clearInterval(countdownRef.current)

    setShowWarning(false)
    setCountdown(120)

    // Set warning timer (fires 2 min before timeout)
    warningTimerRef.current = setTimeout(() => {
      setShowWarning(true)
      setCountdown(120)
      countdownRef.current = setInterval(() => {
        setCountdown(prev => {
          if (prev <= 1) {
            clearInterval(countdownRef.current)
            return 0
          }
          return prev - 1
        })
      }, 1000)
    }, IDLE_TIMEOUT - WARNING_BEFORE)

    // Set logout timer
    idleTimerRef.current = setTimeout(() => {
      setShowWarning(false)
      logout()
    }, IDLE_TIMEOUT)
  }, [isAuthenticated, logout])

  const handleStayLoggedIn = () => {
    setShowWarning(false)
    resetTimers()
  }

  const handleLogoutNow = () => {
    setShowWarning(false)
    logout()
  }

  useEffect(() => {
    if (!isAuthenticated) {
      setShowWarning(false)
      return
    }

    const events = ['mousedown', 'mousemove', 'keydown', 'scroll', 'touchstart', 'click']
    const handleActivity = () => {
      if (!showWarning) {
        resetTimers()
      }
    }

    events.forEach(e => document.addEventListener(e, handleActivity))
    resetTimers()

    return () => {
      events.forEach(e => document.removeEventListener(e, handleActivity))
      if (idleTimerRef.current) clearTimeout(idleTimerRef.current)
      if (warningTimerRef.current) clearTimeout(warningTimerRef.current)
      if (countdownRef.current) clearInterval(countdownRef.current)
    }
  }, [isAuthenticated, resetTimers, showWarning])

  if (!showWarning) return null

  const minutes = Math.floor(countdown / 60)
  const seconds = countdown % 60

  return (
    <div className="session-timeout-overlay">
      <div className="session-timeout-modal">
        <div className="session-timeout-icon">
          <AlertTriangle size={32} />
        </div>
        <h2>Session Timeout Warning</h2>
        <p>Your session will expire due to inactivity in</p>
        <div className="session-timeout-countdown">
          {minutes}:{seconds.toString().padStart(2, '0')}
        </div>
        <p className="session-timeout-sub">Would you like to stay logged in?</p>
        <div className="session-timeout-actions">
          <button className="session-timeout-stay" onClick={handleStayLoggedIn}>
            Stay Logged In
          </button>
          <button className="session-timeout-logout" onClick={handleLogoutNow}>
            Log Out
          </button>
        </div>
      </div>
    </div>
  )
}

export default SessionTimeoutWarning
