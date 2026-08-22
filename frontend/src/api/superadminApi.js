import api from './axios'

const superadminApi = {
  // Dashboard
  getDashboard: async () => {
    const response = await api.get('/superadmin/dashboard')
    return response.data
  },

  // Companies
  getCompanies: async () => {
    const response = await api.get('/superadmin/companies')
    return response.data
  },

  createCompany: async (data) => {
    const response = await api.post('/superadmin/companies', data)
    return response.data
  },

  updateCompany: async (id, data) => {
    if (data instanceof FormData) {
      data.append('_method', 'PUT')
      const response = await api.post(`/superadmin/companies/${id}`, data)
      return response.data
    }
    const response = await api.put(`/superadmin/companies/${id}`, data)
    return response.data
  },

  deleteCompany: async (id) => {
    const response = await api.delete(`/superadmin/companies/${id}`)
    return response.data
  },

  // Super Admins
  getSuperAdmins: async (params = {}) => {
    const response = await api.get('/superadmin/admins', { params })
    return response.data
  },

  createSuperAdmin: async (data) => {
    const response = await api.post('/superadmin/admins', data)
    return response.data
  },

  updateSuperAdmin: async (id, data) => {
    if (data instanceof FormData) {
      data.append('_method', 'PUT')
      const response = await api.post(`/superadmin/admins/${id}`, data)
      return response.data
    }
    const response = await api.put(`/superadmin/admins/${id}`, data)
    return response.data
  },

  deleteSuperAdmin: async (id) => {
    const response = await api.delete(`/superadmin/admins/${id}`)
    return response.data
  },

  validateGoogleEmail: async (email) => {
    const response = await api.post('/auth/validate-google-email', { email })
    return response.data
  },

  // Revenue
  getRevenue: async () => {
    const response = await api.get('/superadmin/revenue')
    return response.data
  },

  // Reports
  getReports: async () => {
    const response = await api.get('/superadmin/reports')
    return response.data
  },

  // Plans
  getPlans: async () => {
    const response = await api.get('/superadmin/plans')
    return response.data
  },

  createPlan: async (data) => {
    const response = await api.post('/superadmin/plans', data)
    return response.data
  },

  updatePlan: async (id, data) => {
    const response = await api.put(`/superadmin/plans/${id}`, data)
    return response.data
  },

  deletePlan: async (id) => {
    const response = await api.delete(`/superadmin/plans/${id}`)
    return response.data
  },

  // Notifications
  getNotifications: async () => {
    const response = await api.get('/superadmin/notifications')
    return response.data
  },
}

export default superadminApi
