import { Mail, MapPin, Phone, Clock, Shield, Eye, Lock, Zap, Calendar, ClipboardList } from 'lucide-react'
import { motion } from 'framer-motion'
import { useNavigate } from 'react-router-dom'
import { useAuth } from '../../context/AuthContext'
import { useApiData } from '../../hooks/useApiData'
import memberApi from '../../api/memberApi'
import './MemberProfile.css'

const EMPTY_PROFILE = {
  name: '',
  email: '',
  address: 'N/A',
  phone: 'N/A',
  lastLogin: 'N/A',
  memberSince: 'N/A',
  status: 'No Plan',
  membershipStatus: 'No Plan',
  expiringIn: 'N/A',
  membershipPlan: 'No Plan',
}

function MemberProfile() {
  const navigate = useNavigate()
  const { user } = useAuth()
  const { data: profileData, isLive } = useApiData(memberApi.getProfile, EMPTY_PROFILE)

  // Build memberInfo from live user + profile data, or fall back to static
  const membership = isLive ? (profileData?.membership ?? profileData?.activeMembership ?? null) : null
  const endDate = membership?.end_date ? new Date(membership.end_date) : null
  const daysLeft = endDate ? Math.max(0, Math.ceil((endDate - new Date()) / 86400000)) : null

  const memberInfo = isLive ? {
    name: user?.name || profileData?.name || '',
    email: user?.email || profileData?.email || '',
    address: profileData?.address || user?.address || 'N/A',
    phone: profileData?.phone || user?.phone || 'N/A',
    lastLogin: user?.last_login_at ? new Date(user.last_login_at).toLocaleString('en-US', { month: 'short', day: 'numeric', year: 'numeric', hour: 'numeric', minute: '2-digit' }) : 'N/A',
    memberSince: user?.created_at ? new Date(user.created_at).toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' }) : 'N/A',
    status: membership?.status ? membership.status.charAt(0).toUpperCase() + membership.status.slice(1) : 'No Plan',
    membershipStatus: membership?.status ? membership.status.charAt(0).toUpperCase() + membership.status.slice(1) : 'No Plan',
    expiringIn: daysLeft !== null ? `${daysLeft} Days` : 'N/A',
    membershipPlan: membership?.plan?.name || 'No Plan',
  } : EMPTY_PROFILE

  return (
    <motion.div 
      className="member-profile"
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.4 }}
    >
      {/* Profile Card with Account Details */}
      <div className="profile-main-card">
        {/* Left - Profile Info */}
        <div className="profile-left">
          <div className="profile-avatar-large">
            <span>{memberInfo.name ? memberInfo.name.split(' ').map(n => n[0]).join('').toUpperCase().slice(0, 2) : '??'}</span>
          </div>
          <h2 className="profile-name">{memberInfo.name}</h2>
          <span className="profile-status-badge">{memberInfo.status}</span>
          <div className="profile-left-divider"></div>
          <div className="member-since">
            <span className="member-since-label">MEMBER SINCE</span>
            <span className="member-since-date">{memberInfo.memberSince}</span>
          </div>
        </div>

        {/* Right - Account Details */}
        <div className="profile-right">
          <h3 className="account-details-title">ACCOUNT DETAILS</h3>
          
          <div className="account-detail-item">
            <div className="detail-icon orange">
              <Mail size={18} />
            </div>
            <div className="detail-content">
              <span className="detail-label">EMAIL ADDRESS</span>
              <span className="detail-value">{memberInfo.email}</span>
            </div>
            <span className="verified-badge">
              <span className="verified-icon">✓</span> Verified
            </span>
          </div>

          <div className="account-detail-item">
            <div className="detail-icon orange">
              <MapPin size={18} />
            </div>
            <div className="detail-content">
              <span className="detail-label">ADDRESS</span>
              <span className="detail-value">{memberInfo.address}</span>
            </div>
          </div>

          <div className="account-detail-item">
            <div className="detail-icon orange">
              <Phone size={18} />
            </div>
            <div className="detail-content">
              <span className="detail-label">PHONE</span>
              <span className="detail-value">{memberInfo.phone}</span>
            </div>
          </div>

          <div className="account-detail-item">
            <div className="detail-icon orange">
              <Clock size={18} />
            </div>
            <div className="detail-content">
              <span className="detail-label">LAST LOGIN</span>
              <span className="detail-value">{memberInfo.lastLogin}</span>
            </div>
          </div>
        </div>
      </div>

      {/* Access & Permissions */}
      <div className="profile-section">
        <div className="section-header">
          <Shield size={20} className="section-icon orange" />
          <h3>Access & Permissions</h3>
        </div>
        <div className="permissions-grid">
          <div className="permission-card">
            <div className="permission-header">
              <span className="permission-title">Limited System Access</span>
              <Eye size={18} className="permission-icon" />
            </div>
            <p className="permission-desc">Can only view personal data and attendance records</p>
            <span className="permission-status active">+ ACTIVE</span>
          </div>
          <div className="permission-card">
            <div className="permission-header">
              <span className="permission-title">Time In / Time Out</span>
              <Lock size={18} className="permission-icon" />
            </div>
            <p className="permission-desc">Can only view personal data and attendance records</p>
            <span className="permission-status configured">+ CONFIGURED</span>
          </div>
        </div>
      </div>

      {/* Membership Status */}
      <div className="profile-section">
        <div className="section-header">
          <Zap size={20} className="section-icon yellow" />
          <h3>Membership Status</h3>
        </div>
        <div className="membership-status-grid">
          <div className="membership-status-card">
            <span className="status-label">Membership Status</span>
            <span className="status-value green">{memberInfo.membershipStatus}</span>
            <span className="status-desc">Your membership is currently active</span>
          </div>
          <div className="membership-status-card">
            <span className="status-label">Expiring In</span>
            <span className="status-value orange">{memberInfo.expiringIn}</span>
            <span className="status-desc">Renew now to continue access</span>
          </div>
          <div className="membership-status-card">
            <span className="status-label">Membership Plan</span>
            <span className="status-value blue">{memberInfo.membershipPlan}</span>
            <span className="status-desc">Full access to all features</span>
          </div>
        </div>
      </div>

      {/* Attendance Monitoring */}
      <div className="profile-section">
        <div className="section-header">
          <ClipboardList size={20} className="section-icon orange" />
          <h3>Attendance Monitoring</h3>
        </div>
        <div className="attendance-grid">
          <div className="attendance-card">
            <span className="attendance-title">View Personal History</span>
            <span className="attendance-desc">Track your check-ins and session duration</span>
            <button className="attendance-btn" onClick={() => navigate('/member/attendance')}>+ ENABLE</button>
          </div>
          <div className="attendance-card">
            <span className="attendance-title">Workout Progress</span>
            <span className="attendance-desc">Record and manage your work sessions.</span>
            <span className="attendance-status">+ ACTIVE</span>
          </div>
        </div>
      </div>
    </motion.div>
  )
}

export default MemberProfile
