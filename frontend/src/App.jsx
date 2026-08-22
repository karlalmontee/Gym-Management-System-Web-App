import { BrowserRouter as Router, Routes, Route, Navigate } from 'react-router-dom'
import { useCallback } from 'react'
import { useAuth } from './context/AuthContext'
import Login from './pages/Login'
import MemberLogin from './pages/MemberLogin'
import MemberSignUp from './pages/MemberSignUp'
import StaffLogin from './pages/StaffLogin'
import ManagerLogin from './pages/ManagerLogin'
import SuperAdminLogin from './pages/SuperAdminLogin'
import LandingPage from './pages/LandingPage'
import SessionTimeoutWarning from './shared/components/SessionTimeoutWarning'
import './shared/components/SessionTimeoutWarning.css'
import UrlNormalizer from './shared/components/UrlNormalizer'
// StaffSignUp removed — admin creates staff accounts

// Admin imports
import AdminLayout from './admin/components/AdminLayout'
import AdminDashboard from './admin/pages/AdminDashboard'
import AdminMembers from './admin/pages/AdminMembers'
import AdminStaff from './admin/pages/AdminStaff'
import AdminBranches from './admin/pages/AdminBranches'
import AdminAttendance from './admin/pages/AdminAttendance'
import AdminPlans from './admin/pages/AdminPlans'
import AdminReports from './admin/pages/AdminReports'
import AdminPayments from './admin/pages/AdminPayments'
import AdminArchived from './admin/pages/AdminArchived'
import AdminSettings from './admin/pages/AdminSettings'

// Staff imports
import StaffLayout from './staff/components/StaffLayout'
import StaffDashboard from './staff/pages/StaffDashboard'
import StaffMembers from './staff/pages/StaffMembers'
import StaffEmployees from './staff/pages/StaffEmployees'
import StaffAttendance from './staff/pages/StaffAttendance'
import StaffPlans from './staff/pages/StaffPlans'
import StaffReports from './staff/pages/StaffReports'
import StaffPayments from './staff/pages/StaffPayments'
import StaffSettings from './staff/pages/StaffSettings'

// Member imports
import MemberLayout from './member/components/MemberLayout'
import MemberDashboard from './member/pages/MemberDashboard'
import MemberAttendance from './member/pages/MemberAttendance'
import MemberProfile from './member/pages/MemberProfile'
import MemberMembership from './member/pages/MemberMembership'
import MemberSettings from './member/pages/MemberSettings'

// Manager imports
import ManagerLayout from './manager/components/ManagerLayout'
import ManagerDashboard from './manager/pages/ManagerDashboard'
import ManagerMembers from './manager/pages/ManagerMembers'
import ManagerStaff from './manager/pages/ManagerStaff'
import ManagerAttendancePage from './manager/pages/ManagerAttendance'
import ManagerReports from './manager/pages/ManagerReports'
import ManagerPlans from './manager/pages/ManagerPlans'
import ManagerPayments from './manager/pages/ManagerPayments'
import ManagerSettings from './manager/pages/ManagerSettings'

// Super Admin imports
import SuperAdminLayout from './superadmin/components/SuperAdminLayout'
import SuperAdminDashboard from './superadmin/pages/SuperAdminDashboard'
import SuperAdminManagement from './superadmin/pages/SuperAdminManagement'
import SuperAdminCompanies from './superadmin/pages/SuperAdminCompanies'
import SuperAdminRevenue from './superadmin/pages/SuperAdminRevenue'
import SuperAdminReports from './superadmin/pages/SuperAdminReports'
import SuperAdminSettings from './superadmin/pages/SuperAdminSettings'


