import { createContext, useContext, useState, useEffect } from 'react'
import authApi from '../api/authApi'
import { getAuthToken, getAuthUser, setAuthData, persistAuthData, clearAuthData } from '../api/axios'
import { getRoleRedirectPath } from '../utils/roleRedirect'

const AuthContext = createContext(null)

export function AuthProvider({ children }) {
  const [user, setUser] = useState(() => getAuthUser())
  const [token, setToken] = useState(() => getAuthToken())
  const [loading, setLoading] = useState(true)
  const [backendOnline, setBackendOnline] = useState(false)

  // Check if backend is available and validate token on mount
  useEffect(() => {
    const checkAuth = async () => {
      if (!token) {
        setLoading(false)
        setBackendOnline(false)
        return
      }

      try {
        const response = await authApi.getUser()
        if (response.success) {
          setUser(response.data)
          setAuthData(token, response.data)
          setBackendOnline(true)
        } else {
          setBackendOnline(false)
        }
      } catch (error) {
        if (error.response?.status === 401) {
          // Token invalid, clear auth
          setUser(null)
          setToken(null)
          clearAuthData()
          setBackendOnline(false)
        } else if (error.code === 'ERR_NETWORK' || !error.response) {
          // Network error - backend offline
          setBackendOnline(false)
        } else {
          // Other errors - assume backend is online but request failed
          setBackendOnline(true)
        }
      } finally {
        setLoading(false)
      }
    }

    checkAuth()
  }, [token])

  // Periodic backend health check to maintain connection state
  useEffect(() => {
    if (!token || !user) return

    const healthCheck = async () => {
      try {
        const response = await authApi.getUser()
        if (response.success) {
          setBackendOnline(true)
          // Update user data if it changed
          if (JSON.stringify(response.data) !== JSON.stringify(user)) {
            setUser(response.data)
            setAuthData(token, response.data)
          }
        }
      } catch (error) {
        if (error.response?.status === 401) {
          // Token expired
          setUser(null)
          setToken(null)
          clearAuthData()
          setBackendOnline(false)
        } else if (error.code === 'ERR_NETWORK' || !error.response) {
          setBackendOnline(false)
        }
      }
    }

    // Run health check every 30 seconds
    const interval = setInterval(healthCheck, 30000)
    return () => clearInterval(interval)
  }, [token, user])

  const login = async (email, password) => {
    try {
      const response = await authApi.login(email, password)
      if (response.success) {
        const { user: userData, token: authToken } = response.data
        setUser(userData)
        setToken(authToken)
        setBackendOnline(true)
        persistAuthData(authToken, userData)
        return { success: true, role: userData.role }
      }
      return { success: false, message: response.message }
    } catch (error) {
      // No response = network error = backend is offline, re-throw so caller can handle offline mode
      if (!error.response) {
        throw error
      }
      const message = error.response?.data?.message || 'Login failed. Please try again.'
      return { success: false, message }
    }
  }

  const socialLogin = async (idToken, provider = 'google', branchId = null, mode = 'register') => {
    try {
      const response = await authApi.socialLogin(idToken, provider, branchId, mode)
      if (response.success) {
        const { user: userData, token: authToken } = response.data
        setUser(userData)
        setToken(authToken)
        setBackendOnline(true)
        persistAuthData(authToken, userData)
        return { success: true, role: userData.role }
      }
      return { success: false, message: response.message }
    } catch (error) {
      const message = error.response?.data?.message || 'Social sign-in failed.'
      return { success: false, message }
    }
  }

  // Backward compatibility wrapper
  const googleLogin = async (idToken, branchId = null) => {
    return socialLogin(idToken, 'google', branchId)
  }

  const register = async (name, email, password, passwordConfirmation, branchId = null, phone = null) => {
    try {
      const response = await authApi.register(name, email, password, passwordConfirmation, branchId, phone)
      if (response.success) {
        // Do NOT auto-login after registration — user must sign in manually
        // Clear any auth state/token the backend returned
        setUser(null)
        setToken(null)
        clearAuthData()
        return { success: true, role: response.data?.user?.role }
      }
      return { success: false, message: response.message }
    } catch (error) {
      const message = error.response?.data?.message || 'Registration failed.'
      const errors = error.response?.data?.errors || {}
      return { success: false, message, errors }
    }
  }

  const logout = async () => {
    try {
      await authApi.logout()
    } catch {
      // Proceed with local logout even if API call fails
    } finally {
      setUser(null)
      setToken(null)
      setBackendOnline(false)
      clearAuthData()
      // Clear dark mode on logout so next user starts fresh
      document.body.classList.remove('dark-mode')
      localStorage.removeItem('gymflow_dark_mode')
    }
  }

  const isAuthenticated = !!user && !!token
  const isAdmin = user?.role === 'admin'
  const isStaff = user?.role === 'staff'
  const isMember = user?.role === 'member'
  const isManager = user?.role === 'manager'
  const isSuperAdmin = user?.role === 'superadmin'

  const checkBackendConnection = async () => {
    if (!token) {
      setBackendOnline(false)
      return false
    }
    try {
      const response = await authApi.getUser()
      if (response.success) {
        setBackendOnline(true)
        return true
      }
      setBackendOnline(false)
      return false
    } catch (error) {
      if (error.code === 'ERR_NETWORK' || !error.response) {
        setBackendOnline(false)
      }
      return false
    }
  }

  const value = {
    user,
    setUser,
    token,
    loading,
    backendOnline,
    isAuthenticated,
    isAdmin,
    isStaff,
    isMember,
    isManager,
    isSuperAdmin,
    login,
    socialLogin,
    googleLogin,
    register,
    logout,
    checkBackendConnection,
    getRoleRedirectPath: () => getRoleRedirectPath(user?.role),
  }

  return (
    <AuthContext.Provider value={value}>
      {children}
    </AuthContext.Provider>
  )
}

export function useAuth() {
  const context = useContext(AuthContext)
  if (!context) {
    throw new Error('useAuth must be used within an AuthProvider')
  }
  return context
}

export default AuthContext
