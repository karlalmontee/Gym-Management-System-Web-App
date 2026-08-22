import axios from 'axios'

const API_BASE_URL = import.meta.env.VITE_API_URL || 'http://localhost:8000/api/v1'

/**
 * Per-tab auth token helpers.
 * Auth data is stored ONLY in sessionStorage, which is automatically
 * cleared when the browser window/tab is closed. This ensures the user
 * is logged out when they close the browser. sessionStorage survives
 * page refreshes natively, so no localStorage persistence is needed.
 */
export function getAuthToken() {
  return sessionStorage.getItem('auth_token')
}

export function getAuthUser() {
  const raw = sessionStorage.getItem('auth_user')
  try { return raw ? JSON.parse(raw) : null } catch { return null }
}

/**
 * Update auth data in sessionStorage (per-tab).
 * Use this for health checks, profile updates, etc.
 */
export function setAuthData(token, user) {
  sessionStorage.setItem('auth_token', token)
  sessionStorage.setItem('auth_user', JSON.stringify(user))
}

/**
 * Persist auth data at login time.
 * Writes to sessionStorage only — survives page refresh but NOT window close.
 */
export function persistAuthData(token, user) {
  sessionStorage.setItem('auth_token', token)
  sessionStorage.setItem('auth_user', JSON.stringify(user))
}

export function clearAuthData() {
  sessionStorage.removeItem('auth_token')
  sessionStorage.removeItem('auth_user')
  // Also clean up any stale localStorage from previous version
  localStorage.removeItem('auth_token')
  localStorage.removeItem('auth_user')
  localStorage.removeItem('auth_tab_id')
}

const api = axios.create({
  baseURL: API_BASE_URL,
  headers: {
    'Accept': 'application/json',
  },
  withCredentials: true,
})

// Request interceptor - attach token from per-tab sessionStorage
api.interceptors.request.use(
  (config) => {
    const token = getAuthToken()
    if (token) {
      config.headers.Authorization = `Bearer ${token}`
    }
    return config
  },
  (error) => Promise.reject(error)
)

// Response interceptor - handle auth errors
api.interceptors.response.use(
  (response) => response,
  (error) => {
    if (error.response?.status === 401) {
      const url = error.config?.url || ''
      const isAuthEndpoint = url.includes('/auth/login') || url.includes('/auth/register')
      if (!isAuthEndpoint) {
        const user = getAuthUser()
        const role = user?.role
        clearAuthData()
        if (role === 'staff') {
          window.location.href = '/staff/login'
        } else if (role === 'member') {
          window.location.href = '/member/login'
        } else if (role === 'manager') {
          window.location.href = '/manager/login'
        } else if (role === 'superadmin') {
          window.location.href = '/admin/login'
        } else {
          window.location.href = '/admin/login'
        }
      }
    }
    return Promise.reject(error)
  }
)

export default api
