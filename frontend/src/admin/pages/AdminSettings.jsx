import { useState, useEffect, useRef } from 'react'
import { User, Shield, Bell, Edit2, Lock, Clock, PenLine, DollarSign, Users, Package, X, Upload, Trash2, Eye, EyeOff, Activity } from 'lucide-react'
import { motion } from 'framer-motion'
import { useAuth } from '../../context/AuthContext'
import authApi from '../../api/authApi'
import { getAuthToken, setAuthData } from '../../api/axios'
import adminApi from '../../api/adminApi'
import './AdminSettings.css'

const ICON_MAP = {
  PenLine: PenLine,
  Lock: Lock,
  Upload: Upload,
  Users: Users,
  Trash2: Trash2,
  Activity: Activity,
  User: User,
  Shield: Shield,
}

function timeAgo(dateStr) {
  const now = new Date()
  const date = new Date(dateStr)
  const diffMs = now - date
  const diffMin = Math.floor(diffMs / 60000)
  if (diffMin < 1) return 'Just now'
  if (diffMin < 60) return `${diffMin}m ago`
  const diffHr = Math.floor(diffMin / 60)
  if (diffHr < 24) return `${diffHr}h ago`
  const diffDay = Math.floor(diffHr / 24)
  if (diffDay < 7) return `${diffDay}d ago`
  return date.toLocaleDateString()
}