function App() {
  const { isAuthenticated, isAdmin, isStaff, isMember, isManager, isSuperAdmin, logout, loading } = useAuth()

  // Determine auth status: strictly from backend auth
  const isAdminAuthenticated = isAuthenticated && isAdmin
  const isStaffAuthenticated = isAuthenticated && isStaff
  const isMemberAuthenticated = isAuthenticated && isMember
  const isManagerAuthenticated = isAuthenticated && isManager
  const isSuperAdminAuthenticated = isAuthenticated && isSuperAdmin

  // Login handlers — auth state is managed by AuthContext via token
  // These callbacks exist so the login pages can trigger navigation after successful login
  const handleAdminLogin = useCallback(() => {}, [])
  const handleStaffLogin = useCallback(() => {}, [])
  const handleMemberLogin = useCallback(() => {}, [])
  const handleManagerLogin = useCallback(() => {}, [])
  const handleSuperAdminLogin = useCallback(() => {}, [])

  const handleAdminLogout = useCallback(async () => {
    await logout()
  }, [logout])

  const handleStaffLogout = useCallback(async () => {
    await logout()
  }, [logout])

  const handleMemberLogout = useCallback(async () => {
    await logout()
  }, [logout])

  const handleManagerLogout = useCallback(async () => {
    await logout()
  }, [logout])

  const handleSuperAdminLogout = useCallback(async () => {
    await logout()
  }, [logout])

  if (loading) {
    return (
      <div style={{ display: 'flex', justifyContent: 'center', alignItems: 'center', height: '100vh' }}>
        <p>Loading...</p>
      </div>
    )
  }

  return (
    <Router>
      <UrlNormalizer />
      <SessionTimeoutWarning />
      <Routes>
        {/* Admin Login */}
        <Route
          path="/admin/login"
          element={
            isAdminAuthenticated ?
              <Navigate to="/admin/dashboard" /> :
              <Login onLogin={handleAdminLogin} />
          }
        />

        {/* Staff Login */}
        <Route
          path="/staff/login"
          element={
            isStaffAuthenticated ?
              <Navigate to="/staff/dashboard" /> :
              <StaffLogin onLogin={handleStaffLogin} />
          }
        />

        {/* Staff Register removed — admin creates staff accounts */}

        {/* Admin Routes */}
        <Route
          path="/admin"
          element={
            isAdminAuthenticated ?
              <AdminLayout onLogout={handleAdminLogout} /> :
              <Navigate to="/admin/login" />
          }
        >
          <Route index element={<Navigate to="/admin/dashboard" />} />
          <Route path="dashboard" element={<AdminDashboard />} />
          <Route path="members" element={<AdminMembers />} />
          <Route path="staff" element={<AdminStaff />} />
          <Route path="branches" element={<AdminBranches />} />
          <Route path="attendance" element={<AdminAttendance />} />
          <Route path="plans" element={<AdminPlans />} />
          <Route path="reports" element={<AdminReports />} />
          <Route path="payments" element={<AdminPayments />} />
          <Route path="archived" element={<AdminArchived />} />
          <Route path="settings" element={<AdminSettings />} />
        </Route>

        {/* Staff Routes */}
        <Route
          path="/staff"
          element={
            isStaffAuthenticated ?
              <StaffLayout onLogout={handleStaffLogout} /> :
              <Navigate to="/staff/login" />
          }
        >
          <Route index element={<Navigate to="/staff/dashboard" />} />
          <Route path="dashboard" element={<StaffDashboard />} />
          <Route path="members" element={<StaffMembers />} />
          <Route path="employees" element={<StaffEmployees />} />
          <Route path="attendance" element={<StaffAttendance />} />
          <Route path="plans" element={<StaffPlans />} />
          <Route path="payments" element={<StaffPayments />} />
          <Route path="reports" element={<StaffReports />} />
          <Route path="settings" element={<StaffSettings />} />
        </Route>

        {/* Member Login */}
        <Route
          path="/member/login"
          element={
            isMemberAuthenticated ?
              <Navigate to="/member/dashboard" /> :
              <MemberLogin onLogin={handleMemberLogin} />
          }
        />

        {/* Member Register */}
        <Route
          path="/member/register"
          element={
            isMemberAuthenticated ?
              <Navigate to="/member/dashboard" /> :
              <MemberSignUp onLogin={handleMemberLogin} />
          }
        />

        {/* Member Routes */}
        <Route
          path="/member"
          element={
            isMemberAuthenticated ?
              <MemberLayout onLogout={handleMemberLogout} /> :
              <Navigate to="/member/login" />
          }
        >
          <Route index element={<Navigate to="/member/dashboard" />} />
          <Route path="dashboard" element={<MemberDashboard />} />
          <Route path="attendance" element={<MemberAttendance />} />
          <Route path="profile" element={<MemberProfile />} />
          <Route path="membership" element={<MemberMembership />} />
          <Route path="settings" element={<MemberSettings />} />
        </Route>

        {/* Manager Login */}
        <Route
          path="/manager/login"
          element={
            isManagerAuthenticated ?
              <Navigate to="/manager/dashboard" /> :
              <ManagerLogin onLogin={handleManagerLogin} />
          }
        />

        {/* Manager Routes */}
        <Route
          path="/manager"
          element={
            isManagerAuthenticated ?
              <ManagerLayout onLogout={handleManagerLogout} /> :
              <Navigate to="/manager/login" />
          }
        >
          <Route index element={<Navigate to="/manager/dashboard" />} />
          <Route path="dashboard" element={<ManagerDashboard />} />
          <Route path="members" element={<ManagerMembers />} />
          <Route path="staff" element={<ManagerStaff />} />
          <Route path="plans" element={<ManagerPlans />} />
          <Route path="payments" element={<ManagerPayments />} />
          <Route path="attendance" element={<ManagerAttendancePage />} />
          <Route path="reports" element={<ManagerReports />} />
          <Route path="settings" element={<ManagerSettings />} />
        </Route>

        {/* Super Admin Login */}
        <Route
          path="/superadmin/login"
          element={
            isSuperAdminAuthenticated ?
              <Navigate to="/superadmin/dashboard" /> :
              <SuperAdminLogin onLogin={handleSuperAdminLogin} />
          }
        />

        {/* Super Admin Routes */}
        <Route
          path="/superadmin"
          element={
            isSuperAdminAuthenticated ?
              <SuperAdminLayout onLogout={handleSuperAdminLogout} /> :
              <Navigate to="/superadmin/login" />
          }
        >
          <Route index element={<Navigate to="/superadmin/dashboard" />} />
          <Route path="dashboard" element={<SuperAdminDashboard />} />
          <Route path="management" element={<SuperAdminManagement />} />
          <Route path="companies" element={<SuperAdminCompanies />} />
          <Route path="revenue" element={<SuperAdminRevenue />} />
          <Route path="reports" element={<SuperAdminReports />} />
          <Route path="settings" element={<SuperAdminSettings />} />

        </Route>

        {/* Landing Page - redirect to remembered login ONLY on first app load per tab session */}
        <Route path="/" element={(() => {
          if (!sessionStorage.getItem('gymflow_has_redirected')) {
            const remembered = localStorage.getItem('gymflow_remember_role')
            if (remembered) {
              sessionStorage.setItem('gymflow_has_redirected', 'true')
              if (remembered === 'admin') return <Navigate to="/admin/login" />
              if (remembered === 'staff') return <Navigate to="/staff/login" />
              if (remembered === 'member') return <Navigate to="/member/login" />
              if (remembered === 'manager') return <Navigate to="/manager/login" />
              if (remembered === 'superadmin') return <Navigate to="/superadmin/login" />
            }
          }
          return <LandingPage />
        })()} />
        <Route path="*" element={<Navigate to="/" />} />
      </Routes>
    </Router>
  )
}

export default App
