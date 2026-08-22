import { useState, useEffect } from 'react'
import { User, Shield, Bell, Edit2, X, Eye, EyeOff } from 'lucide-react'
import { motion } from 'framer-motion'
import { useAuth } from '../../context/AuthContext'
import './MemberSettings.css'

function MemberSettings() {
  const { user } = useAuth()

  const [firstName, setFirstName] = useState('')
  const [lastName, setLastName] = useState('')
  const [email, setEmail] = useState('')
  const [address, setAddress] = useState('')
  const [oldPassword, setOldPassword] = useState('')
  const [newPassword, setNewPassword] = useState('')
  const [showOldPassword, setShowOldPassword] = useState(false)
  const [showNewPassword, setShowNewPassword] = useState(false)
  const [twoFactorEnabled, setTwoFactorEnabled] = useState(true)
  const [membershipAlerts, setMembershipAlerts] = useState(true)
  const [statusUpdates, setStatusUpdates] = useState(true)
  const [trackValidity, setTrackValidity] = useState(true)

  useEffect(() => {
    if (user) {
      const parts = (user.name || '').split(' ')
      setFirstName(parts[0] || '')
      setLastName(parts.slice(1).join(' ') || '')
      setEmail(user.email || '')
      setAddress(user.address || '')
    }
  }, [user])

  const initials = `${(firstName || '?')[0]}${(lastName || '?')[0]}`.toUpperCase()

  return (
    <motion.div 
      className="member-settings"
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.4 }}
    >
      {/* Account Information Section */}
      <div className="ms-section">
        <div className="ms-section-header">
          <div className="ms-icon blue">
            <User size={20} />
          </div>
          <div className="ms-header-text">
            <h3>Account Information</h3>
            <p>View and update your personal details and account information.</p>
          </div>
        </div>

        <div className="ms-section-body">
          <div className="ms-profile-row">
            <div className="ms-avatar">
              <span>{initials}</span>
            </div>
            <div className="ms-profile-actions">
              <button className="ms-edit-image-btn">
                <Edit2 size={14} />
                Edit Image
              </button>
              <button className="ms-remove-image-btn">Remove Image</button>
            </div>
          </div>

          <div className="ms-form-grid three-col">
            <div className="ms-field">
              <label>First Name</label>
              <input 
                type="text" 
                value={firstName} 
                onChange={(e) => setFirstName(e.target.value)}
              />
            </div>
            <div className="ms-field">
              <label>Last Name</label>
              <input 
                type="text" 
                value={lastName} 
                onChange={(e) => setLastName(e.target.value)}
              />
            </div>
            <div className="ms-field">
              <label>Email Address</label>
              <div className="ms-email-wrapper">
                <input 
                  type="email" 
                  value={email} 
                  readOnly
                  className="ms-email-input"
                />
                <span className="ms-verified-tag">Verified</span>
              </div>
            </div>
          </div>

          <div className="ms-form-grid single-col">
            <div className="ms-field">
              <label>Complete Address</label>
              <input 
                type="text" 
                value={address} 
                onChange={(e) => setAddress(e.target.value)}
              />
            </div>
          </div>

          <div className="ms-form-actions">
            <button className="ms-save-btn">Save Changes</button>
          </div>
        </div>
      </div>

      {/* Security & Authentication Section */}
      <div className="ms-section">
        <div className="ms-section-header">
          <div className="ms-icon blue filled">
            <Shield size={20} />
          </div>
          <div className="ms-header-text">
            <h3>Security & Authentication</h3>
            <p>Manage account security, passwords, and authentication methods.</p>
          </div>
        </div>

        <div className="ms-section-body">
          <div className="ms-password-section">
            <h4>Update Password</h4>
            <div className="ms-form-grid two-col">
              <div className="ms-field">
                <div className="password-input-wrapper">
                  <input 
                    type={showOldPassword ? 'text' : 'password'} 
                    placeholder="Old Password"
                    value={oldPassword}
                    onChange={(e) => setOldPassword(e.target.value)}
                  />
                  <button type="button" className="password-toggle-btn" onClick={() => setShowOldPassword(!showOldPassword)}>
                    {showOldPassword ? <EyeOff size={18} /> : <Eye size={18} />}
                  </button>
                </div>
              </div>
              <div className="ms-field">
                <div className="password-input-wrapper">
                  <input 
                    type={showNewPassword ? 'text' : 'password'} 
                    placeholder="New Password"
                    value={newPassword}
                    onChange={(e) => setNewPassword(e.target.value)}
                  />
                  <button type="button" className="password-toggle-btn" onClick={() => setShowNewPassword(!showNewPassword)}>
                    {showNewPassword ? <EyeOff size={18} /> : <Eye size={18} />}
                  </button>
                </div>
              </div>
            </div>
            <div className="ms-form-actions">
              <button className="ms-save-btn">Change Password</button>
            </div>
          </div>

          <div className="ms-divider"></div>

          <div className="ms-toggle-row">
            <div className="ms-toggle-info">
              <h4>Two-Factor Authentication</h4>
              <p>Secure your account with an additional layer of security</p>
            </div>
            <label className="ms-toggle-switch">
              <input 
                type="checkbox" 
                checked={twoFactorEnabled}
                onChange={(e) => setTwoFactorEnabled(e.target.checked)}
              />
              <span className="ms-toggle-slider"></span>
            </label>
          </div>
        </div>
      </div>

      {/* Notification Preferences Section */}
      <div className="ms-section">
        <div className="ms-section-header">
          <div className="ms-icon red">
            <Bell size={20} />
          </div>
          <div className="ms-header-text">
            <h3>Notification Preferences</h3>
            <p>Configure alert settings.</p>
          </div>
        </div>

        <div className="ms-notification-list">
          <div className="ms-notification-item">
            <div className="ms-notification-info">
              <h4>Membership expiring alerts</h4>
              <p>Receive automated alerts when a member's plan is within its final 7 to 14 days.</p>
            </div>
            <label className="ms-toggle-switch">
              <input 
                type="checkbox" 
                checked={membershipAlerts}
                onChange={(e) => setMembershipAlerts(e.target.checked)}
              />
              <span className="ms-toggle-slider"></span>
            </label>
          </div>

          <div className="ms-notification-item">
            <div className="ms-notification-info">
              <h4>Membership Status Updates</h4>
              <p>Get notified about membership changes and updates</p>
            </div>
            <label className="ms-toggle-switch">
              <input 
                type="checkbox" 
                checked={statusUpdates}
                onChange={(e) => setStatusUpdates(e.target.checked)}
              />
              <span className="ms-toggle-slider"></span>
            </label>
          </div>

          <div className="ms-notification-item">
            <div className="ms-notification-info">
              <h4>Track Remaining Validity</h4>
              <p>Monitor your membership validity period</p>
            </div>
            <label className="ms-toggle-switch">
              <input 
                type="checkbox" 
                checked={trackValidity}
                onChange={(e) => setTrackValidity(e.target.checked)}
              />
              <span className="ms-toggle-slider"></span>
            </label>
          </div>
        </div>
      </div>
    </motion.div>
  )
}

export default MemberSettings
