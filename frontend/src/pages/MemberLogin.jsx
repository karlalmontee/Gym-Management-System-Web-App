import { useState, useCallback, useEffect } from 'react'
import { Eye, EyeOff, ArrowLeft, Users, MapPin, ChevronDown } from 'lucide-react'
import { motion, AnimatePresence } from 'framer-motion'
import { useNavigate } from 'react-router-dom'
import { useAuth } from '../context/AuthContext'
import { clearAuthData, getAuthUser, setAuthData } from '../api/axios'
import authApi from '../api/authApi'
import { useFirebaseAuth } from '../hooks/useFirebaseAuth'
import ForgotPasswordModal from '../shared/components/ForgotPasswordModal'
import '../shared/components/ForgotPasswordModal.css'
import LegalModal from '../shared/components/LegalModal'
import '../shared/components/LegalModal.css'
import './Login.css'

function MemberLogin({ onLogin }) {
  const navigate = useNavigate()
  const { login, socialLogin, logout } = useAuth()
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

  const [email, setEmail] = useState(() => localStorage.getItem('gymflow_remember_email_member') || '')
  const [password, setPassword] = useState('')
  const [showPassword, setShowPassword] = useState(false)
  const [rememberMe, setRememberMe] = useState(() => {
    return localStorage.getItem('gymflow_remember_role') === 'member'
  })
  const [error, setError] = useState('')
  const [loading, setLoading] = useState(false)
  const [socialLoading, setSocialLoading] = useState(false)
  const [showForgotPassword, setShowForgotPassword] = useState(false)
  const [legalModal, setLegalModal] = useState({ open: false, type: 'terms' })

  // Branch selection modal state (for Google sign-in without branch)
  const [showBranchModal, setShowBranchModal] = useState(false)
  const [branches, setBranches] = useState([])
  const [selectedBranch, setSelectedBranch] = useState('')
  const [branchLoading, setBranchLoading] = useState(false)

  const finishLogin = useCallback(() => {
    if (onLogin) onLogin()
    navigate('/member/dashboard')
  }, [onLogin, navigate])

  const handleSocialSuccess = useCallback(async (idToken, provider) => {
    setError('')
    setSocialLoading(true)
    clearAuthData()
    try {
      const result = await socialLogin(idToken, provider, null, 'login')
      if (result.success) {
        if (result.role !== 'member') {
          setError('Access denied. This portal is for members only.')
          await logout()
          return
        }
        // Check if user has no branch — prompt them to select one
        const userData = getAuthUser() || {}
        if (!userData.branch_id) {
          // Fetch branches and show modal
          try {
            const branchRes = await authApi.getBranches()
            if (branchRes.success && branchRes.data?.length > 0) {
              setBranches(branchRes.data)
              setShowBranchModal(true)
              return // Don't navigate yet
            }
          } catch { /* if branches fail, just proceed */ }
        }
        finishLogin()
      } else {
        setError(result.message || 'Sign-in failed.')
      }
    } catch (err) {
      setError('Sign-in failed. Please try again.')
    } finally {
      setSocialLoading(false)
    }
  }, [socialLogin, logout, finishLogin])

  const handleBranchSelect = async () => {
    if (!selectedBranch) return
    setBranchLoading(true)
    try {
      const res = await authApi.updateProfile({ branch_id: selectedBranch })
      if (res.success) {
        // Update storage with new branch_id
        const userData = getAuthUser() || {}
        userData.branch_id = parseInt(selectedBranch)
        setAuthData(sessionStorage.getItem('auth_token') || localStorage.getItem('auth_token'), userData)
      }
    } catch { /* proceed anyway */ }
    setBranchLoading(false)
    setShowBranchModal(false)
    finishLogin()
  }

  const handleSocialError = useCallback((msg) => {
    setError(msg)
  }, [])

  const { signInWithGoogle } = useFirebaseAuth(handleSocialSuccess, handleSocialError)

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
        if (result.role !== 'member') {
          setError('Access denied. This portal is for members only.')
          await logout()
          return
        }
        if (rememberMe) {
          localStorage.setItem('gymflow_remember_role', 'member')
          localStorage.setItem('gymflow_remember_email_member', email)
        } else {
          localStorage.removeItem('gymflow_remember_role')
          localStorage.removeItem('gymflow_remember_email_member')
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
          <h1 className="login-tagline">Elevate Your Gym's Peak Performance.</h1>
          <p className="login-description">
            Streamline your gym operations with powerful management tools built for modern fitness business.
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
          <h2 className="login-title">Welcome back</h2>
          <p className="login-subtitle">Enter your credentials to access your account</p>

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

          <div className="login-divider">
            <span>OR CONTINUE WITH</span>
          </div>

          <div className="social-buttons">
            <button className="social-button" onClick={signInWithGoogle} disabled={socialLoading}>
              <svg viewBox="0 0 24 24" width="20" height="20">
                <path fill="#4285F4" d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z" />
                <path fill="#34A853" d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z" />
                <path fill="#FBBC05" d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.07H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.93l2.85-2.22.81-.62z" />
                <path fill="#EA4335" d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.07l3.66 2.84c.87-2.6 3.3-4.53 6.16-4.53z" />
              </svg>
              {socialLoading ? 'Signing in...' : 'Google'}
            </button>
          </div>

          <p className="login-register-link">
            Don't have an account?{' '}
            <span className="register-link" onClick={() => navigate('/member/register')}>
              Sign up
            </span>
          </p>

          <p className="login-terms">
            By signing the account, you accept our <a href="#" onClick={(e) => { e.preventDefault(); setLegalModal({ open: true, type: 'terms' }) }}>Terms & Conditions</a> and <a href="#" onClick={(e) => { e.preventDefault(); setLegalModal({ open: true, type: 'privacy' }) }}>Privacy Policy</a>
          </p>
        </div>
      </div>
      <ForgotPasswordModal isOpen={showForgotPassword} onClose={() => setShowForgotPassword(false)} />
      <LegalModal isOpen={legalModal.open} type={legalModal.type} onClose={() => setLegalModal({ open: false, type: 'terms' })} />

      {/* Branch Selection Modal — shown after Google sign-in when user has no branch */}
      <AnimatePresence>
        {showBranchModal && (
          <motion.div
            className="modal-overlay"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            style={{ position: 'fixed', inset: 0, background: 'rgba(0,0,0,0.6)', display: 'flex', alignItems: 'center', justifyContent: 'center', zIndex: 9999 }}
          >
            <motion.div
              initial={{ opacity: 0, scale: 0.9, y: 20 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.9, y: 20 }}
              style={{
                background: '#fff',
                borderRadius: '16px',
                padding: '32px',
                maxWidth: '420px',
                width: '90%',
                boxShadow: '0 20px 60px rgba(0,0,0,0.3)',
              }}
            >
              <div style={{ textAlign: 'center', marginBottom: '24px' }}>
                <div style={{ width: '56px', height: '56px', borderRadius: '50%', background: 'linear-gradient(135deg, #6366f1, #8b5cf6)', display: 'flex', alignItems: 'center', justifyContent: 'center', margin: '0 auto 16px' }}>
                  <MapPin size={28} color="#fff" />
                </div>
                <h2 style={{ fontSize: '20px', fontWeight: 700, color: '#1a1a2e', margin: 0 }}>Select Your Branch</h2>
                <p style={{ fontSize: '14px', color: '#64748b', marginTop: '8px' }}>
                  Please select your gym branch to complete setup
                </p>
              </div>

              <div style={{ position: 'relative', marginBottom: '24px' }}>
                <select
                  value={selectedBranch}
                  onChange={(e) => setSelectedBranch(e.target.value)}
                  style={{
                    width: '100%',
                    padding: '12px 40px 12px 16px',
                    borderRadius: '10px',
                    border: '2px solid #e2e8f0',
                    fontSize: '14px',
                    color: selectedBranch ? '#1a1a2e' : '#94a3b8',
                    appearance: 'none',
                    background: '#f8fafc',
                    cursor: 'pointer',
                    outline: 'none',
                    transition: 'border-color 0.2s',
                  }}
                  onFocus={(e) => e.target.style.borderColor = '#6366f1'}
                  onBlur={(e) => e.target.style.borderColor = '#e2e8f0'}
                >
                  <option value="">— Choose a branch —</option>
                  {branches.map(b => (
                    <option key={b.id} value={b.id}>{b.name}{b.location ? ` — ${b.location}` : ''}</option>
                  ))}
                </select>
                <ChevronDown size={18} style={{ position: 'absolute', right: '14px', top: '50%', transform: 'translateY(-50%)', color: '#94a3b8', pointerEvents: 'none' }} />
              </div>

              <div style={{ display: 'flex', gap: '12px' }}>
                <button
                  onClick={() => { setShowBranchModal(false); finishLogin() }}
                  style={{
                    flex: 1,
                    padding: '12px',
                    borderRadius: '10px',
                    border: '2px solid #e2e8f0',
                    background: '#fff',
                    color: '#64748b',
                    fontWeight: 600,
                    fontSize: '14px',
                    cursor: 'pointer',
                  }}
                >
                  Skip for now
                </button>
                <button
                  onClick={handleBranchSelect}
                  disabled={!selectedBranch || branchLoading}
                  style={{
                    flex: 1,
                    padding: '12px',
                    borderRadius: '10px',
                    border: 'none',
                    background: selectedBranch ? 'linear-gradient(135deg, #6366f1, #8b5cf6)' : '#e2e8f0',
                    color: selectedBranch ? '#fff' : '#94a3b8',
                    fontWeight: 600,
                    fontSize: '14px',
                    cursor: selectedBranch ? 'pointer' : 'not-allowed',
                    transition: 'all 0.2s',
                  }}
                >
                  {branchLoading ? 'Saving...' : 'Confirm'}
                </button>
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </motion.div>
  )
}

export default MemberLogin
