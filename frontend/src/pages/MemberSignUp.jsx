import { useState, useEffect, useCallback } from 'react'
import { Eye, EyeOff, ChevronDown } from 'lucide-react'
import { motion } from 'framer-motion'
import { useNavigate } from 'react-router-dom'
import { useAuth } from '../context/AuthContext'
import { useFirebaseAuth } from '../hooks/useFirebaseAuth'
import authApi from '../api/authApi'
import { clearAuthData } from '../api/axios'
import PhoneInput, { validatePHPhone } from '../shared/components/PhoneInput'
import LegalModal from '../shared/components/LegalModal'
import '../shared/components/LegalModal.css'
import './SignUp.css'

function MemberSignUp({ onLogin }) {
  const navigate = useNavigate()
  const { register, socialLogin } = useAuth()
  const [firstName, setFirstName] = useState('')
  const [lastName, setLastName] = useState('')
  const [email, setEmail] = useState('')
  const [phone, setPhone] = useState('')
  const [password, setPassword] = useState('')
  const [confirmPassword, setConfirmPassword] = useState('')
  const [branchId, setBranchId] = useState('')
  const [branches, setBranches] = useState([])
  const [showPassword, setShowPassword] = useState(false)
  const [showConfirmPassword, setShowConfirmPassword] = useState(false)
  const [rememberMe, setRememberMe] = useState(true)
  const [error, setError] = useState('')
  const [phoneError, setPhoneError] = useState('')
  const [loading, setLoading] = useState(false)
  const [socialLoading, setSocialLoading] = useState(false)
  const [successMessage, setSuccessMessage] = useState('')
  const [legalModal, setLegalModal] = useState({ open: false, type: 'terms' })

  const handleSocialSuccess = useCallback(async (idToken, provider) => {
    setError('')
    setSocialLoading(true)
    clearAuthData()
    try {
      const result = await socialLogin(idToken, provider, branchId || null, 'register')
      if (result.success) {
        if (result.role !== 'member') {
          setError('Access denied. This portal is for members only.')
          clearAuthData()
          return
        }
        if (onLogin) onLogin()
        navigate('/member/dashboard')
      } else {
        setError(result.message || 'Sign-up failed.')
      }
    } catch (err) {
      setError('Sign-up failed. Please try again.')
    } finally {
      setSocialLoading(false)
    }
  }, [socialLogin, branchId, navigate, onLogin])

  const handleSocialError = useCallback((msg) => {
    setError(msg)
  }, [])

  const { signInWithGoogle } = useFirebaseAuth(handleSocialSuccess, handleSocialError)

  useEffect(() => {
    const fetchBranches = async () => {
      try {
        const res = await authApi.getBranches()
        if (res.success) setBranches(res.data || [])
      } catch { /* branches will remain empty */ }
    }
    fetchBranches()
  }, [])

  const handleSubmit = async (e) => {
    e.preventDefault()
    setError('')
    setPhoneError('')
    if (!firstName || !lastName || !email || !password || !confirmPassword) {
      setError('All fields are required.')
      return
    }
    if (password !== confirmPassword) {
      setError('Passwords do not match.')
      return
    }
    if (password.length < 8) {
      setError('Password must be at least 8 characters.')
      return
    }
    // Validate phone if provided
    if (phone) {
      const phoneValidation = validatePHPhone(phone)
      if (!phoneValidation.valid) {
        setPhoneError(phoneValidation.error)
        return
      }
    }
    setLoading(true)
    try {
      const name = `${firstName} ${lastName}`
      const result = await register(name, email, password, password, branchId || null, phone || null)
      if (result.success) {
        // Clear auth data so user must login with credentials
        clearAuthData()
        setSuccessMessage('Successfully registered! Redirecting to login...')
        setTimeout(() => {
          navigate('/member/login')
        }, 2000)
      } else {
        const fieldErrors = result.errors ? Object.values(result.errors).flat().join(' ') : ''
        setError(fieldErrors || result.message || 'Registration failed.')
      }
    } catch (err) {
      setError('Registration failed. Please try again.')
    } finally {
      setLoading(false)
    }
  }

  return (
    <motion.div
      className="signup-container"
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      transition={{ duration: 0.5 }}
    >
      <div className="signup-left signup-left--member">
        <div className="signup-left-content">
          <div className="signup-logo">
            <img src="/Images/gymflowlogonew.svg" alt="GymFlow Logo" className="logo-icon" />
            <span className="logo-text">GymFlow</span>
          </div>
          <h1 className="signup-tagline">Elevate Your Gym's Peak Performance.</h1>
          <p className="signup-description">
            Streamline your gym operations with powerful management tools built for modern fitness business.
          </p>
          <p className="signup-footer-note">Join 10,000+ active members today.</p>
        </div>
      </div>

      <div className="signup-right">
        <div className="signup-form-container">
          <h2 className="signup-title">Create your account</h2>
          <p className="signup-subtitle">Join GymFlow and manage your fitness experience.</p>

          <form onSubmit={handleSubmit} className="signup-form">
            <div className="form-row">
              <div className="form-group">
                <label htmlFor="firstName">First Name</label>
                <input
                  type="text"
                  id="firstName"
                  placeholder="Emma"
                  value={firstName}
                  onChange={(e) => setFirstName(e.target.value)}
                />
              </div>
              <div className="form-group">
                <label htmlFor="lastName">Last Name</label>
                <input
                  type="text"
                  id="lastName"
                  placeholder="Williams"
                  value={lastName}
                  onChange={(e) => setLastName(e.target.value)}
                />
              </div>
            </div>

            <div className="form-group">
              <label htmlFor="email">Email</label>
              <input
                type="email"
                id="email"
                placeholder="emma.williams@email.com"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
              />
            </div>

            <div className="form-group">
              <label htmlFor="phone">Phone Number</label>
              <PhoneInput
                id="phone"
                value={phone}
                onChange={(val) => { setPhone(val); setPhoneError('') }}
                error={phoneError}
              />
            </div>

            <div className="form-group">
              <label htmlFor="branch">Branch</label>
              <select
                id="branch"
                value={branchId}
                onChange={(e) => setBranchId(e.target.value)}
                className="signup-select"
              >
                <option value="">Select a branch</option>
                {branches.map((b) => (
                  <option key={b.id} value={b.id}>{b.name}{b.location ? ` — ${b.location}` : ''}</option>
                ))}
              </select>
            </div>

            <div className="form-group">
              <label htmlFor="password">Password</label>
              <div className="password-input-wrapper">
                <input
                  type={showPassword ? 'text' : 'password'}
                  id="password"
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
              {password && (() => {
                let strength = 0
                if (password.length >= 8) strength++
                if (/[A-Z]/.test(password)) strength++
                if (/[0-9]/.test(password)) strength++
                if (/[^A-Za-z0-9]/.test(password)) strength++
                const labels = ['Weak', 'Fair', 'Good', 'Strong']
                const colors = ['#dc2626', '#f59e0b', '#3b82f6', '#10b981']
                const level = Math.max(0, strength - 1)
                return (
                  <div style={{ marginTop: '8px' }}>
                    <div style={{ display: 'flex', gap: '4px', marginBottom: '4px' }}>
                      {[0, 1, 2, 3].map(i => (
                        <div key={i} style={{ flex: 1, height: '4px', borderRadius: '2px', background: i <= level ? colors[level] : '#e5e7eb' }} />
                      ))}
                    </div>
                    <span style={{ fontSize: '12px', color: colors[level], fontWeight: 500 }}>
                      {labels[level]} — {strength < 4 && 'Use 8+ chars, uppercase, number & symbol'}
                      {strength >= 4 && 'Great password!'}
                    </span>
                  </div>
                )
              })()}
            </div>

            <div className="form-group">
              <label htmlFor="confirmPassword">Confirm Password</label>
              <div className="password-input-wrapper">
                <input
                  type={showConfirmPassword ? 'text' : 'password'}
                  id="confirmPassword"
                  value={confirmPassword}
                  onChange={(e) => setConfirmPassword(e.target.value)}
                />
                <button
                  type="button"
                  className="password-toggle"
                  onClick={() => setShowConfirmPassword(!showConfirmPassword)}
                >
                  {showConfirmPassword ? <EyeOff size={20} /> : <Eye size={20} />}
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
            </div>

            {successMessage && <p style={{ color: '#10b981', fontSize: '14px', marginBottom: '8px', textAlign: 'center', fontWeight: 600 }}>{successMessage}</p>}
            {error && <p style={{ color: '#e53e3e', fontSize: '14px', marginBottom: '8px' }}>{error}</p>}

            <button type="submit" className="signup-button" disabled={loading}>
              {loading ? 'Creating account...' : 'Sign up'}
            </button>
          </form>

          <div className="signup-divider">
            <span>OR CONTINUE WITH</span>
          </div>

          <div className="social-buttons">
            <button type="button" className="social-button" onClick={() => {
              if (!branchId) {
                setError('Please select a branch before signing in with Google.')
                return
              }
              signInWithGoogle()
            }} disabled={socialLoading}>
              <svg viewBox="0 0 24 24" width="20" height="20">
                <path fill="#4285F4" d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z" />
                <path fill="#34A853" d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z" />
                <path fill="#FBBC05" d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.07H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.93l2.85-2.22.81-.62z" />
                <path fill="#EA4335" d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.07l3.66 2.84c.87-2.6 3.3-4.53 6.16-4.53z" />
              </svg>
              {socialLoading ? 'Signing in...' : 'Google'}
            </button>
          </div>

          <p className="signup-account-link">
            Already have an account?{' '}
            <span className="signup-link" onClick={() => navigate('/member/login')}>
              Sign in
            </span>
          </p>

          <p className="signup-terms">
            By signing the account, you accept our <a href="#" onClick={(e) => { e.preventDefault(); setLegalModal({ open: true, type: 'terms' }) }}>Terms & Conditions</a> and{' '}
            <a href="#" onClick={(e) => { e.preventDefault(); setLegalModal({ open: true, type: 'privacy' }) }}>Privacy Policy</a>
          </p>
        </div>
      </div>
      <LegalModal isOpen={legalModal.open} type={legalModal.type} onClose={() => setLegalModal({ open: false, type: 'terms' })} />
    </motion.div>
  )
}

export default MemberSignUp
