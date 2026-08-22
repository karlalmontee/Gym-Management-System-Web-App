import { useState, useEffect } from 'react'
import { User, Shield, Bell, Edit2, Lock } from 'lucide-react'
import { motion } from 'framer-motion'
import { useAuth } from '../../context/AuthContext'
import './StaffSettings.css'

function StaffSettings() {
  const { user } = useAuth()

  const [firstName, setFirstName] = useState('')
  const [lastName, setLastName] = useState('')
  const [email, setEmail] = useState('')
  const [phone, setPhone] = useState('')
  const [address, setAddress] = useState('')
  const [twoFactorEnabled, setTwoFactorEnabled] = useState(true)
  const [membershipAlerts, setMembershipAlerts] = useState(true)
  const [newMemberNotifs, setNewMemberNotifs] = useState(true)
  const [staffAttendance, setStaffAttendance] = useState(true)

  useEffect(() => {
    if (user) {
      const parts = (user.name || '').split(' ')
      setFirstName(parts[0] || '')
      setLastName(parts.slice(1).join(' ') || '')
      setEmail(user.email || '')
      setPhone(user.phone || '')
      setAddress(user.address || '')
    }
  }, [user])

  const initials = `${(firstName || '?')[0]}${(lastName || '?')[0]}`.toUpperCase()

  return (
    <motion.div 
      className="staff-settings-page"
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.4 }}
    >
      {/* Account Information */}
      <div className="ss-section">
        <div className="ss-section-header">
          <div className="ss-icon blue">
            <User size={20} />
          </div>
          <div className="ss-header-text">
            <h3>Account Information</h3>
            <p>View and update your personal details and account information.</p>
          </div>
        </div>

        <div className="ss-section-body">
          <div className="ss-profile-row">
            <div className="ss-avatar">
              <span>{initials}</span>
              <span className="ss-avatar-status"></span>
            </div>
            <div className="ss-profile-info">
              <h4>{firstName} {lastName}</h4>
              <span className="ss-profile-id">🏢 ID: #{user?.id || '-'}</span>
            </div>
            <div className="ss-profile-actions">
              <button className="ss-edit-image-btn">
                <Edit2 size={14} />
                Edit Image
              </button>
              <button className="ss-remove-image-btn">Remove Image</button>
            </div>
          </div>

          <div className="ss-form-grid four-col">
            <div className="ss-field">
              <label>First Name</label>
              <input 
                type="text" 
                value={firstName} 
                onChange={(e) => setFirstName(e.target.value)}
              />
            </div>
            <div className="ss-field">
              <label>Last Name</label>
              <input 
                type="text" 
                value={lastName} 
                onChange={(e) => setLastName(e.target.value)}
              />
            </div>
            <div className="ss-field">
              <label>Assigned Branch</label>
              <div className="ss-locked-field">
                <input type="text" value={user?.branch?.name || 'N/A'} readOnly disabled />
                <Lock size={14} className="ss-lock-icon" />
              </div>
            </div>
            <div className="ss-field">
              <label>Role</label>
              <div className="ss-locked-field">
                <input type="text" value={user?.role ? user.role.charAt(0).toUpperCase() + user.role.slice(1) : 'Staff'} readOnly disabled />
                <Lock size={14} className="ss-lock-icon" />
              </div>
            </div>
          </div>

          <div className="ss-form-grid three-col">
            <div className="ss-field">
              <label>Email Address</label>
              <div className="ss-verified-wrapper">
                <input type="email" value={email} readOnly />
                <span className="ss-verified-tag">Verified</span>
              </div>
            </div>
            <div className="ss-field">
              <label>Phone Number</label>
              <div className="ss-verified-wrapper">
                <input type="text" value={phone} readOnly />
                <span className="ss-verified-tag orange">Verified</span>
              </div>
            </div>
            <div className="ss-field">
              <label>Complete Address</label>
              <input 
                type="text" 
                value={address} 
                onChange={(e) => setAddress(e.target.value)}
              />
            </div>
          </div>

          <div className="ss-form-actions">
            <button className="ss-cancel-btn">Cancel</button>
            <button className="ss-save-btn">Save Details</button>
          </div>
        </div>
      </div>

      {/* Notification Preferences */}
      <div className="ss-section">
        <div className="ss-section-header">
          <div className="ss-icon purple">
            <Bell size={20} />
          </div>
          <div className="ss-header-text">
            <h3>Notification Preferences</h3>
            <p>Manage how and when you receive notifications.</p>
          </div>
        </div>

        <div className="ss-notification-list">
          <div className="ss-notification-item">
            <div className="ss-notification-info">
              <h4>Membership expiring alerts</h4>
              <p>Receive automated alerts when a member's plan is within its final 7 to 14 days.</p>
            </div>
            <label className="ss-toggle-switch">
              <input 
                type="checkbox" 
                checked={membershipAlerts}
                onChange={(e) => setMembershipAlerts(e.target.checked)}
              />
              <span className="ss-toggle-slider"></span>
            </label>
          </div>

          <div className="ss-notification-item">
            <div className="ss-notification-info">
              <h4>New member notifications</h4>
              <p>Get an instant notification every time a new member completes their registration or signs a digital contract.</p>
            </div>
            <label className="ss-toggle-switch">
              <input 
                type="checkbox" 
                checked={newMemberNotifs}
                onChange={(e) => setNewMemberNotifs(e.target.checked)}
              />
              <span className="ss-toggle-slider"></span>
            </label>
          </div>

          <div className="ss-notification-item">
            <div className="ss-notification-info">
              <h4>Staff attendance alerts</h4>
              <p>Get notified when trainers or floor staff clock in or out for their shifts.</p>
            </div>
            <label className="ss-toggle-switch">
              <input 
                type="checkbox" 
                checked={staffAttendance}
                onChange={(e) => setStaffAttendance(e.target.checked)}
              />
              <span className="ss-toggle-slider"></span>
            </label>
          </div>
        </div>
      </div>

      {/* Security Settings */}
      <div className="ss-section">
        <div className="ss-section-header">
          <div className="ss-icon blue filled">
            <Shield size={20} />
          </div>
          <div className="ss-header-text">
            <h3>Security Settings</h3>
            <p>Configure authentication protocols and session policies.</p>
          </div>
        </div>

        <div className="ss-section-body">
          <div className="ss-security-row">
            <div className="ss-security-info">
              <h4>Change Password</h4>
              <p>Last changed 7 months ago</p>
            </div>
            <button className="ss-change-password-btn">Change Password</button>
          </div>

          <div className="ss-security-row">
            <div className="ss-security-info">
              <h4>Two-Factor Authentication</h4>
              <p>Secure your account with an additional layer of security</p>
            </div>
            <label className="ss-toggle-switch">
              <input 
                type="checkbox" 
                checked={twoFactorEnabled}
                onChange={(e) => setTwoFactorEnabled(e.target.checked)}
              />
              <span className="ss-toggle-slider"></span>
            </label>
          </div>
        </div>
      </div>
    </motion.div>
  )
}

export default StaffSettings
