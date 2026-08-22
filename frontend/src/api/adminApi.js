import api from './axios'

const adminApi = {
  // Dashboard
  getDashboard: async () => {
    const response = await api.get('/admin/dashboard')
    return response.data
  },

  // Members
  getMembers: async (params = {}) => {
    const response = await api.get('/admin/members', { params })
    return response.data
  },

  createMember: async (data) => {
    const response = await api.post('/admin/members', data)
    return response.data
  },

  getMember: async (id) => {
    const response = await api.get(`/admin/members/${id}`)
    return response.data
  },

  updateMember: async (id, data) => {
    if (data instanceof FormData) {
      data.append('_method', 'PUT')
      const response = await api.post(`/admin/members/${id}`, data)
      return response.data
    }
    const response = await api.put(`/admin/members/${id}`, data)
    return response.data
  },

  deleteMember: async (id) => {
    const response = await api.delete(`/admin/members/${id}`)
    return response.data
  },

  // Staff
  getStaff: async (params = {}) => {
    const response = await api.get('/admin/staff', { params })
    return response.data
  },

  createStaff: async (data) => {
    const response = await api.post('/admin/staff', data)
    return response.data
  },

  updateStaff: async (id, data) => {
    if (data instanceof FormData) {
      data.append('_method', 'PUT')
      const response = await api.post(`/admin/staff/${id}`, data)
      return response.data
    }
    const response = await api.put(`/admin/staff/${id}`, data)
    return response.data
  },

  deleteStaff: async (id) => {
    const response = await api.delete(`/admin/staff/${id}`)
    return response.data
  },

  // Branches
  getBranches: async () => {
    const response = await api.get('/admin/branches')
    return response.data
  },

  createBranch: async (data) => {
    const response = await api.post('/admin/branches', data)
    return response.data
  },

  updateBranch: async (id, data) => {
    const response = await api.put(`/admin/branches/${id}`, data)
    return response.data
  },

  deleteBranch: async (id) => {
    const response = await api.delete(`/admin/branches/${id}`)
    return response.data
  },

  // Plans
  getPlans: async () => {
    const response = await api.get('/admin/plans')
    return response.data
  },

  createPlan: async (data) => {
    const response = await api.post('/admin/plans', data)
    return response.data
  },

  updatePlan: async (id, data) => {
    const response = await api.put(`/admin/plans/${id}`, data)
    return response.data
  },

  deletePlan: async (id) => {
    const response = await api.delete(`/admin/plans/${id}`)
    return response.data
  },

  // Attendance
  getAttendance: async (params = {}) => {
    const response = await api.get('/admin/attendance', { params })
    return response.data
  },

  // Reports
  getReports: async () => {
    const response = await api.get('/admin/reports')
    return response.data
  },

  // Notifications
  getNotifications: async () => {
    const response = await api.get('/admin/notifications')
    return response.data
  },

  // Activity Log
  getActivityLog: async () => {
    const response = await api.get('/admin/activity-log')
    return response.data
  },

  // Validate Google/Gmail email
  validateGoogleEmail: async (email) => {
    const response = await api.post('/auth/validate-google-email', { email })
    return response.data
  },

  // Payments
  getPayments: async (params = {}) => {
    const response = await api.get('/admin/payments', { params })
    return response.data
  },

  getPayment: async (id) => {
    const response = await api.get(`/admin/payments/${id}`)
    return response.data
  },

  approvePayment: async (id, data = {}) => {
    const response = await api.put(`/admin/payments/${id}/approve`, data)
    return response.data
  },

  rejectPayment: async (id, data) => {
    const response = await api.put(`/admin/payments/${id}/reject`, data)
    return response.data
  },

  deletePayment: async (id) => {
    const response = await api.delete(`/admin/payments/${id}`)
    return response.data
  },

  // Archived Users
  getArchivedUsers: async (params = {}) => {
    const response = await api.get('/admin/archived', { params })
    return response.data
  },

  getArchivedStats: async () => {
    const response = await api.get('/admin/archived/stats')
    return response.data
  },

  restoreArchivedUser: async (id) => {
    const response = await api.put(`/admin/archived/${id}/restore`)
    return response.data
  },

  forceDeleteArchivedUser: async (id) => {
    const response = await api.delete(`/admin/archived/${id}/force-delete`)
    return response.data
  },

  // Branch Dashboard
  getBranchDashboard: async (id) => {
    const response = await api.get(`/admin/branches/${id}/dashboard`)
    return response.data
  },
}

export default adminApi
