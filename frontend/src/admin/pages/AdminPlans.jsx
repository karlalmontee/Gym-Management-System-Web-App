import { useState, useEffect, useCallback } from 'react'
import { createPortal } from 'react-dom'
import { Plus, MoreVertical, Check, X, Info, DollarSign, Settings, CheckCircle, AlertCircle, Pencil, Trash2 } from 'lucide-react'
import { motion } from 'framer-motion'
import adminApi from '../../api/adminApi'
import { useAuth } from '../../context/AuthContext'
import './AdminPlans.css'

const STATIC_PLANS = []

function durationLabel(days) {
  if (!days) return ''
  if (days === 1) return '1 Day'
  if (days <= 31) return '1 Month'
  if (days <= 92) return '3 Months'
  if (days <= 183) return '6 Months'
  return '1 Year'
}

const PLAN_TYPE_DAYS = {
  daily: 1,
  monthly: 30,
  quarterly: 90,
  'semi-annual': 180,
  annual: 365,
}

function normalizePlan(p) {
  return {
    id: p.id,
    name: p.name,
    duration: durationLabel(p.duration_in_days),
    duration_in_days: p.duration_in_days,
    price: parseFloat(p.price),
    priceLabel: `/${durationLabel(p.duration_in_days).toLowerCase()}`,
    description: p.description ?? '',
    memberships_count: p.memberships_count ?? 0,
    features: p.features ?? [],
    plan_type: p.plan_type ?? 'monthly',
    branch_id: p.branch_id ?? null,
    branch: p.branch ?? null,
    popular: false,
  }
}

