import api from './axios'

const authApi = {
  login: async (email, password) => {
    const response = await api.post('/auth/login', { email, password })
    return response.data
  },

  register: async (name, email, password, password_confirmation, branch_id = null, phone = null) => {
    const payload = { name, email, password, password_confirmation }
    if (branch_id) payload.branch_id = branch_id
    if (phone) payload.phone = phone
    const response = await api.post('/auth/register', payload)
    return response.data
  },

  getBranches: async () => {
    const response = await api.get('/branches')
    return response.data
  },

  logout: async () => {
    const response = await api.post('/auth/logout')
    return response.data
  },

  getUser: async () => {
    const response = await api.get('/auth/user')
    return response.data
  },

  updateProfile: async (data) => {
    const response = await api.put('/auth/profile', data)
    return response.data
  },

  changePassword: async (data) => {
    const response = await api.put('/auth/password', data)
    return response.data
  },

  socialLogin: async (idToken, provider = 'google', branchId = null, mode = 'register') => {
    const payload = { id_token: idToken, provider, mode }
    if (branchId) payload.branch_id = branchId
    const response = await api.post('/auth/social', payload)
    return response.data
  },

  // Keep backward compatibility
  googleLogin: async (idToken, branchId = null) => {
    const payload = { id_token: idToken, provider: 'google' }
    if (branchId) payload.branch_id = branchId
    const response = await api.post('/auth/social', payload)
    return response.data
  },


  validateGoogleEmail: async (email) => {
    const response = await api.post('/auth/validate-google-email', { email })
    return response.data
  },

  uploadProfileImage: async (file) => {
    const formData = new FormData()
    formData.append('image', file)
    const response = await api.post('/auth/profile-image', formData)
    return response.data
  },

  removeProfileImage: async () => {
    const response = await api.delete('/auth/profile-image')
    return response.data
  },

  forgotPassword: async (email) => {
    const response = await api.post('/auth/forgot-password', { email })
    return response.data
  },

  resetPassword: async (email, code, password, password_confirmation) => {
    const response = await api.post('/auth/reset-password', { email, code, password, password_confirmation })
    return response.data
  },

  verifyAdminPassword: async (admin_password) => {
    const response = await api.post('/auth/verify-admin-password', { admin_password })
    return response.data
  },

  getActiveMemberCount: async () => {
    const response = await api.get('/active-member-count')
    return response.data
  },
}

export default authApi
