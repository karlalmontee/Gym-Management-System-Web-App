import { useState, useEffect, useCallback, useRef } from 'react'
import { Plus, MapPin, Users, Phone, MoreVertical, X, Building2, Dumbbell, Pencil, Trash2, Eye, UserCog, DollarSign, CalendarCheck, ArrowLeft } from 'lucide-react'
import { createPortal } from 'react-dom'
import { motion } from 'framer-motion'
import { AreaChart, Area, BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer } from 'recharts'
import adminApi from '../../api/adminApi'
import { useAuth } from '../../context/AuthContext'
import './AdminBranches.css'

const STATIC_BRANCHES = []

function normalizeBranch(b) {
  return {
    id: b.id,
    name: b.name,
    address: b.location ?? b.address ?? '',
    phone: b.manager?.phone ?? b.phone ?? '',
    members_count: b.members_count ?? b.memberships_count ?? 0,
    staff_count: b.staff_count ?? 0,
    status: b.status ? (b.status.charAt(0).toUpperCase() + b.status.slice(1)) : 'Active',
    manager: b.manager ?? null,
    capacity: b.capacity ?? 500,
    gym_type: b.gym_type ?? 'full',
  }
}

function AdminBranches() {
  const { token, backendOnline } = useAuth()
  const [branches, setBranches] = useState(null)
  const [isLive, setIsLive] = useState(false)
  const [pageLoading, setPageLoading] = useState(true)
  const [saving, setSaving] = useState(false)
  const [showAddBranchModal, setShowAddBranchModal] = useState(false)
  const [newBranch, setNewBranch] = useState({ name: '', address: '', manager: '', capacity: '500', gymType: 'full' })
  const [apiManagers, setApiManagers] = useState([])
  const [openMenuId, setOpenMenuId] = useState(null)
  const [showEditBranchModal, setShowEditBranchModal] = useState(false)
  const [editBranch, setEditBranch] = useState({ id: null, name: '', address: '', manager: '', capacity: '500', gymType: 'full' })

  // Hover preview state
  const [hoveredBranch, setHoveredBranch] = useState(null)
  const [hoverPos, setHoverPos] = useState({ x: 0, y: 0 })
  const hoverTimeout = useRef(null)

  // Branch dashboard modal state
  const [showBranchDashboard, setShowBranchDashboard] = useState(false)
  const [branchDashData, setBranchDashData] = useState(null)
  const [branchDashLoading, setBranchDashLoading] = useState(false)
  const [branchDashBranch, setBranchDashBranch] = useState(null)

  const fetchManagers = useCallback(async () => {
    if (!token) return
    try {
      const res = await adminApi.getStaff({ per_page: 100 })
      if (res.success) {
        const allStaff = res.data.data ?? res.data
        setApiManagers(allStaff.filter(s => s.role === 'manager'))
      }
    } catch { /* keep empty */ }
  }, [token])

  const fetchBranches = useCallback(async () => {
    if (!token) {
      setBranches(STATIC_BRANCHES)
      setPageLoading(false)
      return
    }
    try {
      const res = await adminApi.getBranches()
      if (res.success) {
        setBranches(res.data.map(normalizeBranch))
        setIsLive(true)
      } else {
        setBranches(STATIC_BRANCHES)
      }
    } catch {
      setBranches(STATIC_BRANCHES)
      setIsLive(false)
    } finally {
      setPageLoading(false)
    }
  }, [token, backendOnline])

  useEffect(() => { fetchBranches(); fetchManagers() }, [fetchBranches, fetchManagers])

  const handleCreateBranch = async () => {
    if (!isLive) { setShowAddBranchModal(false); return }
    setSaving(true)
    try {
      await adminApi.createBranch({
        name: newBranch.name,
        location: newBranch.address || null,
        capacity: Number(newBranch.capacity) || 500,
        gym_type: newBranch.gymType || 'full',
      })
      setShowAddBranchModal(false)
      setNewBranch({ name: '', address: '', manager: '', capacity: '500', gymType: 'full' })
      await fetchBranches()
    } catch (err) {
      alert(err.response?.data?.message ?? 'Failed to create branch.')
    } finally { setSaving(false) }
  }

  const handleDeleteBranch = async (branch) => {
    if (!isLive) return
    setOpenMenuId(null)
    if (!window.confirm(`Delete branch "${branch.name}"?`)) return
    try {
      await adminApi.deleteBranch(branch.id)
      await fetchBranches()
    } catch (err) {
      alert(err.response?.data?.message ?? 'Failed to delete branch.')
    }
  }

  const handleEditBranch = (branch) => {
    setOpenMenuId(null)
    setEditBranch({
      id: branch.id,
      name: branch.name,
      address: branch.address,
      manager: branch.manager?.id ? String(branch.manager.id) : '',
      capacity: String(branch.capacity || 500),
      gymType: branch.gym_type || 'full',
    })
    setShowEditBranchModal(true)
  }

  const handleSaveEditBranch = async () => {
    if (!isLive) { setShowEditBranchModal(false); return }
    setSaving(true)
    try {
      await adminApi.updateBranch(editBranch.id, {
        name: editBranch.name,
        location: editBranch.address || null,
        capacity: Number(editBranch.capacity) || 500,
        gym_type: editBranch.gymType || 'full',
        manager_id: editBranch.manager ? Number(editBranch.manager) : null,
      })
      setShowEditBranchModal(false)
      await fetchBranches()
    } catch (err) {
      alert(err.response?.data?.message ?? 'Failed to update branch.')
    } finally { setSaving(false) }
  }

  // Hover preview handlers
  const handleCardMouseEnter = (branch, e) => {
    if (hoverTimeout.current) clearTimeout(hoverTimeout.current)
    hoverTimeout.current = setTimeout(() => {
      const rect = e.currentTarget.getBoundingClientRect()
      setHoverPos({
        x: rect.right + 12,
        y: Math.min(rect.top, window.innerHeight - 300),
      })
      setHoveredBranch(branch)
    }, 400)
  }

  const handleCardMouseMove = (e) => {
    if (hoveredBranch) {
      setHoverPos({
        x: e.clientX + 16,
        y: Math.min(e.clientY - 20, window.innerHeight - 300),
      })
    }
  }

  const handleCardMouseLeave = () => {
    if (hoverTimeout.current) clearTimeout(hoverTimeout.current)
    setHoveredBranch(null)
  }

  // Branch dashboard handlers
  const handleViewBranch = async (branch) => {
    setOpenMenuId(null)
    setBranchDashBranch(branch)
    setShowBranchDashboard(true)
    setBranchDashLoading(true)
    setBranchDashData(null)
    try {
      const res = await adminApi.getBranchDashboard(branch.id)
      if (res.success) setBranchDashData(res.data)
    } catch { /* silent */ }
    finally { setBranchDashLoading(false) }
  }

  const handleCardClick = (branch, e) => {
    // Don't open dashboard if clicking on action button or menu
    if (e.target.closest('.action-btn') || e.target.closest('.branch-action-menu')) return
    handleViewBranch(branch)
  }

  const getInitials = (name) => {
    if (!name) return '?'
    return name.split(' ').map(n => n[0]).join('').toUpperCase().slice(0, 2)
  }

  const branchesList = branches ?? []

  if (pageLoading) {
    return (
      <motion.div className="branches-page" initial={{ opacity: 0 }} animate={{ opacity: 1 }}>
        <div className="branches-toolbar">
          <div className="toolbar-right">
            <div style={{ width: 130, height: 38, background: '#e5e7eb', borderRadius: 8 }} />
          </div>
        </div>
        <div className="branches-grid">
          {[1, 2, 3, 4].map(i => (
            <div key={i} style={{ background: '#fff', borderRadius: 12, padding: 24, border: '1px solid #f3f4f6', minHeight: 180 }}>
              <div style={{ width: '60%', height: 16, background: '#e5e7eb', borderRadius: 6, marginBottom: 12 }} />
              <div style={{ width: '80%', height: 12, background: '#f3f4f6', borderRadius: 6, marginBottom: 20 }} />
              <div style={{ display: 'flex', gap: 16 }}>
                <div style={{ width: '40%', height: 12, background: '#f3f4f6', borderRadius: 6 }} />
                <div style={{ width: '40%', height: 12, background: '#f3f4f6', borderRadius: 6 }} />
              </div>
            </div>
          ))}
        </div>
      </motion.div>
    )
  }

  // Full-page branch dashboard view
  if (showBranchDashboard) {
    return (
      <motion.div
        className="branches-page"
        initial={{ opacity: 0, x: 20 }}
        animate={{ opacity: 1, x: 0 }}
        transition={{ duration: 0.3 }}
      >
        {/* Back button + Branch title header */}
        <div className="branch-dash-page-header">
          <button className="branch-dash-back-btn" onClick={() => setShowBranchDashboard(false)}>
            <ArrowLeft size={18} />
            <span>Back to Branches</span>
          </button>
        </div>

        <div className="branch-dash-page-title">
          <div className="branch-dashboard-title-icon"><Building2 size={22} /></div>
          <div>
            <h1>{branchDashBranch?.name || 'Branch'} Dashboard</h1>
            <p>{branchDashBranch?.address || 'No address'} {branchDashBranch?.manager?.name ? `| Manager: ${branchDashBranch.manager.name}` : ''}</p>
          </div>
          <span className={`branch-status ${(branchDashBranch?.status || 'active').toLowerCase()}`} style={{ marginLeft: 16 }}>
            {branchDashBranch?.status || 'Active'}
          </span>
        </div>

        {branchDashLoading ? (
          <div className="branch-dashboard-loading">
            <div className="spinner" />
            <span>Loading branch data...</span>
          </div>
        ) : branchDashData ? (
          <>
            {/* Stats Row */}
            <div className="branch-dashboard-stats">
              <div className="branch-dash-stat">
                <div className="branch-dash-stat-header">
                  <div className="branch-dash-stat-icon blue"><Users size={18} /></div>
                </div>
                <h4>Total Members</h4>
                <p>{branchDashData.total_members}</p>
              </div>
              <div className="branch-dash-stat">
                <div className="branch-dash-stat-header">
                  <div className="branch-dash-stat-icon green"><UserCog size={18} /></div>
                </div>
                <h4>Total Staff</h4>
                <p>{branchDashData.total_staff}</p>
              </div>
              <div className="branch-dash-stat">
                <div className="branch-dash-stat-header">
                  <div className="branch-dash-stat-icon amber"><DollarSign size={18} /></div>
                </div>
                <h4>Monthly Revenue</h4>
                <p>&#8369;{Number(branchDashData.monthly_revenue || 0).toLocaleString()}</p>
              </div>
              <div className="branch-dash-stat">
                <div className="branch-dash-stat-header">
                  <div className="branch-dash-stat-icon purple"><CalendarCheck size={18} /></div>
                </div>
                <h4>Today's Attendance</h4>
                <p>{branchDashData.today_attendance}</p>
              </div>
            </div>

            {/* Charts Row */}
            <div className="branch-dashboard-charts">
              <div className="branch-chart-card">
                <h3>Member Growth</h3>
                {branchDashData.member_growth && branchDashData.member_growth.length > 0 ? (
                  <ResponsiveContainer width="100%" height={220}>
                    <AreaChart data={branchDashData.member_growth}>
                      <CartesianGrid strokeDasharray="3 3" stroke="#f3f4f6" />
                      <XAxis dataKey="month" tick={{ fontSize: 12 }} stroke="#9ca3af" />
                      <YAxis tick={{ fontSize: 12 }} stroke="#9ca3af" />
                      <Tooltip />
                      <Area type="monotone" dataKey="members" stroke="#2563eb" fill="#eff6ff" strokeWidth={2} />
                    </AreaChart>
                  </ResponsiveContainer>
                ) : (
                  <div className="branch-chart-placeholder">No member data yet</div>
                )}
              </div>
              <div className="branch-chart-card">
                <h3>Weekly Revenue</h3>
                {branchDashData.revenue_weekly && branchDashData.revenue_weekly.some(w => w.revenue > 0) ? (
                  <ResponsiveContainer width="100%" height={220}>
                    <BarChart data={branchDashData.revenue_weekly}>
                      <CartesianGrid strokeDasharray="3 3" stroke="#f3f4f6" />
                      <XAxis dataKey="week" tick={{ fontSize: 12 }} stroke="#9ca3af" />
                      <YAxis tick={{ fontSize: 12 }} stroke="#9ca3af" />
                      <Tooltip />
                      <Bar dataKey="revenue" fill="#2563eb" radius={[4, 4, 0, 0]} />
                    </BarChart>
                  </ResponsiveContainer>
                ) : (
                  <div className="branch-chart-placeholder">No revenue data yet</div>
                )}
              </div>
            </div>

            {/* Membership + Peak Hours */}
            <div className="branch-dashboard-charts">
              <div className="branch-chart-card">
                <h3>Membership Overview</h3>
                <div className="branch-membership-overview">
                  <div className="branch-membership-stat">
                    <div className="branch-membership-value green">{branchDashData.active_memberships}</div>
                    <div className="branch-membership-label">Active</div>
                  </div>
                  <div className="branch-membership-stat">
                    <div className="branch-membership-value red">{branchDashData.expired_memberships}</div>
                    <div className="branch-membership-label">Expired</div>
                  </div>
                  <div className="branch-membership-stat">
                    <div className="branch-membership-value blue">&#8369;{Number(branchDashData.total_revenue || 0).toLocaleString()}</div>
                    <div className="branch-membership-label">Total Revenue</div>
                  </div>
                </div>
              </div>
              <div className="branch-chart-card">
                <h3>Peak Hours (Today)</h3>
                {branchDashData.peak_hours && branchDashData.peak_hours.length > 0 ? (
                  <ResponsiveContainer width="100%" height={220}>
                    <BarChart data={branchDashData.peak_hours}>
                      <CartesianGrid strokeDasharray="3 3" stroke="#f3f4f6" />
                      <XAxis dataKey="hour" tick={{ fontSize: 11 }} stroke="#9ca3af" />
                      <YAxis tick={{ fontSize: 12 }} stroke="#9ca3af" />
                      <Tooltip />
                      <Bar dataKey="visitors" fill="#7c3aed" radius={[4, 4, 0, 0]} />
                    </BarChart>
                  </ResponsiveContainer>
                ) : (
                  <div className="branch-chart-placeholder">No attendance data today</div>
                )}
              </div>
            </div>

            {/* Recent Members */}
            <div className="branch-recent-members">
              <h3>Recent Members</h3>
              {branchDashData.recent_members && branchDashData.recent_members.length > 0 ? (
                <div className="branch-members-list">
                  {branchDashData.recent_members.map((member) => (
                    <div key={member.id} className="branch-member-row">
                      <div className="branch-member-avatar">
                        {member.avatar_url ? (
                          <img src={member.avatar_url} alt="" />
                        ) : (
                          getInitials(member.name)
                        )}
                      </div>
                      <div className="branch-member-info">
                        <div className="name">{member.name}</div>
                        <div className="email">{member.email}</div>
                      </div>
                      {member.active_membership?.plan?.name && (
                        <span className="branch-member-plan">{member.active_membership.plan.name}</span>
                      )}
                    </div>
                  ))}
                </div>
              ) : (
                <div style={{ textAlign: 'center', padding: 20, color: '#9ca3af', fontSize: 13 }}>No members yet</div>
              )}
            </div>
          </>
        ) : (
          <div className="branch-dashboard-loading">
            <span>Failed to load branch data</span>
          </div>
        )}
      </motion.div>
    )
  }

  return (
    <motion.div
      className="branches-page"
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.4 }}
    >
      <div className="branches-toolbar">
        <div className="toolbar-right">
          <button className="add-branch-btn" onClick={() => setShowAddBranchModal(true)}>
            <Plus size={18} />
            <span>Add Branch</span>
          </button>
        </div>
      </div>

      <div className="branches-grid">
        {branchesList.map((branch) => (
          <div
            key={branch.id}
            className="branch-card clickable"
            onClick={(e) => handleCardClick(branch, e)}
            onMouseEnter={(e) => handleCardMouseEnter(branch, e)}
            onMouseMove={handleCardMouseMove}
            onMouseLeave={handleCardMouseLeave}
          >
            <div className="branch-header">
              <div className="branch-info">
                <h3>{branch.name}</h3>
                <span className={`branch-status ${branch.status.toLowerCase()}`}>{branch.status}</span>
              </div>
              <div style={{ position: 'relative' }}>
                <button className="action-btn" onClick={(e) => { e.stopPropagation(); setOpenMenuId(openMenuId === branch.id ? null : branch.id) }}>
                  <MoreVertical size={18} />
                </button>
                {openMenuId === branch.id && (
                  <div className="branch-action-menu">
                    <button className="branch-action-item view" onClick={() => handleViewBranch(branch)}>
                      <Eye size={14} /> View
                    </button>
                    <button className="branch-action-item" onClick={() => handleEditBranch(branch)}>
                      <Pencil size={14} /> Edit
                    </button>
                    <button className="branch-action-item delete" onClick={() => handleDeleteBranch(branch)}>
                      <Trash2 size={14} /> Delete
                    </button>
                  </div>
                )}
              </div>
            </div>
            <div className="branch-details">
              <div className="detail-row">
                <MapPin size={16} />
                <span>{branch.address || 'No address'}</span>
              </div>
              <div className="detail-row">
                <Phone size={16} />
                <span>{branch.manager ? (branch.manager.phone || 'N/A') : 'N/A'}</span>
              </div>
              {branch.manager && branch.manager.name && (
                <div className="detail-row">
                  <Users size={16} />
                  <span>Manager: {branch.manager.name}</span>
                </div>
              )}
              {!branch.manager && (
                <div className="detail-row">
                  <Users size={16} />
                  <span>Manager: Unassigned</span>
                </div>
              )}
            </div>
            <div className="branch-stats">
              <div className="stat">
                <Users size={16} />
                <span>{branch.members_count} Members</span>
              </div>
              <div className="stat">
                <Users size={16} />
                <span>{branch.staff_count} Staff</span>
              </div>
            </div>
          </div>
        ))}
      </div>

      {/* Hover Preview Tooltip */}
      {hoveredBranch && createPortal(
        <div
          className="branch-hover-preview"
          style={{ left: hoverPos.x, top: hoverPos.y }}
        >
          <div className="branch-preview-header">
            <div className="branch-preview-icon"><Building2 size={18} /></div>
            <div>
              <h4>{hoveredBranch.name}</h4>
              <span>{hoveredBranch.address || 'No address'}</span>
            </div>
          </div>
          <div className="branch-preview-stats">
            <div className="branch-preview-stat">
              <span className="stat-value">{hoveredBranch.members_count}</span>
              <span className="stat-label">Members</span>
            </div>
            <div className="branch-preview-stat">
              <span className="stat-value">{hoveredBranch.staff_count}</span>
              <span className="stat-label">Staff</span>
            </div>
            <div className="branch-preview-stat">
              <span className="stat-value">{hoveredBranch.manager?.name?.split(' ')[0] || 'None'}</span>
              <span className="stat-label">Manager</span>
            </div>
            <div className="branch-preview-stat">
              <span className="stat-value">{hoveredBranch.status}</span>
              <span className="stat-label">Status</span>
            </div>
          </div>
          <div className="branch-preview-footer">Click to view full dashboard</div>
        </div>,
        document.body
      )}

      {showAddBranchModal && (
        <div className="modal-overlay" onClick={() => setShowAddBranchModal(false)}>
          <div className="modal-container add-branch-modal" onClick={(e) => e.stopPropagation()}>
            <div className="modal-header-simple">
              <h2>Add New Branch</h2>
              <button className="close-modal-btn" onClick={() => setShowAddBranchModal(false)}>
                <X size={20} />
              </button>
            </div>

            <div className="modal-body-scroll">
              <div className="branch-form-sections">
                <div className="branch-section">
                  <div className="section-header-branch">
                    <div className="section-icon-circle-blue">
                      <Building2 size={18} />
                    </div>
                    <div>
                      <h3>Branch Identity</h3>
                      <p>Define the core details and management for this specific gym location.</p>
                    </div>
                  </div>

                  <div className="branch-section-fields">
                    <div className="form-row">
                      <div className="form-group">
                        <label>Branch Name</label>
                        <input
                          type="text"
                          placeholder="Branch Name"
                          value={newBranch.name}
                          onChange={(e) => setNewBranch({ ...newBranch, name: e.target.value })}
                        />
                      </div>
                      <div className="form-group">
                        <label>Address (Optional)</label>
                        <input
                          type="text"
                          placeholder="Street Address, City, State, ZIP"
                          value={newBranch.address}
                          onChange={(e) => setNewBranch({ ...newBranch, address: e.target.value })}
                        />
                      </div>
                    </div>

                    <div className="form-group">
                      <label>Assigned Manager</label>
                      <select
                        value={newBranch.manager}
                        onChange={(e) => setNewBranch({ ...newBranch, manager: e.target.value })}
                      >
                        <option value="">Select a branch manager</option>
                        {apiManagers.map(m => (
                          <option key={m.id} value={m.id}>{m.name}</option>
                        ))}
                      </select>
                    </div>
                  </div>
                </div>

                <div className="branch-section">
                  <div className="section-header-branch">
                    <div className="section-icon-circle-blue">
                      <Users size={18} />
                    </div>
                    <div>
                      <h3>Capacity & Logistics</h3>
                      <p>Set the operational limits and gym category for branch management.</p>
                    </div>
                  </div>

                  <div className="branch-section-fields">
                    <div className="capacity-logistics-row">
                      <div className="capacity-field">
                        <label>Maximum Member Capacity</label>
                        <select
                          value={newBranch.capacity}
                          onChange={(e) => setNewBranch({ ...newBranch, capacity: e.target.value })}
                        >
                          <option value="500">500</option>
                          <option value="1000">1000</option>
                          <option value="1500">1500</option>
                          <option value="2000">2000</option>
                        </select>
                      </div>
                      <div className="gym-type-field">
                        <label>Gym Type</label>
                        <div className="gym-type-toggle">
                          <button
                            type="button"
                            className={`gym-type-btn ${newBranch.gymType === 'full' ? 'active' : ''}`}
                            onClick={() => setNewBranch({ ...newBranch, gymType: 'full' })}
                          >
                            Full Gym
                          </button>
                          <button
                            type="button"
                            className={`gym-type-btn ${newBranch.gymType === 'studio' ? 'active' : ''}`}
                            onClick={() => setNewBranch({ ...newBranch, gymType: 'studio' })}
                          >
                            Studio
                          </button>
                        </div>
                      </div>
                    </div>
                  </div>
                </div>
              </div>
            </div>

            <div className="modal-footer">
              <button className="cancel-btn" onClick={() => setShowAddBranchModal(false)}>Close</button>
              <button className="submit-btn" onClick={handleCreateBranch} disabled={saving}>{saving ? 'Creating...' : 'Create Branch'}</button>
            </div>
          </div>
        </div>
      )}
      {showEditBranchModal && (
        <div className="modal-overlay" onClick={() => setShowEditBranchModal(false)}>
          <div className="modal-container add-branch-modal" onClick={(e) => e.stopPropagation()}>
            <div className="modal-header-simple">
              <h2>Edit Branch</h2>
              <button className="close-modal-btn" onClick={() => setShowEditBranchModal(false)}>
                <X size={20} />
              </button>
            </div>
            <div className="modal-body-scroll">
              <div className="branch-form-sections">
                <div className="branch-section">
                  <div className="branch-section-fields">
                    <div className="form-row">
                      <div className="form-group">
                        <label>Branch Name</label>
                        <input type="text" value={editBranch.name} onChange={(e) => setEditBranch({ ...editBranch, name: e.target.value })} />
                      </div>
                      <div className="form-group">
                        <label>Address</label>
                        <input type="text" value={editBranch.address} onChange={(e) => setEditBranch({ ...editBranch, address: e.target.value })} />
                      </div>
                    </div>
                    <div className="form-group">
                      <label>Assigned Manager</label>
                      <select value={editBranch.manager} onChange={(e) => setEditBranch({ ...editBranch, manager: e.target.value })}>
                        <option value="">Select a branch manager</option>
                        {apiManagers.map(m => (<option key={m.id} value={m.id}>{m.name}</option>))}
                      </select>
                    </div>
                  </div>
                </div>
              </div>
            </div>
            <div className="modal-footer">
              <button className="cancel-btn" onClick={() => setShowEditBranchModal(false)}>Cancel</button>
              <button className="submit-btn" onClick={handleSaveEditBranch} disabled={saving}>{saving ? 'Saving...' : 'Save Changes'}</button>
            </div>
          </div>
        </div>
      )}
    </motion.div>
  )
}

export default AdminBranches
