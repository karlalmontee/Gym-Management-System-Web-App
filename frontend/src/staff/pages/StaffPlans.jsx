import { useState, useEffect, useCallback } from 'react'
import { MoreVertical, Check, Plus, X, Info, DollarSign, Settings, CheckCircle, AlertCircle, Pencil, Trash2 } from 'lucide-react'
import { motion } from 'framer-motion'
import { useAuth } from '../../context/AuthContext'
import staffApi from '../../api/staffApi'
import './StaffPlans.css'

const STATIC_PLANS = []

const PLAN_TYPE_DAYS = {
  daily: 1,
  monthly: 30,
  quarterly: 90,
  'semi-annual': 180,
  annual: 365,
}

function durationLabel(days) {
  if (!days) return ''
  if (days === 1) return '1 Day'
  if (days <= 31) return '1 Month'
  if (days <= 92) return '3 Months'
  if (days <= 183) return '6 Months'
  return '1 Year'
}

function StaffPlans() {
  const { token } = useAuth()
  const [plansData, setPlansData] = useState(null)
  const [pageLoading, setPageLoading] = useState(true)
  const [showAddPlanModal, setShowAddPlanModal] = useState(false)
  const [showSuccessModal, setShowSuccessModal] = useState(false)
  const [showErrorModal, setShowErrorModal] = useState(false)
  const [openMenuId, setOpenMenuId] = useState(null)
  const [showEditPlanModal, setShowEditPlanModal] = useState(false)
  const [editPlanData, setEditPlanData] = useState({ id: null, name: '', description: '', price: '', duration_in_days: '30' })
  const [saving, setSaving] = useState(false)
  const [autoRenew, setAutoRenew] = useState(true)
  const [publicVisibility, setPublicVisibility] = useState(true)
  const [featuredPlan, setFeaturedPlan] = useState(true)
  const [activeMembers, setActiveMembers] = useState(true)
  const [selectedAccess, setSelectedAccess] = useState(['gym', 'locker', 'group', 'pt', 'sauna', 'multi', 'shower'])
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
    name: '',
    description: '',
    planType: 'monthly',
    branchId: '',
    price: '',
    duration_in_days: '30',
    billingCycle: 'Every 1st of the month',
    gracePeriod: '3',
    lateFee: '15.00',
    features: ['Full gym access', 'Locker room', 'Unlimited group classes', '4 PT sessions/month', 'Sauna & spa', 'Multi-branch access', 'Shower facilities']
  })
  const fetchPlans = useCallback(async () => {
    if (!token) { setPlansData(STATIC_PLANS); setPageLoading(false); return }
    try {
      const res = await staffApi.getPlans()
      if (res.success && Array.isArray(res.data) && res.data.length > 0) {
        setPlansData(res.data.map(p => ({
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
        })))
      } else { setPlansData(STATIC_PLANS) }
    } catch { setPlansData(STATIC_PLANS) }
    finally { setPageLoading(false) }
  }, [token])

  useEffect(() => { fetchPlans() }, [fetchPlans])

  // Branch fetching removed - staff plans are auto-assigned to staff's branch by the backend

  const plans = plansData ?? []

  return (
    <motion.div 
      className="plans-page"
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.4 }}
    >
      <div className="plans-toolbar">
        <button className="add-plan-btn" onClick={() => setShowAddPlanModal(true)}>
          <Plus size={18} />
          <span>Create Plan</span>
        </button>
      </div>

      <div className="plans-grid">
        {plans.map((plan) => (
          <div key={plan.id} className={`plan-card ${plan.popular ? 'popular' : ''}`}>
            {plan.approval_status === 'pending' && <span className="popular-badge" style={{ background: '#f59e0b', color: '#fff' }}>Pending Approval</span>}
            {plan.approval_status === 'rejected' && <span className="popular-badge" style={{ background: '#dc2626', color: '#fff' }}>Rejected</span>}
            {plan.popular && plan.approval_status === 'approved' && <span className="popular-badge">Most Popular</span>}
            <div className="plan-card-header">
              <div>
                <h3 className="plan-name">{plan.name}</h3>
                <span className="plan-duration">{plan.duration}</span>
              </div>
              <div style={{ position: 'relative' }}>
                {plan.approval_status === 'pending' && (
                  <>
                    <button className="menu-btn" onClick={() => setOpenMenuId(openMenuId === plan.id ? null : plan.id)}>
                      <MoreVertical size={18} />
                    </button>
                    {openMenuId === plan.id && (
                      <div className="plan-action-menu">
                        <button className="plan-action-item" onClick={() => { setOpenMenuId(null); setEditPlanData({ id: plan.id, name: plan.name, description: plan.description, price: String(plan.price), duration_in_days: '30' }); setShowEditPlanModal(true) }}>
                          <Pencil size={14} /> Edit
                        </button>
                        <button className="plan-action-item delete" onClick={() => { setOpenMenuId(null); if (window.confirm(`Delete plan "${plan.name}"?`)) { /* delete logic */ } }}>
                          <Trash2 size={14} /> Delete
                        </button>
                      </div>
                    )}
                  </>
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
              <button className="submit-btn" onClick={async () => {
                setSaving(true)
                try {
                  await staffApi.createPlan ? await staffApi.createPlan({
                    name: newPlan.name,
                    price: parseFloat(newPlan.price),
                    duration_in_days: parseInt(newPlan.duration_in_days),
                    description: newPlan.description,
                    features: accessOptions.filter(a => selectedAccess.includes(a.id)).map(a => a.name),
                    plan_type: newPlan.planType || 'monthly',
                    branch_id: newPlan.branchId || null,
                  }) : null
                  setShowAddPlanModal(false)
                  setShowSuccessModal(true)
                  await fetchPlans()
                } catch { setShowAddPlanModal(false); setShowErrorModal(true) }
                finally { setSaving(false) }
              }} disabled={saving}>{saving ? 'Creating...' : 'Create Membership Plan'}</button>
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
              <p>The new membership plan has been submitted and is pending manager approval.</p>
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
      {showEditPlanModal && (
        <div className="modal-overlay" onClick={() => setShowEditPlanModal(false)}>
          <div className="modal-container" style={{ maxWidth: 500 }} onClick={(e) => e.stopPropagation()}>
            <div className="modal-header-simple">
              <h2>Edit Plan</h2>
              <button className="close-modal-btn" onClick={() => setShowEditPlanModal(false)}>
                <X size={20} />
              </button>
            </div>
            <div className="modal-body-scroll" style={{ padding: '24px 32px' }}>
              <div className="form-group" style={{ marginBottom: 16 }}>
                <label>Plan Name</label>
                <input type="text" value={editPlanData.name} onChange={(e) => setEditPlanData({...editPlanData, name: e.target.value})} />
              </div>
              <div className="form-group" style={{ marginBottom: 16 }}>
                <label>Description</label>
                <input type="text" value={editPlanData.description} onChange={(e) => setEditPlanData({...editPlanData, description: e.target.value})} />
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
            </div>
            <div className="modal-footer">
              <button className="cancel-btn" onClick={() => setShowEditPlanModal(false)}>Cancel</button>
              <button className="submit-btn" onClick={() => setShowEditPlanModal(false)}>Save Changes</button>
            </div>
          </div>
        </div>
      )}
    </motion.div>
  )
}

export default StaffPlans
