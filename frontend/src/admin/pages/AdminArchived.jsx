import { useState, useEffect, useCallback } from 'react'
import { Search, Archive, Users, UserCog, AlertTriangle, RotateCcw, Trash2, Clock } from 'lucide-react'
import { motion } from 'framer-motion'
import adminApi from '../../api/adminApi'
import { useAuth } from '../../context/AuthContext'
import './AdminArchived.css'

function AdminArchived() {
  const { token } = useAuth()
  const [archivedUsers, setArchivedUsers] = useState([])
  const [stats, setStats] = useState({ total: 0, members: 0, staff: 0, expiring_soon: 0 })
  const [pageLoading, setPageLoading] = useState(true)
  const [search, setSearch] = useState('')
  const [roleFilter, setRoleFilter] = useState('')
  const [sortBy, setSortBy] = useState('shortest')
  const [pagination, setPagination] = useState({ current_page: 1, last_page: 1, total: 0, from: 0, to: 0 })
  const [actionLoading, setActionLoading] = useState(null)
  const [confirmModal, setConfirmModal] = useState(null)

  const fetchArchivedUsers = useCallback(async (page = 1) => {
    if (!token) { setPageLoading(false); return }
    try {
      const params = { page, per_page: 15 }
      if (search) params.search = search
      if (roleFilter) params.role = roleFilter
      params.sort = sortBy
      const res = await adminApi.getArchivedUsers(params)
      if (res.success) {
        const data = res.data
        setArchivedUsers(data.data || [])
        setPagination({
          current_page: data.current_page,
          last_page: data.last_page,
          total: data.total,
          from: data.from || 0,
          to: data.to || 0,
        })
      }
    } catch { /* silent */ }
    finally { setPageLoading(false) }
  }, [token, search, roleFilter, sortBy])

  const fetchStats = useCallback(async () => {
    if (!token) return
    try {
      const res = await adminApi.getArchivedStats()
      if (res.success) setStats(res.data)
    } catch { /* silent */ }
  }, [token])

  useEffect(() => { fetchArchivedUsers(); fetchStats() }, [fetchArchivedUsers, fetchStats])

  const handleRestore = async (user) => {
    setConfirmModal(null)
    setActionLoading(user.id)
    try {
      await adminApi.restoreArchivedUser(user.id)
      await Promise.all([fetchArchivedUsers(pagination.current_page), fetchStats()])
    } catch (err) {
      alert(err.response?.data?.message ?? 'Failed to restore user.')
    } finally { setActionLoading(null) }
  }

  const handleForceDelete = async (user) => {
    setConfirmModal(null)
    setActionLoading(user.id)
    try {
      await adminApi.forceDeleteArchivedUser(user.id)
      await Promise.all([fetchArchivedUsers(pagination.current_page), fetchStats()])
    } catch (err) {
      alert(err.response?.data?.message ?? 'Failed to delete user.')
    } finally { setActionLoading(null) }
  }

  const getDaysClass = (days) => {
    if (days <= 7) return 'danger'
    if (days <= 14) return 'warning'
    return 'safe'
  }

  const getProgressPercent = (days) => Math.max(0, Math.min(100, ((30 - days) / 30) * 100))

  const getInitials = (name) => {
    if (!name) return '?'
    return name.split(' ').map(n => n[0]).join('').toUpperCase().slice(0, 2)
  }

  if (pageLoading) {
    return (
      <motion.div className="archived-page" initial={{ opacity: 0 }} animate={{ opacity: 1 }}>
        <div className="archived-stats-row">
          {[1, 2, 3, 4].map(i => (
            <div key={i} className="archived-stat-card">
              <div style={{ width: 44, height: 44, background: '#e5e7eb', borderRadius: 10 }} />
              <div>
                <div style={{ width: 80, height: 10, background: '#e5e7eb', borderRadius: 6, marginBottom: 8 }} />
                <div style={{ width: 40, height: 20, background: '#e5e7eb', borderRadius: 6 }} />
              </div>
            </div>
          ))}
        </div>
        <div className="archived-table-wrapper">
          {[1, 2, 3, 4, 5].map(i => (
            <div key={i} className="archived-skeleton-row">
              <div className="archived-skeleton-circle" />
              <div className="archived-skeleton-line" style={{ width: '25%' }} />
              <div className="archived-skeleton-line" style={{ width: '15%' }} />
              <div className="archived-skeleton-line" style={{ width: '20%' }} />
              <div className="archived-skeleton-line" style={{ width: '15%' }} />
            </div>
          ))}
        </div>
      </motion.div>
    )
  }

  return (
    <motion.div
      className="archived-page"
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.4 }}
    >
      {/* Stats Cards */}
      <div className="archived-stats-row">
        <div className="archived-stat-card">
          <div className="archived-stat-icon total"><Archive size={22} /></div>
          <div className="archived-stat-info">
            <h4>Total Archived</h4>
            <p>{stats.total}</p>
          </div>
        </div>
        <div className="archived-stat-card">
          <div className="archived-stat-icon members"><Users size={22} /></div>
          <div className="archived-stat-info">
            <h4>Members</h4>
            <p>{stats.members}</p>
          </div>
        </div>
        <div className="archived-stat-card">
          <div className="archived-stat-icon staff"><UserCog size={22} /></div>
          <div className="archived-stat-info">
            <h4>Staff</h4>
            <p>{stats.staff}</p>
          </div>
        </div>
        <div className="archived-stat-card">
          <div className="archived-stat-icon expiring"><AlertTriangle size={22} /></div>
          <div className="archived-stat-info">
            <h4>Expiring Soon</h4>
            <p>{stats.expiring_soon}</p>
          </div>
        </div>
      </div>

      {/* Toolbar */}
      <div className="archived-toolbar">
        <div className="archived-filters">
          <div className="archived-search">
            <Search size={16} color="#9ca3af" />
            <input
              type="text"
              placeholder="Search archived users..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
            />
          </div>
          <select
            className="archived-filter-select"
            value={roleFilter}
            onChange={(e) => setRoleFilter(e.target.value)}
          >
            <option value="">All Roles</option>
            <option value="member">Members</option>
            <option value="staff">Staff</option>
            <option value="manager">Managers</option>
          </select>
          <select
            className="archived-sort-select"
            value={sortBy}
            onChange={(e) => setSortBy(e.target.value)}
          >
            <option value="shortest">Shortest Time Left</option>
            <option value="longest">Longest Time Left</option>
          </select>
        </div>
      </div>

      {/* Table */}
      <div className="archived-table-wrapper">
        {archivedUsers.length === 0 ? (
          <div className="archived-empty">
            <div className="archived-empty-icon"><Archive size={28} /></div>
            <h3>No Archived Users</h3>
            <p>Deleted accounts will appear here and be permanently removed after 30 days.</p>
          </div>
        ) : (
          <>
            <table className="archived-table">
              <thead>
                <tr>
                  <th>User</th>
                  <th>Role</th>
                  <th>Branch</th>
                  <th>Deleted</th>
                  <th>Days Remaining</th>
                  <th>Actions</th>
                </tr>
              </thead>
              <tbody>
                {archivedUsers.map((user) => {
                  const daysClass = getDaysClass(user.days_remaining)
                  const progress = getProgressPercent(user.days_remaining)
                  return (
                    <tr key={user.id}>
                      <td>
                        <div className="archived-user-cell">
                          {user.avatar_url ? (
                            <img src={user.avatar_url} alt="" className="archived-user-avatar" />
                          ) : (
                            <div className="archived-user-avatar-placeholder">
                              {getInitials(user.name)}
                            </div>
                          )}
                          <div className="archived-user-details">
                            <span className="archived-user-name">{user.name}</span>
                            <span className="archived-user-email">{user.email}</span>
                          </div>
                        </div>
                      </td>
                      <td>
                        <span className={`archived-role-badge ${user.role}`}>{user.role}</span>
                      </td>
                      <td>{user.branch?.name || 'N/A'}</td>
                      <td>{user.deleted_ago}</td>
                      <td>
                        <div>
                          <span className={`archived-days-badge ${daysClass}`}>
                            <Clock size={12} />
                            {user.days_remaining} days
                          </span>
                          <div className="archived-progress-bar">
                            <div
                              className={`archived-progress-fill ${daysClass}`}
                              style={{ width: `${progress}%` }}
                            />
                          </div>
                        </div>
                      </td>
                      <td>
                        <div className="archived-actions">
                          <button
                            className="archived-action-btn restore"
                            onClick={() => setConfirmModal({ type: 'restore', user })}
                            disabled={actionLoading === user.id}
                          >
                            <RotateCcw size={14} />
                            Restore
                          </button>
                          <button
                            className="archived-action-btn delete"
                            onClick={() => setConfirmModal({ type: 'delete', user })}
                            disabled={actionLoading === user.id}
                          >
                            <Trash2 size={14} />
                            Delete
                          </button>
                        </div>
                      </td>
                    </tr>
                  )
                })}
              </tbody>
            </table>

            {/* Pagination */}
            {pagination.last_page > 1 && (
              <div className="archived-pagination">
                <span className="archived-pagination-info">
                  Showing {pagination.from}-{pagination.to} of {pagination.total} archived users
                </span>
                <div className="archived-pagination-buttons">
                  <button
                    className="archived-page-btn"
                    disabled={pagination.current_page === 1}
                    onClick={() => fetchArchivedUsers(pagination.current_page - 1)}
                  >
                    Previous
                  </button>
                  {Array.from({ length: pagination.last_page }, (_, i) => i + 1)
                    .filter(p => Math.abs(p - pagination.current_page) <= 2)
                    .map(p => (
                      <button
                        key={p}
                        className={`archived-page-btn ${p === pagination.current_page ? 'active' : ''}`}
                        onClick={() => fetchArchivedUsers(p)}
                      >
                        {p}
                      </button>
                    ))
                  }
                  <button
                    className="archived-page-btn"
                    disabled={pagination.current_page === pagination.last_page}
                    onClick={() => fetchArchivedUsers(pagination.current_page + 1)}
                  >
                    Next
                  </button>
                </div>
              </div>
            )}
          </>
        )}
      </div>

      {/* Confirmation Modal */}
      {confirmModal && (
        <div className="archived-confirm-overlay" onClick={() => setConfirmModal(null)}>
          <div className="archived-confirm-modal" onClick={(e) => e.stopPropagation()}>
            <div className={`archived-confirm-icon ${confirmModal.type}`}>
              {confirmModal.type === 'restore' ? <RotateCcw size={24} /> : <Trash2 size={24} />}
            </div>
            <h3>
              {confirmModal.type === 'restore' ? 'Restore User' : 'Permanently Delete'}
            </h3>
            <p>
              {confirmModal.type === 'restore'
                ? <>Are you sure you want to restore <span className="user-name-highlight">{confirmModal.user.name}</span>? They will regain access to their account.</>
                : <>Are you sure you want to permanently delete <span className="user-name-highlight">{confirmModal.user.name}</span>? This action cannot be undone.</>
              }
            </p>
            <div className="archived-confirm-buttons">
              <button className="cancel-btn" onClick={() => setConfirmModal(null)}>Cancel</button>
              {confirmModal.type === 'restore' ? (
                <button className="restore-btn" onClick={() => handleRestore(confirmModal.user)}>Restore</button>
              ) : (
                <button className="delete-btn" onClick={() => handleForceDelete(confirmModal.user)}>Delete Forever</button>
              )}
            </div>
          </div>
        </div>
      )}
    </motion.div>
  )
}

export default AdminArchived
