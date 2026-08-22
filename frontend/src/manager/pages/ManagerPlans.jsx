import { useState, useEffect, useCallback } from 'react'
import { Check, X, Clock, CheckCircle, XCircle, MoreVertical, Pencil, Trash2 } from 'lucide-react'
import { motion } from 'framer-motion'
import { useAuth } from '../../context/AuthContext'
import managerApi from '../../api/managerApi'
import staffApi from '../../api/staffApi'
import '../../staff/pages/StaffPlans.css'

const STATIC_PLANS = []

function durationLabel(days) {
  if (!days) return ''
  if (days === 1) return '1 Day'
  if (days <= 31) return '1 Month'
  if (days <= 92) return '3 Months'
  if (days <= 183) return '6 Months'
  return '1 Year'
}

function normalizePlan(p) {
  return {
    id: p.id,
    name: p.name,
    duration: durationLabel(p.duration_in_days),
    duration_in_days: p.duration_in_days,
    price: parseFloat(p.price) || 0,
    priceLabel: `/${durationLabel(p.duration_in_days).toLowerCase()}`,
    description: p.description || '',
    members: p.memberships_count ?? p.members_count ?? 0,
    features: p.features ?? [],
    plan_type: p.plan_type ?? 'monthly',
    branch_id: p.branch_id ?? null,
    branch: p.branch ?? null,
    popular: false,
    approval_status: p.approval_status ?? 'approved',
    creator: p.creator ?? null,
    created_at: p.created_at ?? '',
  }
}

