import { useState } from 'react'
import { Outlet, useLocation } from 'react-router-dom'
import SuperAdminSidebar from './SuperAdminSidebar'
import SuperAdminHeader from './SuperAdminHeader'
import PageTransition from '../../shared/components/PageTransition'
import '../../shared/components/PageTransition.css'
import './SuperAdminLayout.css'

function SuperAdminLayout({ onLogout }) {
  const location = useLocation()
  const [sidebarCollapsed, setSidebarCollapsed] = useState(false)
  
  const getPageInfo = () => {
    const path = location.pathname.split('/').pop()
    switch(path) {
      case 'dashboard':
        return { title: 'Dashboard', subtitle: 'Overview of companies, revenue, and activity' }
      case 'management':
        return { title: 'Super Admin', subtitle: 'Manage all super admin accounts' }
      case 'companies':
        return { title: 'Companies', subtitle: 'Manage registered companies on the platform' }
      case 'revenue':
        return { title: 'Revenue', subtitle: 'Monitor platform-wide revenue and earnings' }
      case 'reports':
        return { title: 'Reports', subtitle: 'View analytics and performance reports' }
      case 'settings':
        return { title: 'Settings', subtitle: 'Manage your superadmin account settings and preferences' }

      default:
        return { title: 'Dashboard', subtitle: 'Overview of companies, revenue, and activity' }
    }
  }
  
  const pageInfo = getPageInfo()
  
  return (
    <div className={`layout ${sidebarCollapsed ? 'sidebar-collapsed' : ''}`}>
      <SuperAdminSidebar onLogout={onLogout} collapsed={sidebarCollapsed} onToggle={() => setSidebarCollapsed(!sidebarCollapsed)} />
      <div className="layout-main">
        <SuperAdminHeader pageTitle={pageInfo.title} pageSubtitle={pageInfo.subtitle} onLogout={onLogout} />
        <div className="layout-content">
          <PageTransition>
            <Outlet />
          </PageTransition>
        </div>
      </div>
    </div>
  )
}

export default SuperAdminLayout
