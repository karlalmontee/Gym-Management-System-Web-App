import { useState } from 'react'
import { X, ShieldAlert, Eye, EyeOff } from 'lucide-react'
import authApi from '../../api/authApi'

function AdminPasswordModal({ isOpen, onClose, onVerified, actionLabel = 'Continue' }) {
  const [password, setPassword] = useState('')
  const [showPassword, setShowPassword] = useState(false)
  const [error, setError] = useState('')
  const [loading, setLoading] = useState(false)

  const handleClose = () => {
    setPassword('')
    setError('')
    setLoading(false)
    onClose()
  }

  const handleSubmit = async (e) => {
    e.preventDefault()
    if (!password) { setError('Please enter the admin password.'); return }
    setError('')
    setLoading(true)
    try {
      const res = await authApi.verifyAdminPassword(password)
      if (res.success) {
        setPassword('')
        setError('')
        onVerified()
      } else {
        setError(res.message || 'Invalid admin password.')
      }
    } catch (err) {
      setError(err.response?.data?.message || 'Invalid admin password. Please try again.')
    } finally {
      setLoading(false)
    }
  }

  if (!isOpen) return null

  return (
    <div className="admin-pw-overlay" onClick={handleClose}>
      <div className="admin-pw-modal" onClick={(e) => e.stopPropagation()}>
        <button className="admin-pw-close" onClick={handleClose}><X size={20} /></button>
        <div className="admin-pw-icon"><ShieldAlert size={32} /></div>
        <h2>Admin Authorization Required</h2>
        <p className="admin-pw-desc">This action requires admin password verification for security purposes.</p>
        <form onSubmit={handleSubmit}>
          <div className="admin-pw-field">
            <label>Admin Password</label>
            <div className="admin-pw-input-wrap">
              <input
                type={showPassword ? 'text' : 'password'}
                placeholder="Enter admin password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                autoFocus
              />
              <button type="button" className="admin-pw-eye" onClick={() => setShowPassword(!showPassword)}>
                {showPassword ? <EyeOff size={18} /> : <Eye size={18} />}
              </button>
            </div>
          </div>
          {error && <p className="admin-pw-error">{error}</p>}
          <div className="admin-pw-actions">
            <button type="button" className="admin-pw-cancel" onClick={handleClose}>Cancel</button>
            <button type="submit" className="admin-pw-confirm" disabled={loading}>
              {loading ? 'Verifying...' : actionLabel}
            </button>
          </div>
        </form>
      </div>
    </div>
  )
}

export default AdminPasswordModal
