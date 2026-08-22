import { useState, useRef, useEffect } from 'react'
import { useNavigate, useLocation } from 'react-router-dom'
import { Search, Bell, LogOut, AlertTriangle, AlertCircle, CreditCard, Sparkles, User, MoreHorizontal, Moon, Sun, Settings, Check } from 'lucide-react'
import Toast from '../../shared/components/Toast'
import { useApiData } from '../../hooks/useApiData'
import { useAuth } from '../../context/AuthContext'
import memberApi from '../../api/memberApi'
import './MemberHeader.css'

const ICON_MAP = { alert: AlertTriangle, member: User, payment: CreditCard }

const STATIC_NOTIFICATIONS = []

function MemberHeader({ onLogout, pageTitle = 'Dashboard', pageSubtitle = 'Welcome back, Alex!' }) {
  const navigate = useNavigate()
  const location = useLocation()
  const { user, logout } = useAuth()
  const [showNotifications, setShowNotifications] = useState(false)
  const [showProfileMenu, setShowProfileMenu] = useState(false)
  const [showOptionsMenu, setShowOptionsMenu] = useState(false)
  const [notificationTab, setNotificationTab] = useState('all')
  const [toast, setToast] = useState({ isVisible: false, type: '', title: '', time: '' })
  const profileMenuRef = useRef(null)
  const notificationRef = useRef(null)
  const optionsMenuRef = useRef(null)

  const [darkMode, setDarkMode] = useState(() => {
    return localStorage.getItem('gymflow_dark_mode') === 'true'
  })

  useEffect(() => {
    if (darkMode) {
      document.body.classList.add('dark-mode')
    } else {
      document.body.classList.remove('dark-mode')
    }
    localStorage.setItem('gymflow_dark_mode', darkMode)
  }, [darkMode])

  const { data: notificationsData } = useApiData(memberApi.getNotifications, STATIC_NOTIFICATIONS)
  const rawNotifications = notificationsData ?? []
  const [readIds, setReadIds] = useState(() => {
    try {
      const stored = localStorage.getItem('gymflow_read_notifs_member')
      return stored ? new Set(JSON.parse(stored)) : new Set()
    } catch { return new Set() }
  })
  const [searchQuery, setSearchQuery] = useState('')

  // Persist read IDs to localStorage
  const updateReadIds = (newSet) => {
    setReadIds(newSet)
    localStorage.setItem('gymflow_read_notifs_member', JSON.stringify([...newSet]))
  }

  const notifications = rawNotifications.map(n => ({
    ...n,
    isNew: n.isNew && !readIds.has(n.id),
  }))

  const handleMarkAsRead = (id) => {
    updateReadIds(new Set(readIds).add(id))
  }

  const handleMarkAllAsRead = () => {
    updateReadIds(new Set(rawNotifications.map(n => n.id)))
    setShowOptionsMenu(false)
  }

  const filteredNotifications = notificationTab === 'unread'
    ? notifications.filter(n => n.isNew)
    : notifications
  const newNotifications = filteredNotifications.filter(n => n.category === 'new')
  const earlierNotifications = filteredNotifications.filter(n => n.category === 'earlier')

  const memberName = user?.name || 'Member'
  const memberInitials = memberName.split(' ').map(n => n[0]).join('').toUpperCase().slice(0, 2)

  const formatTime = () => {
    const now = new Date()
    return now.toLocaleTimeString('en-US', {
      hour: '2-digit',
      minute: '2-digit',
      hour12: true
    })
  }

  const handleTimeIn = async () => {
    setShowProfileMenu(false)
    try {
      await memberApi.checkin()
      const time = formatTime()
      setToast({ isVisible: true, type: 'success', title: 'Time In Successfully', time })
    } catch (err) {
      setToast({ isVisible: true, type: 'error', title: err.response?.data?.message || 'Failed to Time In', time: formatTime() })
    }
    setTimeout(() => { setToast(prev => ({ ...prev, isVisible: false })) }, 4000)
  }

  const handleTimeOut = async () => {
    setShowProfileMenu(false)
    try {
      await memberApi.checkout()
      const time = formatTime()
      setToast({ isVisible: true, type: 'success', title: 'Time Out Successfully', time })
    } catch (err) {
      setToast({ isVisible: true, type: 'error', title: err.response?.data?.message || 'Failed to Time Out', time: formatTime() })
    }
    setTimeout(() => { setToast(prev => ({ ...prev, isVisible: false })) }, 4000)
  }

  const closeToast = () => {
    setToast(prev => ({ ...prev, isVisible: false }))
  }

  useEffect(() => {
    const handleClickOutside = (event) => {
      if (profileMenuRef.current && !profileMenuRef.current.contains(event.target)) {
        setShowProfileMenu(false)
      }
      if (notificationRef.current && !notificationRef.current.contains(event.target)) {
        setShowNotifications(false)
      }
      if (optionsMenuRef.current && !optionsMenuRef.current.contains(event.target)) {
        setShowOptionsMenu(false)
      }
    }

    document.addEventListener('mousedown', handleClickOutside)
    return () => document.removeEventListener('mousedown', handleClickOutside)
  }, [])

  return (
    <>
      <header className="member-header">
        <div className="header-title">
          <h1>{pageTitle}</h1>
          <p>{pageSubtitle}</p>
        </div>
      <div className="header-actions">
          <div className="notification-wrapper" ref={notificationRef}>
            <button
              className="header-notification"
              onClick={() => setShowNotifications(!showNotifications)}
            >
              <Bell size={20} />
              {notifications.some(n => n.isNew) && <span className="notification-dot-indicator"></span>}
            </button>
            {showNotifications && (
              <div className="notifications-dropdown">
                <div className="notifications-header">
                  <h3>Notifications</h3>
                  <div className="notifications-more-wrapper" ref={optionsMenuRef}>
                    <button
                      className="notifications-more"
                      onClick={(e) => {
                        e.stopPropagation()
                        setShowOptionsMenu(!showOptionsMenu)
                      }}
                    >
                      <MoreHorizontal size={20} />
                    </button>
                    {showOptionsMenu && (
                      <div className="options-menu">
                        <button className="option-item" onClick={handleMarkAllAsRead}>
                          <Check size={16} />
                          <span>Mark all as read</span>
                        </button>
                        <button className="option-item" onClick={() => { setShowOptionsMenu(false); navigate('/member/settings') }}>
                          <Settings size={16} />
                          <span>Notification settings</span>
                        </button>
                      </div>
                    )}
                  </div>
                </div>
                <div className="notifications-tabs">
                  <button
                    className={`notification-tab ${notificationTab === 'all' ? 'active' : ''}`}
                    onClick={() => setNotificationTab('all')}
                  >
                    All
                  </button>
                  <button
                    className={`notification-tab ${notificationTab === 'unread' ? 'active' : ''}`}
                    onClick={() => setNotificationTab('unread')}
                  >
                    Unread
                  </button>
                </div>
                <div className="notifications-body">
                  {newNotifications.length > 0 && (
                    <div className="notifications-section">
                      <span className="notifications-section-title">New</span>
                      {newNotifications.map((notif) => {
                        const IconComp = ICON_MAP[notif.type] || AlertTriangle
                        return (
                          <div key={notif.id} className={`notification-item ${!notif.isNew ? 'read' : ''}`} onClick={() => handleMarkAsRead(notif.id)}>
                            <div className={`notification-icon ${notif.color}`}>
                              <IconComp size={18} />
                            </div>
                            <div className="notification-content">
                              <p className="notification-title">{notif.title}</p>
                              <p className="notification-message">{notif.message}</p>
                              <span className="notification-time">{notif.time}</span>
                            </div>
                            {notif.isNew && <span className="notification-unread-dot"></span>}
                          </div>
                        )
                      })}
                    </div>
                  )}
                  {earlierNotifications.length > 0 && notificationTab === 'all' && (
                    <div className="notifications-section">
                      <span className="notifications-section-title">Earlier</span>
                      {earlierNotifications.map((notif) => {
                        const IconComp = ICON_MAP[notif.type] || AlertTriangle
                        return (
                          <div key={notif.id} className={`notification-item ${!notif.isNew ? 'read' : ''}`} onClick={() => handleMarkAsRead(notif.id)}>
                            <div className={`notification-icon ${notif.color}`}>
                              <IconComp size={18} />
                            </div>
                            <div className="notification-content">
                              <p className="notification-title">{notif.title}</p>
                              <p className="notification-message">{notif.message}</p>
                              <span className="notification-time">{notif.time}</span>
                            </div>
                            {notif.isNew && <span className="notification-unread-dot"></span>}
                          </div>
                        )
                      })}
                    </div>
                  )}
                  {notifications.length === 0 && (
                    <div style={{ padding: '24px', textAlign: 'center', color: '#888' }}>No notifications</div>
                  )}
                </div>
              </div>
            )}
          </div>
          <div className="header-profile-wrapper" ref={profileMenuRef}>
            <div
              className="header-profile"
              onClick={() => setShowProfileMenu(!showProfileMenu)}
            >
              <div className="profile-circle">
                {user?.avatar_url
                  ? <img src={user.avatar_url} alt={`Profile picture of ${user?.name || 'user'}`} style={{ width: '100%', height: '100%', borderRadius: '50%', objectFit: 'cover' }} />
                  : memberInitials
                }
              </div>
            </div>
            {showProfileMenu && (
              <div className="profile-dropdown">
                <div className="profile-user-info">
                  <div className="profile-avatar">
                    {user?.avatar_url
                      ? <img src={user.avatar_url} alt={`Profile picture of ${user?.name || 'user'}`} style={{ width: '100%', height: '100%', borderRadius: '50%', objectFit: 'cover' }} />
                      : memberInitials
                    }
                  </div>
                  <div className="profile-details">
                    <h4>{memberName}</h4>
                    <p>{user?.email || ''}</p>
                    <span className="profile-role-badge">Member</span>
                  </div>
                </div>
                <div className="profile-menu-divider"></div>
                <button className="profile-menu-item" onClick={() => { setShowProfileMenu(false); navigate('/member/profile'); }}>
                  <User size={18} />
                  <span>Account</span>
                </button>
                <div className="profile-menu-divider"></div>
                <button className="profile-menu-item" onClick={() => setDarkMode(!darkMode)}>
                  {darkMode ? <Sun size={18} /> : <Moon size={18} />}
                  <span>{darkMode ? 'Light Mode' : 'Dark Mode'}</span>
                </button>
                <div className="profile-menu-divider"></div>
                <button className="profile-menu-item" onClick={() => { setShowProfileMenu(false); navigate('/member/settings'); }}>
                  <Settings size={18} />
                  <span>Settings</span>
                </button>
                <div className="profile-menu-divider"></div>
                <button className="profile-menu-item logout" onClick={async () => { setShowProfileMenu(false); const remembered = localStorage.getItem('gymflow_remember_role'); if (onLogout) { await onLogout(); } else { await logout(); } navigate(remembered === 'member' ? '/member/login' : '/'); }}>
                  <LogOut size={18} />
                  <span>Logout</span>
                </button>
              </div>
            )}
          </div>
        </div>
      </header>
      <Toast
        isVisible={toast.isVisible}
        type={toast.type}
        title={toast.title}
        time={toast.time}
        onClose={closeToast}
      />
    </>
  )
}

export default MemberHeader
