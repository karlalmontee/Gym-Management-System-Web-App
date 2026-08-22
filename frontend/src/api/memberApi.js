import api from './axios'

const memberApi = {
  // Dashboard
  getDashboard: async () => {
    const response = await api.get('/member/dashboard')
    return response.data
  },

  // Profile
  getProfile: async () => {
    const response = await api.get('/member/profile')
    return response.data
  },

  updateProfile: async (data) => {
    const response = await api.put('/member/profile', data)
    return response.data
  },

  // Attendance
  getAttendance: async (params = {}) => {
    const response = await api.get('/member/attendance', { params })
    return response.data
  },

  checkin: async () => {
    const response = await api.post('/member/attendance/checkin')
    return response.data
  },

  checkout: async () => {
    const response = await api.post('/member/attendance/checkout')
    return response.data
  },

  // Membership
  getMembership: async () => {
    const response = await api.get('/member/membership')
    return response.data
  },

  // Notifications
  getNotifications: async () => {
    const response = await api.get('/member/notifications')
    return response.data
  },

  // Payments
  getPayments: async () => {
    const response = await api.get('/member/payments')
    return response.data
  },

  createPayment: async (data) => {
    const response = await api.post('/member/payments', data)
    return response.data
  },

  uploadReceipt: async (paymentId, formData) => {
    const response = await api.post(`/member/payments/${paymentId}/upload-receipt`, formData)
    return response.data
  },

  getAvailablePlans: async () => {
    const response = await api.get('/member/plans/available')
    return response.data
  },

  cancelPayment: async (paymentId) => {
    const response = await api.put(`/member/payments/${paymentId}/cancel`)
    return response.data
  },

  getBranchPayees: async () => {
    const response = await api.get('/member/branch-payees')
    return response.data
  },
}

export default memberApi
