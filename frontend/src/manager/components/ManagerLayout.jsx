import { useState } from 'react'
import { Outlet, useLocation } from 'react-router-dom'
import ManagerSidebar from './ManagerSidebar'
import ManagerHeader from './ManagerHeader'
import PageTransition from '../../shared/components/PageTransition'
import '../../shared/components/PageTransition.css'
import './ManagerLayout.css'

function ManagerLayout({ onLogout }) {
  const location = useLocation()
  const [sidebarCollapsed, setSidebarCollapsed] = useState(false)
  
  const getPageInfo = () => {
    const path = location.pathname.split('/').pop()
    switch(path) {
      case 'dashboard':
        return { title: 'Dashboard', subtitle: 'Welcome back, Manager' }
      case 'members':
        return { title: 'Members', subtitle: 'Manage gym members and memberships' }
      case 'staff':
        return { title: 'Staff', subtitle: 'Manage staff members and roles' }
      case 'attendance':
        return { title: 'Attendance', subtitle: 'Track members and staff check-ins' }
      case 'payments':
        return { title: 'Payments', subtitle: 'Review and manage member payment receipts' }
      case 'reports':
        return { title: 'Reports of Sales', subtitle: 'Comprehensive gym operations and profitability overview' }
      case 'settings':
        return { title: 'Settings', subtitle: "Manage your branch preferences." }
      default:
        return { title: 'Dashboard', subtitle: 'Welcome back, Manager' }
    }
  }
  
  const pageInfo = getPageInfo()
  
  return (
    <div className={`manager-layout ${sidebarCollapsed ? 'sidebar-collapsed' : ''}`}>
      <ManagerSidebar onLogout={onLogout} collapsed={sidebarCollapsed} onToggle={() => setSidebarCollapsed(!sidebarCollapsed)} />
      <div className="manager-layout-main">
        <ManagerHeader pageTitle={pageInfo.title} pageSubtitle={pageInfo.subtitle} onLogout={onLogout} />
        <div className="manager-layout-content">
          <PageTransition>
            <Outlet />
          </PageTransition>
        </div>
      </div>
    </div>
  )
}

export default ManagerLayout
