import { useState } from 'react'
import { createPortal } from 'react-dom'
import { NavLink } from 'react-router-dom'
import { 
  LayoutDashboard, 
  Users, 
  UserCog, 
  CalendarCheck, 
  CreditCard, 
  BarChart3,
  Settings,
  LogOut,
  Clock,
  Menu
} from 'lucide-react'
import Toast from '../../shared/components/Toast'
import { useAuth } from '../../context/AuthContext'
import staffApi from '../../api/staffApi'
import './StaffSidebar.css'

function StaffSidebar({ onLogout, collapsed, onToggle }) {
  const { user } = useAuth()
  const [toast, setToast] = useState({ isVisible: false, type: '', title: '', time: '' })
  const [showLogoutModal, setShowLogoutModal] = useState(false)
  const [timeInLoading, setTimeInLoading] = useState(false)
  const [timeOutLoading, setTimeOutLoading] = useState(false)

  const handleLogoutClick = () => {
    setShowLogoutModal(true)
  }

  const handleConfirmLogout = () => {
    setShowLogoutModal(false)
    onLogout()
  }

  const navItems = [
    { path: '/staff/dashboard', icon: LayoutDashboard, label: 'Dashboard' },
    { path: '/staff/members', icon: Users, label: 'Members' },
    { path: '/staff/employees', icon: UserCog, label: 'Staff' },
    { path: '/staff/attendance', icon: CalendarCheck, label: 'Attendance' },
    { path: '/staff/plans', icon: CreditCard, label: 'Plans' },
    { path: '/staff/payments', icon: CreditCard, label: 'Payments' },
    { path: '/staff/reports', icon: BarChart3, label: 'Reports' },
  ]

  const formatTime = () => {
    const now = new Date()
    return now.toLocaleTimeString('en-US', { 
      hour: '2-digit', 
      minute: '2-digit',
      hour12: true 
    })
  }

  const handleTimeIn = async () => {
    if (timeInLoading) return
    setTimeInLoading(true)
    try {
      await staffApi.recordAttendance({
        user_id: user?.id,
        branch_id: user?.branch_id,
        check_in_time: new Date().toISOString(),
      })
      const time = formatTime()
      setToast({ isVisible: true, type: 'success', title: 'Time In Successfully', time })
    } catch (err) {
      setToast({ isVisible: true, type: 'error', title: err.response?.data?.message || 'Failed to Time In', time: formatTime() })
    } finally {
      setTimeInLoading(false)
    }
    setTimeout(() => { setToast(prev => ({ ...prev, isVisible: false })) }, 4000)
  }

  const handleTimeOut = async () => {
    if (timeOutLoading) return
    setTimeOutLoading(true)
    try {
      const res = await staffApi.getAttendance({ per_page: 50 })
      const records = res?.data?.records?.data ?? res?.data?.data ?? []
      const active = records.find(r => r.user_id === user?.id && !r.check_out_time)
      if (active) {
        await staffApi.checkoutAttendance(active.id)
        const time = formatTime()
        setToast({ isVisible: true, type: 'success', title: 'Time Out Successfully', time })
      } else {
        setToast({ isVisible: true, type: 'error', title: 'No active check-in found', time: formatTime() })
      }
    } catch (err) {
      setToast({ isVisible: true, type: 'error', title: err.response?.data?.message || 'Failed to Time Out', time: formatTime() })
    } finally {
      setTimeOutLoading(false)
    }
    setTimeout(() => { setToast(prev => ({ ...prev, isVisible: false })) }, 4000)
  }

  const closeToast = () => {
    setToast(prev => ({ ...prev, isVisible: false }))
  }

  return (
    <>
      <aside className={`sidebar ${collapsed ? 'collapsed' : ''}`}>
        <div className="sidebar-header">
          <div className="sidebar-logo">
            <img src="/Images/gymflowlogonew.svg" alt="GymFlow" className="sidebar-logo-icon" />
            {!collapsed && <span className="sidebar-logo-text">GymFlow</span>}
          </div>
          <button className="sidebar-toggle-btn" onClick={onToggle} title={collapsed ? 'Expand sidebar' : 'Collapse sidebar'}>
            <Menu size={20} />
          </button>
        </div>

        <nav className="sidebar-nav">
          {navItems.map((item) => (
            <NavLink
              key={item.path}
              to={item.path}
              className={({ isActive }) => 
                `sidebar-nav-item ${isActive ? 'active' : ''}`
              }
            >
              <item.icon size={20} />
              {!collapsed && <span>{item.label}</span>}
            </NavLink>
          ))}
        </nav>

        <div className="sidebar-footer">
          <div className="time-buttons">
            <button className="time-btn time-in-btn" onClick={handleTimeIn} disabled={timeInLoading}>
              <Clock size={16} />
              {!collapsed && <span>{timeInLoading ? 'Clocking In...' : 'Time In'}</span>}
            </button>
            <button className="time-btn time-out-btn" onClick={handleTimeOut} disabled={timeOutLoading}>
              <Clock size={16} />
              {!collapsed && <span>{timeOutLoading ? 'Clocking Out...' : 'Time Out'}</span>}
            </button>
          </div>
        </div>

      </aside>

      {showLogoutModal && createPortal(
        <div className="logout-modal-overlay" onClick={() => setShowLogoutModal(false)}>
          <div className="logout-modal" onClick={(e) => e.stopPropagation()}>
            <div className="logout-modal-icon">
              <img src="/Images/gymflowlogonew.svg" alt="GymFlow" />
            </div>
            <h2>Logging out?</h2>
            <p>Make sure your recent changes are saved before you end your session.</p>
            <button className="logout-confirm-btn" onClick={handleConfirmLogout}>
              Log Out
            </button>
            <button className="logout-stay-btn" onClick={() => setShowLogoutModal(false)}>
              Stay logged in
            </button>
          </div>
        </div>
      , document.body)}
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

export default StaffSidebar
