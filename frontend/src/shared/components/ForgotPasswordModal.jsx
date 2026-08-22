import { useState } from 'react'
import { X, Mail, KeyRound, CheckCircle, Eye, EyeOff } from 'lucide-react'
import authApi from '../../api/authApi'

function ForgotPasswordModal({ isOpen, onClose }) {
  const [step, setStep] = useState(1) // 1=email, 2=code, 3=new password, 4=success
  const [email, setEmail] = useState('')
  const [code, setCode] = useState('')
  const [password, setPassword] = useState('')
  const [confirmPassword, setConfirmPassword] = useState('')
  const [showPassword, setShowPassword] = useState(false)
  const [showConfirmPassword, setShowConfirmPassword] = useState(false)
  const [error, setError] = useState('')
  const [loading, setLoading] = useState(false)
  const [resetCode, setResetCode] = useState('')

  const handleClose = () => {
    setStep(1)
    setEmail('')
    setCode('')
    setPassword('')
    setConfirmPassword('')
    setError('')
    setLoading(false)
    setResetCode('')
    onClose()
  }

  const handleSendCode = async (e) => {
    e.preventDefault()
    if (!email) { setError('Please enter your email.'); return }
    setError('')
    setLoading(true)
    try {
      const res = await authApi.forgotPassword(email)
      if (res.success) {
        if (res.data?.reset_code) setResetCode(res.data.reset_code)
        setStep(2)
      } else {
        setError(res.message || 'Failed to send reset code.')
      }
    } catch (err) {
      setError(err.response?.data?.message || 'Failed to send reset code. Please try again.')
    } finally {
      setLoading(false)
    }
  }

  const handleVerifyCode = (e) => {
    e.preventDefault()
    if (!code || code.length !== 6) { setError('Please enter the 6-digit code.'); return }
    setError('')
    setStep(3)
  }

  const handleResetPassword = async (e) => {
    e.preventDefault()
    if (!password || !confirmPassword) { setError('Please fill in all fields.'); return }
    if (password.length < 8) { setError('Password must be at least 8 characters.'); return }
    if (password !== confirmPassword) { setError('Passwords do not match.'); return }
    setError('')
    setLoading(true)
    try {
      const res = await authApi.resetPassword(email, code, password, confirmPassword)
      if (res.success) {
        setStep(4)
      } else {
        setError(res.message || 'Failed to reset password.')
      }
    } catch (err) {
      setError(err.response?.data?.message || 'Failed to reset password. Please try again.')
    } finally {
      setLoading(false)
    }
  }

  if (!isOpen) return null

  return (
    <div className="forgot-pw-overlay" onClick={handleClose}>
      <div className="forgot-pw-modal" onClick={(e) => e.stopPropagation()}>
        <button className="forgot-pw-close" onClick={handleClose}><X size={20} /></button>

        {step === 1 && (
          <form onSubmit={handleSendCode}>
            <div className="forgot-pw-icon"><Mail size={32} /></div>
            <h2>Forgot Password?</h2>
            <p className="forgot-pw-desc">Enter your email address and we'll send you a reset code.</p>
            <div className="forgot-pw-field">
              <label>Email Address</label>
              <input type="email" placeholder="Enter your email" value={email} onChange={(e) => setEmail(e.target.value)} />
            </div>
            {error && <p className="forgot-pw-error">{error}</p>}
            <button type="submit" className="forgot-pw-btn" disabled={loading}>
              {loading ? 'Sending...' : 'Send Reset Code'}
            </button>
          </form>
        )}

        {step === 2 && (
          <form onSubmit={handleVerifyCode}>
            <div className="forgot-pw-icon"><KeyRound size={32} /></div>
            <h2>Enter Reset Code</h2>
            <p className="forgot-pw-desc">We've sent a 6-digit code to <strong>{email}</strong>.</p>
            {resetCode && (
              <div className="forgot-pw-code-display">
                <span>Your reset code: <strong>{resetCode}</strong></span>
              </div>
            )}
            <div className="forgot-pw-field">
              <label>Reset Code</label>
              <input type="text" placeholder="Enter 6-digit code" value={code} onChange={(e) => setCode(e.target.value.replace(/\D/g, '').slice(0, 6))} maxLength={6} />
            </div>
            {error && <p className="forgot-pw-error">{error}</p>}
            <button type="submit" className="forgot-pw-btn" disabled={loading}>Verify Code</button>
            <button type="button" className="forgot-pw-link" onClick={() => { setStep(1); setError('') }}>Back to email</button>
          </form>
        )}

        {step === 3 && (
          <form onSubmit={handleResetPassword}>
            <div className="forgot-pw-icon"><KeyRound size={32} /></div>
            <h2>Set New Password</h2>
            <p className="forgot-pw-desc">Choose a strong password for your account.</p>
            <div className="forgot-pw-field">
              <label>New Password</label>
              <div className="forgot-pw-input-wrap">
                <input type={showPassword ? 'text' : 'password'} placeholder="Min 8 characters" value={password} onChange={(e) => setPassword(e.target.value)} />
                <button type="button" className="forgot-pw-eye" onClick={() => setShowPassword(!showPassword)}>
                  {showPassword ? <EyeOff size={18} /> : <Eye size={18} />}
                </button>
              </div>
            </div>
            <div className="forgot-pw-field">
              <label>Confirm Password</label>
              <div className="forgot-pw-input-wrap">
                <input type={showConfirmPassword ? 'text' : 'password'} placeholder="Confirm password" value={confirmPassword} onChange={(e) => setConfirmPassword(e.target.value)} />
                <button type="button" className="forgot-pw-eye" onClick={() => setShowConfirmPassword(!showConfirmPassword)}>
                  {showConfirmPassword ? <EyeOff size={18} /> : <Eye size={18} />}
                </button>
              </div>
            </div>
            {error && <p className="forgot-pw-error">{error}</p>}
            <button type="submit" className="forgot-pw-btn" disabled={loading}>
              {loading ? 'Resetting...' : 'Reset Password'}
            </button>
          </form>
        )}

        {step === 4 && (
          <div>
            <div className="forgot-pw-icon success"><CheckCircle size={32} /></div>
            <h2>Password Reset Successful!</h2>
            <p className="forgot-pw-desc">Your password has been reset. You can now sign in with your new password.</p>
            <button className="forgot-pw-btn" onClick={handleClose}>Back to Login</button>
          </div>
        )}
      </div>
    </div>
  )
}

export default ForgotPasswordModal