function AdminPlans() {
  const { token, backendOnline } = useAuth()
  const [plans, setPlans] = useState(null)
  const [isLive, setIsLive] = useState(false)
  const [pageLoading, setPageLoading] = useState(true)
  const [saving, setSaving] = useState(false)
  const [showAddPlanModal, setShowAddPlanModal] = useState(false)
  const [showSuccessModal, setShowSuccessModal] = useState(false)
  const [showErrorModal, setShowErrorModal] = useState(false)
  const [openMenuId, setOpenMenuId] = useState(null)
  const [showEditPlanModal, setShowEditPlanModal] = useState(false)
  const [editPlanData, setEditPlanData] = useState({ id: null, name: '', description: '', price: '', duration_in_days: '30' })
  const [showDeleteModal, setShowDeleteModal] = useState(false)
  const [deletePlanTarget, setDeletePlanTarget] = useState(null)
  const [autoRenew, setAutoRenew] = useState(true)
  const [publicVisibility, setPublicVisibility] = useState(true)
  const [featuredPlan, setFeaturedPlan] = useState(true)
  const [activeMembers, setActiveMembers] = useState(true)
  const [selectedAccess, setSelectedAccess] = useState([])
  const toggleAccess = (id) => {
    setSelectedAccess(prev => prev.includes(id) ? prev.filter(a => a !== id) : [...prev, id])
  }
  const accessOptions = [
    { id: 'gym', name: 'Full gym access', desc: 'Access to all gym zones and equipment.' },
    { id: 'locker', name: 'Locker room', desc: 'Secure storage for your belongings.' },
    { id: 'group', name: 'Unlimited group classes', desc: 'Join any scheduled group class.' },
    { id: 'pt', name: '4 PT sessions/month', desc: 'Personal one-on-one trainer sessions.' },
    { id: 'sauna', name: 'Sauna & spa', desc: 'Access to sauna and spa facilities.' },
    { id: 'multi', name: 'Multi-branch access', desc: 'Work out at any GymFlow branch.' },
    { id: 'shower', name: 'Shower facilities', desc: 'Clean and well-maintained showers.' },
  ]
  const [apiBranches, setApiBranches] = useState([])
  const [newPlan, setNewPlan] = useState({
    name: '', description: '', planType: 'monthly', branchId: '',
    price: '', duration_in_days: '30', billingCycle: 'Every 1st of the month',
    gracePeriod: '3', lateFee: '15.00',
    features: ['Full gym access', 'Locker room', 'Unlimited group classes', '4 PT sessions/month', 'Sauna & spa', 'Multi-branch access', 'Shower facilities']
  })

  const fetchPlans = useCallback(async () => {
    if (!token) {
      setPlans(STATIC_PLANS)
      setPageLoading(false)
      return
    }
    try {
      const res = await adminApi.getPlans()
      if (res.success) {
        setPlans(res.data.map(normalizePlan))
        setIsLive(true)
      } else {
        setPlans(STATIC_PLANS)
      }
    } catch {
      setPlans(STATIC_PLANS)
      setIsLive(false)
    } finally {
      setPageLoading(false)
    }
  }, [token, backendOnline])

  useEffect(() => { fetchPlans() }, [fetchPlans])

  useEffect(() => {
    if (!token) return
    adminApi.getBranches().then(res => {
      if (res.success) setApiBranches(res.data ?? [])
    }).catch(() => {})
  }, [token])

  const handleCreatePlan = async () => {
    if (!isLive) { setShowAddPlanModal(false); return }
    setSaving(true)
    try {
      await adminApi.createPlan({
        name: newPlan.name,
        price: parseFloat(newPlan.price),
        duration_in_days: parseInt(newPlan.duration_in_days),
        description: newPlan.description,
        features: accessOptions.filter(a => selectedAccess.includes(a.id)).map(a => a.name),
        plan_type: newPlan.planType || 'monthly',
        branch_id: newPlan.branchId || null,
      })
      setShowAddPlanModal(false)
      setShowSuccessModal(true)
      await fetchPlans()
    } catch (err) {
      setShowErrorModal(true)
    } finally { setSaving(false) }
  }

  const handleDeletePlan = (plan) => {
    if (!isLive) return
    setOpenMenuId(null)
    setDeletePlanTarget(plan)
    setShowDeleteModal(true)
  }

  const confirmDeletePlan = async () => {
    if (!deletePlanTarget) return
    try {
      await adminApi.deletePlan(deletePlanTarget.id)
      await fetchPlans()
    } catch (err) {
      alert(err.response?.data?.message ?? 'Failed to delete plan.')
    } finally {
      setShowDeleteModal(false)
      setDeletePlanTarget(null)
    }
  }

  const [editAutoRenew, setEditAutoRenew] = useState(true)
  const [editPublicVisibility, setEditPublicVisibility] = useState(true)
  const [editFeaturedPlan, setEditFeaturedPlan] = useState(false)
  const [editSelectedAccess, setEditSelectedAccess] = useState([])
  const toggleEditAccess = (id) => {
    setEditSelectedAccess(prev => prev.includes(id) ? prev.filter(a => a !== id) : [...prev, id])
  }

  const handleEditPlan = (plan) => {
    setOpenMenuId(null)
    setEditPlanData({
      id: plan.id,
      name: plan.name,
      description: plan.description,
      price: String(plan.price),
      duration_in_days: String(plan.duration_in_days || 30),
      planType: plan.plan_type || 'monthly',
      branchId: plan.branch_id ? String(plan.branch_id) : '',
    })
    setEditSelectedAccess(
      plan.features && plan.features.length > 0
        ? accessOptions.filter(opt => plan.features.some(f => f.toLowerCase() === opt.name.toLowerCase())).map(o => o.id)
        : []
    )
    setEditFeaturedPlan(plan.popular || false)
    setShowEditPlanModal(true)
  }

  const handleSaveEditPlan = async () => {
    if (!isLive) { setShowEditPlanModal(false); return }
    setSaving(true)
    try {
      await adminApi.updatePlan(editPlanData.id, {
        name: editPlanData.name,
        price: parseFloat(editPlanData.price),
        duration_in_days: parseInt(editPlanData.duration_in_days),
        description: editPlanData.description,
        features: accessOptions.filter(a => editSelectedAccess.includes(a.id)).map(a => a.name),
        plan_type: editPlanData.planType || 'monthly',
        branch_id: editPlanData.branchId || null,
      })
      setShowEditPlanModal(false)
      await fetchPlans()
    } catch (err) {
      alert(err.response?.data?.message ?? 'Failed to update plan.')
    } finally { setSaving(false) }
  }

  const plansList = plans ?? []

  if (pageLoading) {
    return (
      <motion.div className="plans-page" initial={{ opacity: 0 }} animate={{ opacity: 1 }}>
        <div className="plans-toolbar">
          <div style={{ width: 140, height: 38, background: '#e5e7eb', borderRadius: 8 }} />
        </div>
        <div className="plans-grid" style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(280px, 1fr))', gap: 20, padding: '20px 0' }}>
          {[1,2,3,4,5].map(i => (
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
      <div className="plans-toolbar">
        <button className="add-plan-btn" onClick={() => { setSelectedAccess([]); setNewPlan({ name: '', description: '', planType: 'monthly', branchId: '', price: '', duration_in_days: '30', billingCycle: 'Every 1st of the month', gracePeriod: '3', lateFee: '15.00', features: [] }); setShowAddPlanModal(true); }}>
          <Plus size={18} />
          <span>Create Plan</span>
        </button>
      </div>

      {showAddPlanModal && (
        <div className="modal-overlay" onClick={() => setShowAddPlanModal(false)}>
          <div className="modal-container create-plan-modal" onClick={(e) => e.stopPropagation()}>
            <div className="modal-header-simple">
              <h2>Add New Membership Plan</h2>
              <button className="close-modal-btn" onClick={() => setShowAddPlanModal(false)}>
                <X size={20} />
              </button>
            </div>
            
            <div className="modal-body-scroll">
              <div className="create-plan-layout">
                <div className="create-plan-form">
                  <div className="cp-section">
                    <div className="cp-section-header">
                      <div className="cp-section-icon blue">
                        <Info size={16} />
                      </div>
                      <div>
                        <h3>Basic Information</h3>
                        <p>Define the core plan details and its availability across your gym branches.</p>
                      </div>
                    </div>

                    <div className="form-row">
                      <div className="form-group">
                        <label>Plan Name</label>
                        <input 
                          type="text" 
                          placeholder="e.g. Platinum All-Access"
                          value={newPlan.name}
                          onChange={(e) => setNewPlan({...newPlan, name: e.target.value})}
                        />
                      </div>
                      <div className="form-group">
                        <label>Description</label>
                        <input 
                          type="text" 
                          placeholder="Describe the benefits and hig..."
                          value={newPlan.description}
                          onChange={(e) => setNewPlan({...newPlan, description: e.target.value})}
                        />
                      </div>
                    </div>

                    <div className="form-row">
                      <div className="form-group">
                        <label>Plan Type</label>
                        <select 
                          value={newPlan.planType}
                          onChange={(e) => {
                            const type = e.target.value
                            setNewPlan({...newPlan, planType: type, duration_in_days: String(PLAN_TYPE_DAYS[type] || 30)})
                          }}
                        >
                          <option value="daily">Daily Pass</option>
                          <option value="monthly">Monthly Subscription</option>
                          <option value="quarterly">Quarterly</option>
                          <option value="semi-annual">Semi-Annual</option>
                          <option value="annual">Annual</option>
                        </select>
                      </div>
                      <div className="form-group">
                        <label>Branch Availability</label>
                        <select 
                          value={newPlan.branchId}
                          onChange={(e) => setNewPlan({...newPlan, branchId: e.target.value})}
                        >
                          <option value="">All Branches</option>
                          {apiBranches.map(b => (
                            <option key={b.id} value={b.id}>{b.name}</option>
                          ))}
                        </select>
                      </div>
                    </div>
                  </div>

                  <div className="cp-section">
                    <div className="cp-section-header">
                      <div className="cp-section-icon blue">
                        <DollarSign size={16} />
                      </div>
                      <div>
                        <h3>Pricing & Billing</h3>
                        <p>Set the subscription costs, billing cycles, and automated payment rules.</p>
                      </div>
                    </div>

                    <div className="form-row">
                      <div className="form-group">
                        <label>Monthly Price (₱)</label>
                        <input 
                          type="text" 
                          placeholder="₱ 0.00"
                          value={newPlan.price}
                          onChange={(e) => setNewPlan({...newPlan, price: e.target.value})}
                        />
                      </div>
                      <div className="form-group">
                        <label>Billing Cycle</label>
                        <select 
                          value={newPlan.billingCycle}
                          onChange={(e) => setNewPlan({...newPlan, billingCycle: e.target.value})}
                        >
                          <option value="Every 1st of the month">Every 1st of the month</option>
                          <option value="Every 15th of the month">Every 15th of the month</option>
                          <option value="On signup date">On signup date</option>
                        </select>
                      </div>
                    </div>

                    <div className="cp-auto-renew">
                      <div className="cp-auto-renew-text">
                        <h4>Auto-Renew Subscription</h4>
                        <p>Automatically charge the payment method on file</p>
                      </div>
                      <label className="cp-toggle">
                        <input type="checkbox" checked={autoRenew} onChange={(e) => setAutoRenew(e.target.checked)} />
                        <span className="cp-toggle-slider"></span>
                      </label>
                    </div>

                    <div className="form-row">
                      <div className="form-group">
                        <label>Grace Period (Days)</label>
                        <input 
                          type="text" 
                          value={newPlan.gracePeriod}
                          onChange={(e) => setNewPlan({...newPlan, gracePeriod: e.target.value})}
                        />
                      </div>
                      <div className="form-group">
                        <label>Late Fee (₱)</label>
                        <input 
                          type="text" 
                          value={newPlan.lateFee}
                          onChange={(e) => setNewPlan({...newPlan, lateFee: e.target.value})}
                        />
                      </div>
                    </div>
                  </div>

                  <div className="cp-section">
                    <div className="cp-section-header">
                      <div className="cp-section-icon blue">
                        <CheckCircle size={16} />
                      </div>
                      <div>
                        <h3>Facility Access</h3>
                        <p>Control the level of facility usage and additional benefits included in this plan.</p>
                      </div>
                    </div>

                    <p className="cp-access-label">Access Type <em>(Select all that apply.)</em></p>
                    <div className="cp-access-grid">
                      {accessOptions.map((opt) => (
                        <div 
                          key={opt.id} 
                          className={`cp-access-card ${selectedAccess.includes(opt.id) ? 'selected' : ''}`}
                          onClick={() => toggleAccess(opt.id)}
                        >
                          <div className={`cp-access-check ${selectedAccess.includes(opt.id) ? 'checked' : ''}`}>
                            {selectedAccess.includes(opt.id) && <Check size={12} />}
                          </div>
                          <div className="cp-access-info">
                            <span className="cp-access-name">{opt.name}</span>
                            <span className="cp-access-desc">{opt.desc}</span>
                          </div>
                        </div>
                      ))}
                    </div>
                  </div>

                  <div className="cp-section">
                    <div className="cp-section-header">
                      <div className="cp-section-icon blue">
                        <Settings size={16} />
                      </div>
                      <div>
                        <h3>Plan Settings</h3>
                        <p>Manage the public visibility and visual presentation of this plan in the member app.</p>
                      </div>
                    </div>

                    <div className="cp-setting-row">
                      <div className="cp-setting-text">
                        <h4>Public Visibility</h4>
                        <p>Show on public member app</p>
                      </div>
                      <label className="cp-toggle">
                        <input type="checkbox" checked={publicVisibility} onChange={(e) => setPublicVisibility(e.target.checked)} />
                        <span className="cp-toggle-slider"></span>
                      </label>
                    </div>

                    <div className="cp-setting-row">
                      <div className="cp-setting-text">
                        <h4>Featured Plan</h4>
                        <p>Highlight with a 'Most Popular' tag</p>
                      </div>
                      <label className="cp-toggle">
                        <input type="checkbox" checked={featuredPlan} onChange={(e) => setFeaturedPlan(e.target.checked)} />
                        <span className="cp-toggle-slider"></span>
                      </label>
                    </div>

                    <div className="cp-setting-row">
                      <div className="cp-setting-text">
                        <h4>Active members</h4>
                        <p>Shows members currently subscribed to this plan.</p>
                      </div>
                      <label className="cp-toggle">
                        <input type="checkbox" checked={activeMembers} onChange={(e) => setActiveMembers(e.target.checked)} />
                        <span className="cp-toggle-slider"></span>
                      </label>
                    </div>
                  </div>
                </div>

                <div className="plan-preview">
                  {featuredPlan && <span className="preview-popular-badge">Most Popular</span>}
                  <h4 className="preview-plan-name">{newPlan.name || 'Plan Name'}</h4>
                  <p className="preview-description">{newPlan.description || 'Description'}</p>
                  <div className="preview-price">
                    <span className="price-value">₱{newPlan.price || '0'}</span>
                    <span className="price-period">/1 month</span>
                  </div>
                  <p className="preview-desc">{newPlan.description || 'Best value plan'}</p>
                  <div className="preview-features">
                    {accessOptions.filter(a => selectedAccess.includes(a.id)).map((feature, index) => (
                      <div key={index} className="preview-feature">
                        <Check size={16} className="feature-check-icon" />
                        <span>{feature.name}</span>
                      </div>
                    ))}
                  </div>
                  <p className="preview-members">418 active members</p>
                  <button className="live-preview-btn">LIVE PREVIEW</button>
                </div>
              </div>
            </div>

            <div className="modal-footer">
              <button className="cancel-btn" onClick={() => setShowAddPlanModal(false)}>Cancel</button>
              <button className="submit-btn" onClick={handleCreatePlan} disabled={saving}>{saving ? 'Creating...' : 'Create Membership Plan'}</button>
            </div>
          </div>
        </div>
      )}

      {showSuccessModal && (
        <div className="modal-overlay" onClick={() => setShowSuccessModal(false)}>
          <div className="modal-container plan-result-modal" onClick={(e) => e.stopPropagation()}>
            <div className="plan-result-content">
              <div className="plan-result-icon success">
                <Check size={28} />
              </div>
              <h3>Success!</h3>
              <p>The new membership plan has been successfully created and is now active across all branches.</p>
              <button className="plan-result-primary-btn" onClick={() => setShowSuccessModal(false)}>View Details</button>
              <button className="plan-result-secondary-btn" onClick={() => setShowSuccessModal(false)}>Close</button>
            </div>
          </div>
        </div>
      )}

      {showErrorModal && (
        <div className="modal-overlay" onClick={() => setShowErrorModal(false)}>
          <div className="modal-container plan-result-modal" onClick={(e) => e.stopPropagation()}>
            <div className="plan-result-content">
              <div className="plan-result-icon error">
                <X size={28} />
              </div>
              <h3>Something Went Wrong</h3>
              <p>We couldn't process your request. Please check your connection and try again.</p>
              <button className="plan-result-primary-btn" onClick={() => { setShowErrorModal(false); setShowAddPlanModal(true); }}>Try Again</button>
              <button className="plan-result-secondary-btn" onClick={() => setShowErrorModal(false)}>Close</button>
            </div>
          </div>
        </div>
      )}

      <div className="plans-grid">
        {plansList.map((plan) => (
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
                    <button className="plan-action-item" onClick={() => handleEditPlan(plan)}>
                      <Pencil size={14} /> Edit
                    </button>
                    <button className="plan-action-item delete" onClick={() => handleDeletePlan(plan)}>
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
              <span className="active-members">{plan.memberships_count} active members</span>
            </div>
          </div>
        ))}
      </div>
      {showEditPlanModal && (
        <div className="modal-overlay" onClick={() => setShowEditPlanModal(false)}>
          <div className="modal-container create-plan-modal" onClick={(e) => e.stopPropagation()}>
            <div className="modal-header-simple">
              <h2>Edit Membership Plan</h2>
              <button className="close-modal-btn" onClick={() => setShowEditPlanModal(false)}>
                <X size={20} />
              </button>
            </div>
            <div className="modal-body-scroll">
              <div className="create-plan-layout">
                <div className="create-plan-form">
                  <div className="cp-section">
                    <div className="cp-section-header">
                      <div className="cp-section-icon blue">
                        <Info size={16} />
                      </div>
                      <div>
                        <h3>Basic Information</h3>
                        <p>Update the core plan details.</p>
                      </div>
                    </div>
                    <div className="form-row">
                      <div className="form-group">
                        <label>Plan Name</label>
                        <input type="text" value={editPlanData.name} onChange={(e) => setEditPlanData({...editPlanData, name: e.target.value})} />
                      </div>
                      <div className="form-group">
                        <label>Description</label>
                        <input type="text" value={editPlanData.description} onChange={(e) => setEditPlanData({...editPlanData, description: e.target.value})} />
                      </div>
                    </div>
                    <div className="form-row">
                      <div className="form-group">
                        <label>Plan Type</label>
                        <select value={editPlanData.planType || 'monthly'} onChange={(e) => { const type = e.target.value; setEditPlanData({...editPlanData, planType: type, duration_in_days: String(PLAN_TYPE_DAYS[type] || 30)}) }}>
                          <option value="daily">Daily Pass</option>
                          <option value="monthly">Monthly Subscription</option>
                          <option value="quarterly">Quarterly</option>
                          <option value="semi-annual">Semi-Annual</option>
                          <option value="annual">Annual</option>
                        </select>
                      </div>
                      <div className="form-group">
                        <label>Branch Availability</label>
                        <select value={editPlanData.branchId || ''} onChange={(e) => setEditPlanData({...editPlanData, branchId: e.target.value})}>
                          <option value="">All Branches</option>
                          {apiBranches.map(b => (
                            <option key={b.id} value={b.id}>{b.name}</option>
                          ))}
                        </select>
                      </div>
                    </div>
                  </div>

                  <div className="cp-section">
                    <div className="cp-section-header">
                      <div className="cp-section-icon blue">
                        <DollarSign size={16} />
                      </div>
                      <div>
                        <h3>Pricing & Billing</h3>
                        <p>Update the subscription costs and duration.</p>
                      </div>
                    </div>
                    <div className="form-row">
                      <div className="form-group">
                        <label>Price (₱)</label>
                        <input type="text" value={editPlanData.price} onChange={(e) => setEditPlanData({...editPlanData, price: e.target.value})} />
                      </div>
                      <div className="form-group">
                        <label>Duration (days)</label>
                        <input type="number" value={editPlanData.duration_in_days} onChange={(e) => setEditPlanData({...editPlanData, duration_in_days: e.target.value})} />
                      </div>
                    </div>
                    <div className="cp-auto-renew">
                      <div className="cp-auto-renew-text">
                        <h4>Auto-Renew Subscription</h4>
                        <p>Automatically charge the payment method on file</p>
                      </div>
                      <label className="cp-toggle">
                        <input type="checkbox" checked={editAutoRenew} onChange={(e) => setEditAutoRenew(e.target.checked)} />
                        <span className="cp-toggle-slider"></span>
                      </label>
                    </div>
                  </div>

                  <div className="cp-section">
                    <div className="cp-section-header">
                      <div className="cp-section-icon blue">
                        <CheckCircle size={16} />
                      </div>
                      <div>
                        <h3>Facility Access</h3>
                        <p>Control the level of facility usage and additional benefits included in this plan.</p>
                      </div>
                    </div>
                    <p className="cp-access-label">Access Type <em>(Select all that apply.)</em></p>
                    <div className="cp-access-grid">
                      {accessOptions.map((opt) => (
                        <div 
                          key={opt.id} 
                          className={`cp-access-card ${editSelectedAccess.includes(opt.id) ? 'selected' : ''}`}
                          onClick={() => toggleEditAccess(opt.id)}
                        >
                          <div className={`cp-access-check ${editSelectedAccess.includes(opt.id) ? 'checked' : ''}`}>
                            {editSelectedAccess.includes(opt.id) && <Check size={12} />}
                          </div>
                          <div className="cp-access-info">
                            <span className="cp-access-name">{opt.name}</span>
                            <span className="cp-access-desc">{opt.desc}</span>
                          </div>
                        </div>
                      ))}
                    </div>
                  </div>

                  <div className="cp-section">
                    <div className="cp-section-header">
                      <div className="cp-section-icon blue">
                        <Settings size={16} />
                      </div>
                      <div>
                        <h3>Plan Settings</h3>
                        <p>Manage the public visibility and visual presentation of this plan.</p>
                      </div>
                    </div>
                    <div className="cp-setting-row">
                      <div className="cp-setting-text">
                        <h4>Public Visibility</h4>
                        <p>Show on public member app</p>
                      </div>
                      <label className="cp-toggle">
                        <input type="checkbox" checked={editPublicVisibility} onChange={(e) => setEditPublicVisibility(e.target.checked)} />
                        <span className="cp-toggle-slider"></span>
                      </label>
                    </div>
                    <div className="cp-setting-row">
                      <div className="cp-setting-text">
                        <h4>Featured Plan</h4>
                        <p>Highlight with a 'Most Popular' tag</p>
                      </div>
                      <label className="cp-toggle">
                        <input type="checkbox" checked={editFeaturedPlan} onChange={(e) => setEditFeaturedPlan(e.target.checked)} />
                        <span className="cp-toggle-slider"></span>
                      </label>
                    </div>
                  </div>
                </div>

                <div className="plan-preview">
                  {editFeaturedPlan && <span className="preview-popular-badge">Most Popular</span>}
                  <h4 className="preview-plan-name">{editPlanData.name || 'Plan Name'}</h4>
                  <p className="preview-description">{editPlanData.description || 'Description'}</p>
                  <div className="preview-price">
                    <span className="price-value">₱{editPlanData.price || '0'}</span>
                    <span className="price-period">/{durationLabel(parseInt(editPlanData.duration_in_days) || 30).toLowerCase()}</span>
                  </div>
                  <div className="preview-features">
                    {accessOptions.filter(a => editSelectedAccess.includes(a.id)).map((feature, index) => (
                      <div key={index} className="preview-feature">
                        <Check size={16} className="feature-check-icon" />
                        <span>{feature.name}</span>
                      </div>
                    ))}
                  </div>
                </div>
              </div>
            </div>
            <div className="modal-footer">
              <button className="cancel-btn" onClick={() => setShowEditPlanModal(false)}>Cancel</button>
              <button className="submit-btn" onClick={handleSaveEditPlan} disabled={saving}>{saving ? 'Saving...' : 'Save Changes'}</button>
            </div>
          </div>
        </div>
      )}

      {showDeleteModal && deletePlanTarget && createPortal(
        <div className="modal-overlay" onClick={() => setShowDeleteModal(false)}>
          <div className="modal-container plan-result-modal" onClick={(e) => e.stopPropagation()}>
            <div className="plan-result-content">
              <div className="plan-result-icon error">
                <Trash2 size={28} />
              </div>
              <h3>Delete Plan</h3>
              <p>Are you sure you want to delete <strong>{deletePlanTarget.name}</strong>? This action cannot be undone.</p>
              <div style={{ display: 'flex', gap: 12, justifyContent: 'center', alignItems: 'center', marginTop: 8 }}>
                <button className="cancel-btn" style={{ padding: '10px 28px', fontSize: 14, margin: 0 }} onClick={() => { setShowDeleteModal(false); setDeletePlanTarget(null) }}>Cancel</button>
                <button style={{ padding: '10px 28px', fontSize: 14, fontWeight: 600, background: '#dc2626', color: 'white', border: 'none', borderRadius: 8, cursor: 'pointer', margin: 0 }} onClick={confirmDeletePlan}>Delete</button>
              </div>
            </div>
          </div>
        </div>
      , document.body)}
    </motion.div>
  )
}

export default AdminPlans
