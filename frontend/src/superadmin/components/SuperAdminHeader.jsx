import { useState, useRef, useEffect } from 'react'
import { Search, Bell, AlertTriangle, UserPlus, CheckCircle, MoreHorizontal, Check, Settings, Moon, Sun, LogOut } from 'lucide-react'
import { useNavigate, useLocation } from 'react-router-dom'
import { useAuth } from '../../context/AuthContext'
import { useApiData } from '../../hooks/useApiData'
import superadminApi from '../../api/superadminApi'
import './SuperAdminHeader.css'

const ICON_MAP = { alert: AlertTriangle, member: UserPlus, payment: CheckCircle }

const STATIC_NOTIFICATIONS = []

function SuperAdminHeader({ pageTitle = 'Dashboard', pageSubtitle = 'Overview of companies, revenue, and activity', onLogout }) {
  const navigate = useNavigate()
  const location = useLocation()
  const { user, logout } = useAuth()
  const [showNotifications, setShowNotifications] = useState(false)
  const [showOptionsMenu, setShowOptionsMenu] = useState(false)
  const [showProfileMenu, setShowProfileMenu] = useState(false)
  const [darkMode, setDarkMode] = useState(() => {
    return localStorage.getItem('gymflow_dark_mode') === 'true'
  })
  const [activeTab, setActiveTab] = useState('all')
  const notificationRef = useRef(null)
  const optionsMenuRef = useRef(null)
  const profileRef = useRef(null)

  const { data: notificationsData, isLive } = useApiData(superadminApi.getNotifications, STATIC_NOTIFICATIONS)
  const rawNotifications = notificationsData ?? []
  const [readIds, setReadIds] = useState(() => {
    try {
      const stored = localStorage.getItem('gymflow_read_notifs_superadmin')
      return stored ? new Set(JSON.parse(stored)) : new Set()
    } catch { return new Set() }
  })
  const [searchQuery, setSearchQuery] = useState('')

  const updateReadIds = (newSet) => {
    setReadIds(newSet)
    localStorage.setItem('gymflow_read_notifs_superadmin', JSON.stringify([...newSet]))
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

  const filteredNotifications = activeTab === 'unread' 
    ? notifications.filter(n => n.isNew) 
    : notifications

  const newNotifications = filteredNotifications.filter(n => n.category === 'new')
  const earlierNotifications = filteredNotifications.filter(n => n.category === 'earlier')

  useEffect(() => {
    if (darkMode) {
      document.body.classList.add('dark-mode')
    } else {
      document.body.classList.remove('dark-mode')
    }
    localStorage.setItem('gymflow_dark_mode', darkMode)
  }, [darkMode])

  useEffect(() => {
    const handleClickOutside = (event) => {
      if (notificationRef.current && !notificationRef.current.contains(event.target)) {
        setShowNotifications(false)
      }
      if (optionsMenuRef.current && !optionsMenuRef.current.contains(event.target)) {
        setShowOptionsMenu(false)
      }
      if (profileRef.current && !profileRef.current.contains(event.target)) {
        setShowProfileMenu(false)
      }
    }

    document.addEventListener('mousedown', handleClickOutside)
    return () => document.removeEventListener('mousedown', handleClickOutside)
  }, [])

  return (
    <header className="sa-header-root header">
      <div className="header-title">
        <h1>{pageTitle}</h1>
        <p>{pageSubtitle}</p>
      </div>
      <div className="header-actions">
        {(() => {
          const currentPage = location.pathname.split('/').pop()
          const searchablePages = ['companies', 'management']
          return searchablePages.includes(currentPage) ? (
            <div className="header-search">
              <Search size={20} className="header-search-icon" />
              <input
                type="text"
                placeholder="Search..."
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === 'Enter' && searchQuery.trim()) {
                    navigate(`/superadmin/${currentPage}?search=${encodeURIComponent(searchQuery.trim())}`)
                  }
                }}
              />
            </div>
          ) : null
        })()}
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
                      <button className="option-item" onClick={() => { setShowOptionsMenu(false); navigate('/superadmin/management') }}>
                        <Settings size={16} />
                        <span>Notification settings</span>
                      </button>
                    </div>
                  )}
                </div>
              </div>
              <div className="notifications-tabs">
                <button 
                  className={`tab-btn ${activeTab === 'all' ? 'active' : ''}`}
                  onClick={() => setActiveTab('all')}
                >
                  All
                </button>
                <button 
                  className={`tab-btn ${activeTab === 'unread' ? 'active' : ''}`}
                  onClick={() => setActiveTab('unread')}
                >
                  Unread
                </button>
              </div>
              <div className="notifications-body">
                {newNotifications.length > 0 && (
                  <>
                    <div className="notifications-section-title">New</div>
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
                        {notif.isNew && <span className="notification-dot"></span>}
                      </div>
                      )
                    })}
                  </>
                )}
                {earlierNotifications.length > 0 && activeTab === 'all' && (
                  <>
                    <div className="notifications-section-title">Earlier</div>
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
                        {notif.isNew && <span className="notification-dot"></span>}
                      </div>
                      )
                    })}
                  </>
                )}
                {notifications.length === 0 && (
                  <div className="notifications-empty" style={{ padding: '24px', textAlign: 'center', color: '#888' }}>
                    No notifications
                  </div>
                )}
              </div>
            </div>
          )}
        </div>
        <div className="header-profile" ref={profileRef}>
          <div className="profile-circle" onClick={() => setShowProfileMenu(!showProfileMenu)}>
            {user?.avatar_url 
              ? <img src={user.avatar_url} alt={`Profile picture of ${user?.name || 'user'}`} style={{ width: '100%', height: '100%', borderRadius: '50%', objectFit: 'cover' }} />
              : (user?.name ? user.name.charAt(0).toUpperCase() : 'S')
            }
          </div>
          {showProfileMenu && (
            <div className="profile-dropdown">
              <div className="profile-dropdown-header">
                <div className="profile-dropdown-avatar">
                  {user?.avatar_url 
                    ? <img src={user.avatar_url} alt={`Profile picture of ${user?.name || 'user'}`} style={{ width: '100%', height: '100%', borderRadius: '50%', objectFit: 'cover' }} />
                    : (user?.name ? user.name.charAt(0).toUpperCase() : 'S')
                  }
                </div>
                <div className="profile-dropdown-info">
                  <span className="profile-dropdown-name">{user?.name || 'Super Admin'}</span>
                  <span className="profile-dropdown-email">{user?.email || 'superadmin@gymflow.com'}</span>
                  <span className="profile-dropdown-role">Super Admin</span>
                </div>
              </div>
              <div className="profile-dropdown-items">
                <button className="profile-dropdown-item" onClick={() => { setDarkMode(!darkMode); }}>
                  {darkMode ? <Sun size={18} /> : <Moon size={18} />}
                  <span>{darkMode ? 'Light Mode' : 'Dark Mode'}</span>
                </button>
                <button className="profile-dropdown-item" onClick={() => { setShowProfileMenu(false); navigate('/superadmin/settings'); }}>
                  <Settings size={18} />
                  <span>Settings</span>
                </button>
              </div>
              <div className="profile-dropdown-footer">
                <button className="profile-dropdown-logout" onClick={async () => { setShowProfileMenu(false); const remembered = localStorage.getItem('gymflow_remember_role'); if (onLogout) { await onLogout(); } else { await logout(); } navigate(remembered === 'superadmin' ? '/superadmin/login' : '/'); }}>
                  <LogOut size={18} />
                  <span>Logout</span>
                </button>
              </div>
            </div>
          )}
        </div>
      </div>
    </header>
  )
}

export default SuperAdminHeader
