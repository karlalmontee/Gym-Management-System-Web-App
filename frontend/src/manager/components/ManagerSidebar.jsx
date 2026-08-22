import { useState } from 'react'
import { createPortal } from 'react-dom'
import { NavLink } from 'react-router-dom'
import { 
  LayoutDashboard, 
  Users, 
  UserCog,
  CreditCard,
  CalendarCheck, 
  BarChart3,
  Settings,
  LogOut,
  Menu
} from 'lucide-react'
import './ManagerSidebar.css'

function ManagerSidebar({ onLogout, collapsed, onToggle }) {
  const [showLogoutModal, setShowLogoutModal] = useState(false)

  const handleLogoutClick = () => {
    setShowLogoutModal(true)
  }

  const handleConfirmLogout = () => {
    setShowLogoutModal(false)
    onLogout()
  }

  const navItems = [
    { path: '/manager/dashboard', icon: LayoutDashboard, label: 'Dashboard' },
    { path: '/manager/members', icon: Users, label: 'Members' },
    { path: '/manager/staff', icon: UserCog, label: 'Staff' },
    { path: '/manager/plans', icon: CreditCard, label: 'Plans' },
    { path: '/manager/payments', icon: CreditCard, label: 'Payments' },
    { path: '/manager/attendance', icon: CalendarCheck, label: 'Attendance' },
    { path: '/manager/reports', icon: BarChart3, label: 'Reports' },
  ]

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
    </>
  )
}

export default ManagerSidebar