function ManagerPlans() {
  const { token } = useAuth()
  const [activeTab, setActiveTab] = useState('Active Plans')
  const [plansData, setPlansData] = useState(null)
  const [pendingPlans, setPendingPlans] = useState([])
  const [pageLoading, setPageLoading] = useState(true)
  const [actionLoading, setActionLoading] = useState(null)

  const fetchPlans = useCallback(async () => {
    if (!token) { setPlansData(STATIC_PLANS); setPageLoading(false); return }
    try {
      const res = await managerApi.getPlans()
      if (res.success && Array.isArray(res.data) && res.data.length > 0) {
        setPlansData(res.data.map(normalizePlan))
      } else { setPlansData(STATIC_PLANS) }
    } catch { setPlansData(STATIC_PLANS) }
    finally { setPageLoading(false) }
  }, [token])

  const fetchPending = useCallback(async () => {
    if (!token) return
    try {
      const res = await staffApi.getPendingPlans()
      if (res.success) setPendingPlans((res.data || []).map(normalizePlan))
    } catch { /* ignore */ }
  }, [token])

  useEffect(() => { fetchPlans(); fetchPending() }, [fetchPlans, fetchPending])

  const handleApprove = async (id) => {
    setActionLoading(id)
    try {
      const res = await staffApi.approvePlan(id)
      if (res.success) {
        setPendingPlans(prev => prev.filter(p => p.id !== id))
        await fetchPlans()
      }
    } catch { /* ignore */ }
    finally { setActionLoading(null) }
  }

  const handleReject = async (id) => {
    setActionLoading(id)
    try {
      const res = await staffApi.rejectPlan(id)
      if (res.success) {
        setPendingPlans(prev => prev.filter(p => p.id !== id))
      }
    } catch { /* ignore */ }
    finally { setActionLoading(null) }
  }

  const plans = plansData ?? []

  const [openMenuId, setOpenMenuId] = useState(null)
  const [showEditModal, setShowEditModal] = useState(false)
  const [editData, setEditData] = useState({ id: null, name: '', description: '', price: '', duration_in_days: '30' })
  const [saving, setSaving] = useState(false)

  const handleEdit = (plan) => {
    setOpenMenuId(null)
    setEditData({ id: plan.id, name: plan.name, description: plan.description, price: String(plan.price), duration_in_days: String(plan.duration_in_days || 30) })
    setShowEditModal(true)
  }

  const handleSaveEdit = async () => {
    setSaving(true)
    try {
      await staffApi.updatePlan(editData.id, {
        name: editData.name,
        price: parseFloat(editData.price),
        duration_in_days: parseInt(editData.duration_in_days),
        description: editData.description,
      })
      setShowEditModal(false)
      await fetchPlans()
    } catch { /* ignore */ }
    finally { setSaving(false) }
  }

  const handleDelete = async (plan) => {
    setOpenMenuId(null)
    if (!window.confirm(`Are you sure you want to delete "${plan.name}"? This cannot be undone.`)) return
    try {
      await staffApi.deletePlan(plan.id)
      await fetchPlans()
    } catch { /* ignore */ }
  }

  if (pageLoading) {
    return (
      <motion.div className="plans-page" initial={{ opacity: 0 }} animate={{ opacity: 1 }}>
        <div className="plans-grid" style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(280px, 1fr))', gap: 20, padding: '20px 0' }}>
          {[1,2,3,4].map(i => (
            <div key={i} style={{ background: '#fff', borderRadius: 12, padding: 24, border: '1px solid #f3f4f6', minHeight: 260 }}>
              <div style={{ width: '50%', height: 16, background: '#e5e7eb', borderRadius: 6, marginBottom: 8 }} />
              <div style={{ width: '30%', height: 12, background: '#f3f4f6', borderRadius: 6, marginBottom: 20 }} />
              <div style={{ width: '40%', height: 28, background: '#e5e7eb', borderRadius: 6, marginBottom: 20 }} />
              {[1,2,3].map(j => (
                <div key={j} style={{ width: '70%', height: 10, background: '#f3f4f6', borderRadius: 6, marginBottom: 8 }} />
              ))}
            </div>
          ))}
        </div>
      </motion.div>
    )
  }

  return (
    <motion.div 
      className="plans-page"
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.4 }}
    >
      {/* Tabs */}
      <div style={{ display: 'flex', gap: 0, borderBottom: '2px solid #e5e7eb', marginBottom: 24 }}>
        {['Active Plans', 'Pending Approval'].map(tab => (
          <button
            key={tab}
            onClick={() => setActiveTab(tab)}
            style={{
              padding: '12px 24px',
              fontSize: 14,
              fontWeight: activeTab === tab ? 600 : 500,
              color: activeTab === tab ? '#2563eb' : '#6b7280',
              background: 'transparent',
              border: 'none',
              borderBottom: activeTab === tab ? '2px solid #2563eb' : '2px solid transparent',
              marginBottom: -2,
              cursor: 'pointer',
              display: 'flex',
              alignItems: 'center',
              gap: 8,
            }}
          >
            {tab}
            {tab === 'Pending Approval' && pendingPlans.length > 0 && (
              <span style={{ background: '#f59e0b', color: '#fff', borderRadius: '50%', width: 20, height: 20, display: 'inline-flex', alignItems: 'center', justifyContent: 'center', fontSize: 11, fontWeight: 700 }}>
                {pendingPlans.length}
              </span>
            )}
          </button>
        ))}
      </div>

      {/* Active Plans Tab */}
      {activeTab === 'Active Plans' && (
        <div className="plans-grid">
          {plans.length === 0 && (
            <div style={{ gridColumn: '1 / -1', textAlign: 'center', padding: '60px 20px', color: '#9ca3af' }}>
              <p style={{ fontSize: 16 }}>No plans available for your branch.</p>
            </div>
          )}
          {plans.map((plan) => (
            <div key={plan.id} className={`plan-card ${plan.popular ? 'popular' : ''}`}>
              {plan.popular && <span className="popular-badge">Most Popular</span>}
              <div className="plan-card-header">
                <div>
                  <h3 className="plan-name">{plan.name}</h3>
                  <span className="plan-duration">{plan.duration}</span>
                </div>
                <div style={{ position: 'relative' }}>
                  <button className="menu-btn" onClick={() => setOpenMenuId(openMenuId === plan.id ? null : plan.id)}>
                    <MoreVertical size={18} />
                  </button>
                  {openMenuId === plan.id && (
                    <div className="plan-action-menu">
                      <button className="plan-action-item" onClick={() => handleEdit(plan)}>
                        <Pencil size={14} /> Edit
                      </button>
                      <button className="plan-action-item delete" onClick={() => handleDelete(plan)}>
                        <Trash2 size={14} /> Delete
                      </button>
                    </div>
                  )}
                </div>
              </div>
              <div className="plan-pricing">
                <span className="price-amount">₱{plan.price}</span>
                <span className="price-period">{plan.priceLabel}</span>
              </div>
              <p className="plan-description">{plan.description}</p>
              <div className="plan-features">
                {plan.features.map((feature, index) => (
                  <div key={index} className="feature-row">
                    <Check size={16} className="feature-check" />
                    <span>{feature}</span>
                  </div>
                ))}
              </div>
              <div className="plan-footer">
                <span className="active-members">{plan.members} active members</span>
              </div>
            </div>
          ))}
        </div>
      )}

      {/* Pending Approval Tab */}
      {activeTab === 'Pending Approval' && (
        <div>
          {pendingPlans.length === 0 ? (
            <div style={{ textAlign: 'center', padding: '60px 20px', color: '#9ca3af' }}>
              <Clock size={40} style={{ margin: '0 auto 16px', opacity: 0.4 }} />
              <p style={{ fontSize: 16 }}>No plans pending approval.</p>
            </div>
          ) : (
            <div style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
              {pendingPlans.map((plan) => (
                <div key={plan.id} style={{ background: '#fff', border: '1px solid #e5e7eb', borderRadius: 12, padding: '20px 24px', display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 24 }}>
                  <div style={{ flex: 1, minWidth: 0 }}>
                    <div style={{ display: 'flex', alignItems: 'center', gap: 10, marginBottom: 4 }}>
                      <h4 style={{ margin: 0, fontSize: 16, fontWeight: 600, color: '#1a1a2e' }}>{plan.name}</h4>
                      <span style={{ background: '#fef3c7', color: '#92400e', padding: '2px 8px', borderRadius: 10, fontSize: 11, fontWeight: 600 }}>Pending</span>
                    </div>
                    <p style={{ margin: '4px 0 0', fontSize: 13, color: '#6b7280' }}>
                      ₱{plan.price.toLocaleString()} / {plan.duration} — {plan.description || 'No description'}
                    </p>
                    {plan.creator && (
                      <p style={{ margin: '4px 0 0', fontSize: 12, color: '#9ca3af' }}>
                        Created by {plan.creator.name} ({plan.creator.email})
                      </p>
                    )}
                  </div>
                  <div style={{ display: 'flex', gap: 8, flexShrink: 0 }}>
                    <button
                      onClick={() => handleApprove(plan.id)}
                      disabled={actionLoading === plan.id}
                      style={{ display: 'flex', alignItems: 'center', gap: 6, padding: '8px 16px', background: '#10b981', color: '#fff', border: 'none', borderRadius: 8, fontSize: 13, fontWeight: 600, cursor: 'pointer' }}
                    >
                      <CheckCircle size={16} /> Approve
                    </button>
                    <button
                      onClick={() => handleReject(plan.id)}
                      disabled={actionLoading === plan.id}
                      style={{ display: 'flex', alignItems: 'center', gap: 6, padding: '8px 16px', background: '#fee2e2', color: '#dc2626', border: 'none', borderRadius: 8, fontSize: 13, fontWeight: 600, cursor: 'pointer' }}
                    >
                      <XCircle size={16} /> Reject
                    </button>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      )}

      {/* Edit Plan Modal */}
      {showEditModal && (
        <div className="modal-overlay" onClick={() => setShowEditModal(false)}>
          <div className="modal-container" style={{ maxWidth: 500 }} onClick={(e) => e.stopPropagation()}>
            <div className="modal-header-simple">
              <h2>Edit Plan</h2>
              <button className="close-modal-btn" onClick={() => setShowEditModal(false)}>
                <X size={20} />
              </button>
            </div>
            <div className="modal-body-scroll" style={{ padding: '24px 32px' }}>
              <div className="form-group" style={{ marginBottom: 16 }}>
                <label>Plan Name</label>
                <input type="text" value={editData.name} onChange={(e) => setEditData({...editData, name: e.target.value})} />
              </div>
              <div className="form-group" style={{ marginBottom: 16 }}>
                <label>Description</label>
                <input type="text" value={editData.description} onChange={(e) => setEditData({...editData, description: e.target.value})} />
              </div>
              <div className="form-row">
                <div className="form-group">
                  <label>Price (₱)</label>
                  <input type="text" value={editData.price} onChange={(e) => setEditData({...editData, price: e.target.value})} />
                </div>
                <div className="form-group">
                  <label>Duration (days)</label>
                  <input type="number" value={editData.duration_in_days} onChange={(e) => setEditData({...editData, duration_in_days: e.target.value})} />
                </div>
              </div>
            </div>
            <div className="modal-footer">
              <button className="cancel-btn" onClick={() => setShowEditModal(false)}>Cancel</button>
              <button className="submit-btn" onClick={handleSaveEdit} disabled={saving}>{saving ? 'Saving...' : 'Save Changes'}</button>
            </div>
          </div>
        </div>
      )}
    </motion.div>
  )
}

export default ManagerPlans
