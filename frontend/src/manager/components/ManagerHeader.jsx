import { useState, useRef, useEffect } from 'react'
import { Search, Bell, MoreHorizontal, Check, Settings, Moon, Sun, LogOut, User } from 'lucide-react'
import { useNavigate, useLocation } from 'react-router-dom'
import { useAuth } from '../../context/AuthContext'
import './ManagerHeader.css'

function ManagerHeader({ pageTitle = 'Dashboard', pageSubtitle = 'Welcome back, Manager', onLogout }) {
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
  const managerName = user?.name || 'Manager'
  const managerInitials = managerName.split(' ').map(n => n[0]).join('').toUpperCase().slice(0, 2)

  const notifications = []
  const [searchQuery, setSearchQuery] = useState('')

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
    <header className="header">
      <div className="header-title">
        <h1>{pageTitle}</h1>
        <p>{pageSubtitle}</p>
      </div>
      {(() => {
        const currentPage = location.pathname.split('/').pop()
        const searchablePages = ['members', 'staff']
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
                  navigate(`/manager/${currentPage}?search=${encodeURIComponent(searchQuery.trim())}`)
                }
              }}
            />
          </div>
        ) : null
      })()}
      <div className="header-actions">
        <div className="notification-wrapper" ref={notificationRef}>
          <button 
            className="header-notification"
            onClick={() => setShowNotifications(!showNotifications)}
          >
            <Bell size={20} />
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
                      <button className="option-item">
                        <Check size={16} />
                        <span>Mark all as read</span>
                      </button>
                      <button className="option-item">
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
                <div className="notifications-empty" style={{ padding: '24px', textAlign: 'center', color: '#888' }}>
                  No notifications
                </div>
              </div>
            </div>
          )}
        </div>
        <div className="header-profile-wrapper" ref={profileRef}>
          <div className="header-profile" onClick={() => setShowProfileMenu(!showProfileMenu)}>
            <div className="profile-circle">
              {user?.avatar_url
                ? <img src={user.avatar_url} alt={`Profile picture of ${user?.name || 'user'}`} style={{ width: '100%', height: '100%', borderRadius: '50%', objectFit: 'cover' }} />
                : managerInitials
              }
            </div>
          </div>
          {showProfileMenu && (
            <div className="profile-dropdown">
              <div className="profile-dropdown-header">
                <div className="profile-dropdown-avatar">
                  {user?.avatar_url
                    ? <img src={user.avatar_url} alt={`Profile picture of ${user?.name || 'user'}`} style={{ width: '100%', height: '100%', borderRadius: '50%', objectFit: 'cover' }} />
                    : managerInitials
                  }
                </div>
                <div className="profile-dropdown-info">
                  <span className="profile-dropdown-name">{managerName}</span>
                  <span className="profile-dropdown-email">{user?.email || 'manager@email.com'}</span>
                  <span className="profile-dropdown-role">Branch Manager</span>
                </div>
              </div>
              <div className="profile-dropdown-items">
                <button className="profile-dropdown-item" onClick={() => { setShowProfileMenu(false); navigate('/manager/settings'); }}>
                  <User size={18} />
                  <span>Account</span>
                </button>
                <button className="profile-dropdown-item" onClick={() => { setDarkMode(!darkMode); }}>
                  {darkMode ? <Sun size={18} /> : <Moon size={18} />}
                  <span>{darkMode ? 'Light Mode' : 'Dark Mode'}</span>
                </button>
                <button className="profile-dropdown-item" onClick={() => { setShowProfileMenu(false); navigate('/manager/settings'); }}>
                  <Settings size={18} />
                  <span>Settings</span>
                </button>
              </div>
              <div className="profile-dropdown-footer">
                <button className="profile-dropdown-logout" onClick={async () => { setShowProfileMenu(false); const remembered = localStorage.getItem('gymflow_remember_role'); if (onLogout) { await onLogout(); } else { await logout(); } navigate(remembered === 'manager' ? '/manager/login' : '/'); }}>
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

export default ManagerHeader
