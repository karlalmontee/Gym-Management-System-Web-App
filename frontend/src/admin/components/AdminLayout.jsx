import { useState } from 'react'
import { Outlet, useLocation } from 'react-router-dom'
import AdminSidebar from './AdminSidebar'
import AdminHeader from './AdminHeader'
import PageTransition from '../../shared/components/PageTransition'
import '../../shared/components/PageTransition.css'
import './AdminLayout.css'

function AdminLayout({ onLogout }) {
  const location = useLocation()
  const [sidebarCollapsed, setSidebarCollapsed] = useState(false)
  
  const getPageInfo = () => {
    const path = location.pathname.split('/').pop()
    switch(path) {
      case 'dashboard':
        return { title: 'Dashboard', subtitle: 'Welcome back, Admin' }
      case 'members':
        return { title: 'Members', subtitle: 'Manage gym members and memberships' }
      case 'staff':
        return { title: 'Staff', subtitle: 'Manage staff members and roles' }
      case 'branches':
        return { title: 'Branches', subtitle: 'Manage gym branches and locations' }
      case 'attendance':
        return { title: 'Attendance', subtitle: 'Track member attendance and check-ins' }
      case 'plans':
        return { title: 'Plans', subtitle: 'Manage membership plans and pricing' }
      case 'reports':
        return { title: 'Reports', subtitle: 'View analytics and reports' }
      case 'payments':
        return { title: 'Payments', subtitle: 'Manage transactions and billing records' }
      case 'archived':
        return { title: 'Archived', subtitle: 'View archived members, staff, and records' }
      case 'settings':
        return { title: 'Settings', subtitle: "Manage your platform's public identity and core regional preferences." }
      default:
        return { title: 'Dashboard', subtitle: 'Welcome back, Admin' }
    }
  }
  
  const pageInfo = getPageInfo()
  
  return (
    <div className={`layout ${sidebarCollapsed ? 'sidebar-collapsed' : ''}`}>
      <AdminSidebar onLogout={onLogout} collapsed={sidebarCollapsed} onToggle={() => setSidebarCollapsed(!sidebarCollapsed)} />
      <div className="layout-main">
        <AdminHeader pageTitle={pageInfo.title} pageSubtitle={pageInfo.subtitle} onLogout={onLogout} />
        <div className="layout-content">
          <PageTransition>
            <Outlet />
          </PageTransition>
        </div>
      </div>
    </div>
  )
}

export default AdminLayout
