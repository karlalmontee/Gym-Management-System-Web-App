import { useState } from 'react'
import { Outlet, useLocation } from 'react-router-dom'
import MemberSidebar from './MemberSidebar'
import MemberHeader from './MemberHeader'
import { useAuth } from '../../context/AuthContext'
import PageTransition from '../../shared/components/PageTransition'
import '../../shared/components/PageTransition.css'
import './MemberLayout.css'

function MemberLayout({ onLogout }) {
  const location = useLocation()
  const { user } = useAuth()
  const [sidebarCollapsed, setSidebarCollapsed] = useState(false)
  const firstName = user?.name?.split(' ')[0] || 'Member'
  
  const getPageInfo = () => {
    const path = location.pathname.split('/').pop()
    switch(path) {
      case 'dashboard':
        return { title: 'Dashboard', subtitle: `Welcome back, ${firstName}!` }
      case 'attendance':
        return { title: 'Attendance', subtitle: 'Track your gym visits and check-ins' }
      case 'profile':
        return { title: 'Profile', subtitle: 'See your account information' }
      case 'settings':
        return { title: 'Account Settings', subtitle: 'Manage your platform\'s public identity and core regional preferences.' }
      default:
        return { title: 'Dashboard', subtitle: `Welcome back, ${firstName}!` }
    }
  }
  
  const pageInfo = getPageInfo()
  
  return (
    <div className={`member-layout ${sidebarCollapsed ? 'sidebar-collapsed' : ''}`}>
      <MemberSidebar onLogout={onLogout} collapsed={sidebarCollapsed} onToggle={() => setSidebarCollapsed(!sidebarCollapsed)} />
      <div className="layout-main">
        <MemberHeader onLogout={onLogout} pageTitle={pageInfo.title} pageSubtitle={pageInfo.subtitle} />
        <div className="layout-content">
          <PageTransition>
            <Outlet />
          </PageTransition>
        </div>
      </div>
    </div>
  )
}

export default MemberLayout
