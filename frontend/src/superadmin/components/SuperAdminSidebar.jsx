import { useState } from 'react'
import { createPortal } from 'react-dom'
import { NavLink } from 'react-router-dom'
import {
  LayoutDashboard,
  Users,
  Building2,
  TrendingUp,
  BarChart3,
  Menu
} from 'lucide-react'
import './SuperAdminSidebar.css'

function SuperAdminSidebar({ onLogout, collapsed, onToggle }) {
  const [showLogoutModal, setShowLogoutModal] = useState(false)

  const handleLogoutClick = () => {
    setShowLogoutModal(true)
  }

  const handleConfirmLogout = () => {
    setShowLogoutModal(false)
    onLogout()
  }

  const navItems = [
    { path: '/superadmin/dashboard', icon: LayoutDashboard, label: 'Dashboard' },
    { path: '/superadmin/management', icon: Users, label: 'Super Admin' },
    { path: '/superadmin/companies', icon: Building2, label: 'Companies' },
    { path: '/superadmin/revenue', icon: TrendingUp, label: 'Revenue' },
    { path: '/superadmin/reports', icon: BarChart3, label: 'Reports' },
  ]

  return (
    <>
      <aside className={`sa-sidebar ${collapsed ? 'collapsed' : ''}`}>
        <div className="sa-sidebar-header">
          <div className="sa-sidebar-logo">
            <img src="/Images/gymflowlogonew.svg" alt="GymFlow" className="sa-sidebar-logo-icon" />
            {!collapsed && <span className="sa-sidebar-logo-text">GymFlow</span>}
          </div>
          <button className="sa-sidebar-toggle-btn" onClick={onToggle} title={collapsed ? 'Expand sidebar' : 'Collapse sidebar'}>
            <Menu size={20} />
          </button>
        </div>

        <nav className="sa-sidebar-nav">
          {navItems.map((item) => (
            <NavLink
              key={item.path}
              to={item.path}
              className={({ isActive }) =>
                `sa-sidebar-nav-item ${isActive ? 'active' : ''}`
              }
            >
              <item.icon size={20} />
              {!collapsed && <span>{item.label}</span>}
            </NavLink>
          ))}
        </nav>
      </aside>

      {showLogoutModal && createPortal(
        <div className="sa-logout-modal-overlay" onClick={() => setShowLogoutModal(false)}>
          <div className="sa-logout-modal" onClick={(e) => e.stopPropagation()}>
            <div className="sa-logout-modal-icon">
              <img src="/Images/gymflowlogonew.svg" alt="GymFlow" />
            </div>
            <h2>Logging out?</h2>
            <p>Make sure your recent changes are saved before you end your session.</p>
            <button className="sa-logout-confirm-btn" onClick={handleConfirmLogout}>
              Log Out
            </button>
            <button className="sa-logout-stay-btn" onClick={() => setShowLogoutModal(false)}>
              Stay logged in
            </button>
          </div>
        </div>
      , document.body)}
    </>
  )
}

export default SuperAdminSidebar
