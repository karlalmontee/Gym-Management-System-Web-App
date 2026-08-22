import { useState, useEffect } from 'react'
import { Eye, EyeOff, ArrowLeft, Users } from 'lucide-react'
import { motion } from 'framer-motion'
import { useNavigate } from 'react-router-dom'
import { useAuth } from '../context/AuthContext'
import { clearAuthData } from '../api/axios'
import authApi from '../api/authApi'
import ForgotPasswordModal from '../shared/components/ForgotPasswordModal'
import '../shared/components/ForgotPasswordModal.css'
import LegalModal from '../shared/components/LegalModal'
import '../shared/components/LegalModal.css'
import './Login.css'

function SuperAdminLogin({ onLogin }) {
  const navigate = useNavigate()
  const { login, logout } = useAuth()
  const [activeMemberCount, setActiveMemberCount] = useState(null)

  useEffect(() => {
    const wasDark = document.body.classList.contains('dark-mode')
    document.body.classList.remove('dark-mode')
    return () => { if (wasDark) document.body.classList.add('dark-mode') }
  }, [])

  useEffect(() => {
    const fetchCount = async () => {
      try {
        const res = await authApi.getActiveMemberCount()
        if (res.success) setActiveMemberCount(res.data?.count ?? null)
      } catch { /* ignore */ }
    }
    fetchCount()
  }, [])

  const [email, setEmail] = useState(() => localStorage.getItem('gymflow_remember_email_superadmin') || '')
  const [password, setPassword] = useState('')
  const [showPassword, setShowPassword] = useState(false)
  const [rememberMe, setRememberMe] = useState(() => {
    return localStorage.getItem('gymflow_remember_role') === 'superadmin'
  })
  const [error, setError] = useState('')
  const [loading, setLoading] = useState(false)
  const [showForgotPassword, setShowForgotPassword] = useState(false)
  const [legalModal, setLegalModal] = useState({ open: false, type: 'terms' })

  const handleSubmit = async (e) => {
    e.preventDefault()
    if (!email || !password) return
    setError('')
    setLoading(true)
    
    // Clear any existing session data silently (without triggering logout redirect)
    clearAuthData()
    
    try {
      const result = await login(email, password)
      if (result.success) {
        if (result.role !== 'superadmin') {
          setError('Access denied. This portal is for super admins only.')
          await logout()
          return
        }
        if (rememberMe) {
          localStorage.setItem('gymflow_remember_role', 'superadmin')
          localStorage.setItem('gymflow_remember_email_superadmin', email)
        } else {
          localStorage.removeItem('gymflow_remember_role')
          localStorage.removeItem('gymflow_remember_email_superadmin')
        }
        onLogin()
      } else {
        setError(result.message || 'Invalid credentials.')
      }
    } catch (err) {
      if (!err.response) {
        setError('Unable to connect to the server. Please check your connection and try again.')
      } else {
        setError(err.response?.data?.message || 'Login failed. Please try again.')
      }
    } finally {
      setLoading(false)
    }
  }

  return (
    <motion.div 
      className="login-container"
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      transition={{ duration: 0.5 }}
    >
      <div className="login-left">
        <div className="login-left-content">
          <div className="login-logo">
            <img src="/Images/gymflowlogonew.svg" alt="GymFlow Logo" className="logo-icon" />
            <span className="logo-text">GymFlow</span>
          </div>
          <h1 className="login-tagline">Platform-Wide Control at Your Fingertips.</h1>
          <p className="login-description">
            Manage all companies, monitor revenue across the platform, and oversee every aspect of GymFlow operations.
          </p>
          <div className="login-active-members">
            <Users size={20} />
            <span>{activeMemberCount !== null ? `${activeMemberCount.toLocaleString()}+ active members` : 'Join our growing community'}</span>
          </div>
        </div>
      </div>
      <div className="login-right">
        <div className="login-form-container">
          <button className="login-back-btn" onClick={() => navigate('/')}>
            <ArrowLeft size={18} /> Back to Home
          </button>
          <h2 className="login-title">Super Admin Access</h2>
          <p className="login-subtitle">Enter your credentials to access the platform dashboard</p>
          
          <form onSubmit={handleSubmit} className="login-form">
            <div className="form-group">
              <label htmlFor="email">Email</label>
              <input
                type="email"
                id="email"
                placeholder="Enter your email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
              />
            </div>
            
            <div className="form-group">
              <label htmlFor="password">Password</label>
              <div className="password-input-wrapper">
                <input
                  type={showPassword ? 'text' : 'password'}
                  id="password"
                  placeholder="Enter your password"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                />
                <button
                  type="button"
                  className="password-toggle"
                  onClick={() => setShowPassword(!showPassword)}
                >
                  {showPassword ? <EyeOff size={20} /> : <Eye size={20} />}
                </button>
              </div>
            </div>
            
            <div className="form-options">
              <label className="remember-me">
                <input
                  type="checkbox"
                  checked={rememberMe}
                  onChange={(e) => setRememberMe(e.target.checked)}
                />
                <span className="checkmark"></span>
                Remember me
              </label>
              <a href="#" className="forgot-password" onClick={(e) => { e.preventDefault(); setShowForgotPassword(true) }}>Forgot password?</a>
            </div>
            
            {error && (
              <p style={{ color: '#dc2626', fontSize: '13px', marginBottom: '8px', textAlign: 'center' }}>{error}</p>
            )}
            <button type="submit" className="login-button" disabled={loading}>
              {loading ? 'Signing in...' : 'Sign in'}
            </button>
          </form>
          
          <p className="login-terms">
            By signing the account, you accept our <a href="#" onClick={(e) => { e.preventDefault(); setLegalModal({ open: true, type: 'terms' }) }}>Terms & Conditions</a> and <a href="#" onClick={(e) => { e.preventDefault(); setLegalModal({ open: true, type: 'privacy' }) }}>Privacy Policy</a>
          </p>
        </div>
      </div>
      <ForgotPasswordModal isOpen={showForgotPassword} onClose={() => setShowForgotPassword(false)} />
      <LegalModal isOpen={legalModal.open} type={legalModal.type} onClose={() => setLegalModal({ open: false, type: 'terms' })} />
    </motion.div>
  )
}

export default SuperAdminLogin