function AdminSettings() {
  const { user, backendOnline, setUser } = useAuth()

  const [firstName, setFirstName] = useState('')
  const [lastName, setLastName] = useState('')
  const [email, setEmail] = useState('')
  const [address, setAddress] = useState('')
  const [saving, setSaving] = useState(false)
  const [saveMsg, setSaveMsg] = useState('')
  const [showPasswordModal, setShowPasswordModal] = useState(false)
  const [passwordForm, setPasswordForm] = useState({ current_password: '', new_password: '', new_password_confirmation: '' })
  const [passwordSaving, setPasswordSaving] = useState(false)
  const [passwordMsg, setPasswordMsg] = useState('')
  const [showCurrentPw, setShowCurrentPw] = useState(false)
  const [showNewPw, setShowNewPw] = useState(false)
  const [showConfirmPw, setShowConfirmPw] = useState(false)
  const [twoFactorEnabled, setTwoFactorEnabled] = useState(true)
  const [profileImage, setProfileImage] = useState(null)
  const [imageUploading, setImageUploading] = useState(false)
  const [imageMsg, setImageMsg] = useState('')
  const fileInputRef = useRef(null)
  const [membershipAlerts, setMembershipAlerts] = useState(true)
  const [newMemberNotifs, setNewMemberNotifs] = useState(true)
  const [staffAttendance, setStaffAttendance] = useState(true)

  // Populate form fields from authenticated user data
  useEffect(() => {
    if (user) {
      const parts = (user.name || '').split(' ')
      setFirstName(parts[0] || '')
      setLastName(parts.slice(1).join(' ') || '')
      setEmail(user.email || '')
      setAddress(user.address || '')
      if (user.avatar_url) setProfileImage(user.avatar_url)
    }
  }, [user])

  const handleSaveProfile = async () => {
    if (!backendOnline) return
    setSaving(true)
    setSaveMsg('')
    try {
      const fullName = `${firstName} ${lastName}`.trim()
      const res = await authApi.updateProfile({ name: fullName, address })
      if (res.success && res.data) {
        setUser(res.data)
        setAuthData(getAuthToken(), res.data)
      }
      setSaveMsg('Profile saved successfully!')
      setTimeout(() => setSaveMsg(''), 3000)
    } catch (err) {
      setSaveMsg(err.response?.data?.message ?? 'Failed to save profile.')
    } finally { setSaving(false) }
  }

  const handleChangePassword = async () => {
    if (!backendOnline) return
    setPasswordSaving(true)
    setPasswordMsg('')
    try {
      const res = await authApi.changePassword(passwordForm)
      if (res.success) {
        setPasswordMsg('Password changed successfully!')
        setPasswordForm({ current_password: '', new_password: '', new_password_confirmation: '' })
        setTimeout(() => { setShowPasswordModal(false); setPasswordMsg('') }, 1500)
      }
    } catch (err) {
      setPasswordMsg(err.response?.data?.message ?? 'Failed to change password.')
    } finally { setPasswordSaving(false) }
  }

  const [activityLog, setActivityLog] = useState([])
  const [showFullLog, setShowFullLog] = useState(false)

  useEffect(() => {
    if (!backendOnline) return
    const fetchLogs = async () => {
      try {
        const res = await adminApi.getActivityLog()
        if (res.success) setActivityLog(res.data || [])
      } catch { /* ignore */ }
    }
    fetchLogs()
  }, [backendOnline])

  const initials = `${(firstName || '?')[0]}${(lastName || '?')[0]}`.toUpperCase()

  const handleImageUpload = async (e) => {
    const file = e.target.files?.[0]
    if (!file) return
    if (file.size > 2 * 1024 * 1024) {
      setImageMsg('File size must be under 2MB')
      return
    }
    setImageUploading(true)
    setImageMsg('')
    try {
      const res = await authApi.uploadProfileImage(file)
      if (res.success) {
        setProfileImage(res.data.avatar_url)
        if (res.data.user) {
          setUser(res.data.user)
          setAuthData(getAuthToken(), res.data.user)
        }
        setImageMsg('Image uploaded to Google Drive!')
        setTimeout(() => setImageMsg(''), 3000)
      } else {
        setImageMsg(res.message || 'Upload failed.')
      }
    } catch (err) {
      setImageMsg(err.response?.data?.message || 'Failed to upload image.')
    } finally {
      setImageUploading(false)
      if (fileInputRef.current) fileInputRef.current.value = ''
    }
  }

  const handleRemoveImage = async () => {
    setImageUploading(true)
    setImageMsg('')
    try {
      const res = await authApi.removeProfileImage()
      if (res.success) {
        setProfileImage(null)
        if (res.data) {
          setUser(res.data)
          setAuthData(getAuthToken(), res.data)
        }
        setImageMsg('Image removed.')
        setTimeout(() => setImageMsg(''), 3000)
      }
    } catch (err) {
      setImageMsg('Failed to remove image.')
    } finally {
      setImageUploading(false)
      if (fileInputRef.current) fileInputRef.current.value = ''
    }
  }

  return (
    <motion.div 
      className="admin-settings-page"
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.4 }}
    >
      <div className="as-layout">
        <div className="as-main">
          {/* Account Information */}
          <div className="as-section">
            <div className="as-section-header">
              <div className="as-icon blue">
                <User size={20} />
              </div>
              <div className="as-header-text">
                <h3>Account Information</h3>
                <p>View and update your personal details and account information.</p>
              </div>
            </div>

            <div className="as-section-body">
              <input type="file" ref={fileInputRef} accept="image/png,image/jpeg,image/gif" style={{ display: 'none' }} onChange={handleImageUpload} />
              <div className="as-profile-row">
                <div className="as-avatar">
                  {profileImage ? <img src={profileImage} alt="Profile" style={{ width: '100%', height: '100%', objectFit: 'cover', borderRadius: '50%' }} /> : <span>{initials}</span>}
                </div>
                <div className="as-profile-info">
                  <h4 className="as-profile-name">{firstName} {lastName}</h4>
                  <p className="as-profile-id">ID: #{user?.id ? `GF-${String(user.id).padStart(4, '0')}` : 'N/A'}</p>
                </div>
                <div className="as-profile-actions">
                  <button className="as-upload-image-btn" onClick={() => fileInputRef.current?.click()} disabled={imageUploading}>
                    <Upload size={14} />
                    {imageUploading ? 'Uploading...' : 'Upload Image'}
                  </button>
                  <button className="as-remove-image-btn" onClick={handleRemoveImage} disabled={imageUploading || !profileImage}>
                    <Trash2 size={14} />
                    Remove Image
                  </button>
                </div>
              </div>
              <p className="as-image-note">We support PNGs, JPEGs and GIFs under 2MB — images are stored in Google Drive</p>
              {imageMsg && <p style={{ fontSize: 13, color: imageMsg.includes('uploaded') || imageMsg.includes('removed') ? '#16a34a' : '#dc2626', margin: '4px 0 0' }}>{imageMsg}</p>}

              <div className="as-form-grid two-col">
                <div className="as-field">
                  <label>First Name</label>
                  <input 
                    type="text" 
                    value={firstName} 
                    onChange={(e) => setFirstName(e.target.value)}
                  />
                </div>
                <div className="as-field">
                  <label>Last Name</label>
                  <input 
                    type="text" 
                    value={lastName} 
                    onChange={(e) => setLastName(e.target.value)}
                  />
                </div>
              </div>

              <div className="as-form-grid two-col">
                <div className="as-field">
                  <label>Email Address</label>
                  <div className="as-verified-wrapper">
                    <input type="email" value={email} readOnly />
                    <span className="as-verified-tag">Verified</span>
                  </div>
                </div>
                <div className="as-field">
                  <label>Role</label>
                  <div className="as-locked-field">
                    <input type="text" value={user?.role ? user.role.charAt(0).toUpperCase() + user.role.slice(1) : 'Admin'} readOnly disabled />
                    <Lock size={14} className="as-lock-icon" />
                  </div>
                </div>
              </div>

              <div className="as-form-grid single-col">
                <div className="as-field">
                  <label>Complete Address</label>
                  <input 
                    type="text" 
                    value={address} 
                    onChange={(e) => setAddress(e.target.value)}
                  />
                </div>
              </div>

              <div className="as-save-row">
                <button className="as-save-btn" onClick={handleSaveProfile} disabled={saving}>
                  {saving ? 'Saving...' : 'Save Changes'}
                </button>
                {saveMsg && <span className="as-save-msg">{saveMsg}</span>}
              </div>
            </div>
          </div>

          {/* Security Settings */}
          <div className="as-section">
            <div className="as-section-header">
              <div className="as-icon blue filled">
                <Shield size={20} />
              </div>
              <div className="as-header-text">
                <h3>Security Settings</h3>
                <p>Configure authentication protocols and session policies.</p>
              </div>
            </div>

            <div className="as-section-body">
              <div className="as-security-row">
                <div className="as-security-info">
                  <h4>Change Password</h4>
                  <p>Last changed 7 months ago</p>
                </div>
                <button className="as-change-password-btn" onClick={() => setShowPasswordModal(true)}>Change Password</button>
              </div>

              <div className="as-security-row">
                <div className="as-security-info">
                  <h4>Two-Factor Authentication</h4>
                  <p>Secure your account with an additional layer of security</p>
                </div>
                <label className="as-toggle-switch">
                  <input 
                    type="checkbox" 
                    checked={twoFactorEnabled}
                    onChange={(e) => setTwoFactorEnabled(e.target.checked)}
                  />
                  <span className="as-toggle-slider"></span>
                </label>
              </div>
            </div>
          </div>

          {/* Notification Preferences */}
          <div className="as-section">
            <div className="as-section-header">
              <div className="as-icon red">
                <Bell size={20} />
              </div>
              <div className="as-header-text">
                <h3>Notification Preferences</h3>
                <p>Configure alert settings.</p>
              </div>
            </div>

            <div className="as-notification-list">
              <div className="as-notification-item">
                <div className="as-notification-info">
                  <h4>Membership expiring alerts</h4>
                  <p>Receive automated alerts when a member's plan is within its final 7 to 14 days.</p>
                </div>
                <label className="as-toggle-switch">
                  <input 
                    type="checkbox" 
                    checked={membershipAlerts}
                    onChange={(e) => setMembershipAlerts(e.target.checked)}
                  />
                  <span className="as-toggle-slider"></span>
                </label>
              </div>

              <div className="as-notification-item">
                <div className="as-notification-info">
                  <h4>New member notifications</h4>
                  <p>Get an instant notification every time a new member completes their registration or signs a digital contract.</p>
                </div>
                <label className="as-toggle-switch">
                  <input 
                    type="checkbox" 
                    checked={newMemberNotifs}
                    onChange={(e) => setNewMemberNotifs(e.target.checked)}
                  />
                  <span className="as-toggle-slider"></span>
                </label>
              </div>

              <div className="as-notification-item">
                <div className="as-notification-info">
                  <h4>Staff attendance alerts</h4>
                  <p>Get notified when trainers or floor staff clock in or out for their shifts.</p>
                </div>
                <label className="as-toggle-switch">
                  <input 
                    type="checkbox" 
                    checked={staffAttendance}
                    onChange={(e) => setStaffAttendance(e.target.checked)}
                  />
                  <span className="as-toggle-slider"></span>
                </label>
              </div>
            </div>
          </div>
        </div>

        {/* Activity Log Sidebar */}
        <div className="as-sidebar">
          <div className="as-sidebar-header">
            <h3>Admin Activity Log</h3>
            <Clock size={18} className="as-sidebar-icon" />
          </div>
          <div className="as-activity-list" style={{ maxHeight: showFullLog ? 'none' : '400px', overflow: 'hidden' }}>
            {activityLog.length === 0 && (
              <p style={{ color: '#888', textAlign: 'center', padding: '24px 0' }}>No recent activity</p>
            )}
            {(showFullLog ? activityLog : activityLog.slice(0, 5)).map((item, index) => {
              const IconComp = ICON_MAP[item.icon] || Activity
              return (
                <div key={item.id || index} className="as-activity-item">
                  <div className={`as-activity-icon ${item.color || 'blue'}`}>
                    <IconComp size={16} />
                  </div>
                  <div className="as-activity-content">
                    <h4>{item.action?.replace(/_/g, ' ').replace(/\b\w/g, c => c.toUpperCase()) || 'Activity'}</h4>
                    <p>{item.description}</p>
                    {item.created_at && <span className="as-activity-time">{timeAgo(item.created_at)}</span>}
                  </div>
                </div>
              )
            })}
          </div>
          <button className="as-view-log-btn" onClick={() => setShowFullLog(!showFullLog)}>
            {showFullLog ? 'Collapse Audit Log' : 'View Complete Audit Log'}
          </button>
        </div>
      </div>

      {showPasswordModal && (
        <div className="modal-overlay" onClick={() => setShowPasswordModal(false)}>
          <div className="modal-container password-modal" onClick={(e) => e.stopPropagation()} style={{ maxWidth: 440, padding: 0 }}>
            <div className="modal-header-simple" style={{ padding: '18px 24px', borderBottom: '1px solid #f3f4f6' }}>
              <h2 style={{ fontSize: 16, fontWeight: 600 }}>Change Password</h2>
              <button className="close-modal-btn" onClick={() => setShowPasswordModal(false)}>
                <X size={20} />
              </button>
            </div>
            <div style={{ padding: '20px 24px', display: 'flex', flexDirection: 'column', gap: 14 }}>
              <div className="as-field">
                <label>Current Password</label>
                <div style={{ position: 'relative' }}>
                  <input
                    type={showCurrentPw ? 'text' : 'password'}
                    placeholder="Enter current password"
                    value={passwordForm.current_password}
                    onChange={(e) => setPasswordForm({ ...passwordForm, current_password: e.target.value })}
                    style={{ paddingRight: 40 }}
                  />
                  <button type="button" onClick={() => setShowCurrentPw(!showCurrentPw)} style={{ position: 'absolute', right: 10, top: '50%', transform: 'translateY(-50%)', background: 'none', border: 'none', cursor: 'pointer', color: '#6b7280', padding: 4 }}>
                    {showCurrentPw ? <EyeOff size={18} /> : <Eye size={18} />}
                  </button>
                </div>
              </div>
              <div className="as-field">
                <label>New Password</label>
                <div style={{ position: 'relative' }}>
                  <input
                    type={showNewPw ? 'text' : 'password'}
                    placeholder="Enter new password (min 8 chars)"
                    value={passwordForm.new_password}
                    onChange={(e) => setPasswordForm({ ...passwordForm, new_password: e.target.value })}
                    style={{ paddingRight: 40 }}
                  />
                  <button type="button" onClick={() => setShowNewPw(!showNewPw)} style={{ position: 'absolute', right: 10, top: '50%', transform: 'translateY(-50%)', background: 'none', border: 'none', cursor: 'pointer', color: '#6b7280', padding: 4 }}>
                    {showNewPw ? <EyeOff size={18} /> : <Eye size={18} />}
                  </button>
                </div>
              </div>
              <div className="as-field">
                <label>Confirm New Password</label>
                <div style={{ position: 'relative' }}>
                  <input
                    type={showConfirmPw ? 'text' : 'password'}
                    placeholder="Confirm new password"
                    value={passwordForm.new_password_confirmation}
                    onChange={(e) => setPasswordForm({ ...passwordForm, new_password_confirmation: e.target.value })}
                    style={{ paddingRight: 40 }}
                  />
                  <button type="button" onClick={() => setShowConfirmPw(!showConfirmPw)} style={{ position: 'absolute', right: 10, top: '50%', transform: 'translateY(-50%)', background: 'none', border: 'none', cursor: 'pointer', color: '#6b7280', padding: 4 }}>
                    {showConfirmPw ? <EyeOff size={18} /> : <Eye size={18} />}
                  </button>
                </div>
              </div>
              {passwordMsg && <p style={{ fontSize: 13, color: passwordMsg.includes('success') ? '#16a34a' : '#dc2626', margin: 0 }}>{passwordMsg}</p>}
            </div>
            <div style={{ padding: '14px 24px', borderTop: '1px solid #f3f4f6', display: 'flex', justifyContent: 'flex-end', gap: 10 }}>
              <button className="cancel-btn" onClick={() => setShowPasswordModal(false)} style={{ padding: '8px 18px', background: '#f3f4f6', border: 'none', borderRadius: 8, cursor: 'pointer' }}>Cancel</button>
              <button className="as-save-btn" onClick={handleChangePassword} disabled={passwordSaving} style={{ padding: '8px 18px' }}>
                {passwordSaving ? 'Saving...' : 'Change Password'}
              </button>
            </div>
          </div>
        </div>
      )}
    </motion.div>
  )
}

export default AdminSettings
