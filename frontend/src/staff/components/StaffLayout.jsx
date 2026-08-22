import { useState } from 'react'
import { Outlet, useLocation } from 'react-router-dom'
import StaffSidebar from './StaffSidebar'
import StaffHeader from './StaffHeader'
import PageTransition from '../../shared/components/PageTransition'
import '../../shared/components/PageTransition.css'
import './StaffLayout.css'

function StaffLayout({ onLogout }) {
  const location = useLocation()
  const [sidebarCollapsed, setSidebarCollapsed] = useState(false)
  
  const getPageInfo = () => {
    const path = location.pathname.split('/').pop()
    switch(path) {
      case 'dashboard':
        return { title: 'Dashboard', subtitle: 'Welcome back, Staff' }
      case 'members':
        return { title: 'Members', subtitle: 'Manage gym members and memberships' }
      case 'employees':
        return { title: 'Employees', subtitle: 'View staff members and roles' }
      case 'attendance':
        return { title: 'Attendance', subtitle: 'Track member attendance and check-ins' }
      case 'plans':
        return { title: 'Plans', subtitle: 'View membership plans and pricing' }
      case 'payments':
        return { title: 'Payments', subtitle: 'Review and manage member payment receipts' }
      case 'reports':
        return { title: 'Reports', subtitle: 'View analytics and reports' }
      case 'settings':
        return { title: 'Settings', subtitle: "Manage your platform's public identity and core regional preferences." }
      default:
        return { title: 'Dashboard', subtitle: 'Welcome back, Staff' }
    }
  }
  
  const pageInfo = getPageInfo()
  
  return (
    <div className={`layout ${sidebarCollapsed ? 'sidebar-collapsed' : ''}`}>
      <StaffSidebar onLogout={onLogout} collapsed={sidebarCollapsed} onToggle={() => setSidebarCollapsed(!sidebarCollapsed)} />
      <div className="layout-main">
        <StaffHeader onLogout={onLogout} pageTitle={pageInfo.title} pageSubtitle={pageInfo.subtitle} />
        <div className="layout-content">
          <PageTransition>
            <Outlet />
          </PageTransition>
        </div>
      </div>
    </div>
  )
}

export default StaffLayout
