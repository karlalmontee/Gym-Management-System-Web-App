import api from './axios'

const staffApi = {
  // Dashboard
  getDashboard: async () => {
    const response = await api.get('/staff/dashboard')
    return response.data
  },

  // Members
  getMembers: async (params = {}) => {
    const response = await api.get('/staff/members', { params })
    return response.data
  },

  getMember: async (id) => {
    const response = await api.get(`/staff/members/${id}`)
    return response.data
  },

  createMember: async (data) => {
    const response = await api.post('/staff/members', data)
    return response.data
  },

  updateMember: async (id, data) => {
    if (data instanceof FormData) {
      data.append('_method', 'PUT')
      const response = await api.post(`/staff/members/${id}`, data)
      return response.data
    }
    const response = await api.put(`/staff/members/${id}`, data)
    return response.data
  },

  deleteMember: async (id) => {
    const response = await api.delete(`/staff/members/${id}`)
    return response.data
  },

  // Staff
  getStaff: async (params = {}) => {
    const response = await api.get('/staff/staff', { params })
    return response.data
  },

  createStaff: async (data) => {
    const response = await api.post('/staff/staff', data)
    return response.data
  },

  updateStaff: async (id, data) => {
    if (data instanceof FormData) {
      data.append('_method', 'PUT')
      const response = await api.post(`/staff/staff/${id}`, data)
      return response.data
    }
    const response = await api.put(`/staff/staff/${id}`, data)
    return response.data
  },

  deleteStaff: async (id) => {
    const response = await api.delete(`/staff/staff/${id}`)
    return response.data
  },

  // Branches
  getBranches: async () => {
    const response = await api.get('/branches')
    return response.data
  },

  // Attendance
  recordAttendance: async (data) => {
    const response = await api.post('/staff/attendance', data)
    return response.data
  },

  // Attendance (list)
  getAttendance: async (params = {}) => {
    const response = await api.get('/staff/attendance', { params })
    return response.data
  },

  checkoutAttendance: async (id, data = {}) => {
    const response = await api.put(`/staff/attendance/${id}/checkout`, data)
    return response.data
  },

  // Plans
  getPlans: async () => {
    const response = await api.get('/staff/plans')
    return response.data
  },

  createPlan: async (data) => {
    const response = await api.post('/staff/plans', data)
    return response.data
  },

  updatePlan: async (id, data) => {
    const response = await api.put(`/staff/plans/${id}`, data)
    return response.data
  },

  deletePlan: async (id) => {
    const response = await api.delete(`/staff/plans/${id}`)
    return response.data
  },

  getPendingPlans: async () => {
    const response = await api.get('/staff/plans/pending')
    return response.data
  },

  approvePlan: async (id) => {
    const response = await api.put(`/staff/plans/${id}/approve`)
    return response.data
  },

  rejectPlan: async (id) => {
    const response = await api.put(`/staff/plans/${id}/reject`)
    return response.data
  },

  // Reports
  getReports: async () => {
    const response = await api.get('/staff/reports')
    return response.data
  },

  // Notifications
  getNotifications: async () => {
    const response = await api.get('/staff/notifications')
    return response.data
  },

  // Payments
  getPayments: async (params = {}) => {
    const response = await api.get('/staff/payments', { params })
    return response.data
  },

  getPayment: async (id) => {
    const response = await api.get(`/staff/payments/${id}`)
    return response.data
  },

  approvePayment: async (id, data = {}) => {
    const response = await api.put(`/staff/payments/${id}/approve`, data)
    return response.data
  },

  rejectPayment: async (id, data) => {
    const response = await api.put(`/staff/payments/${id}/reject`, data)
    return response.data
  },
}

export default staffApi
