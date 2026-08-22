import { useState, useEffect, useCallback, useRef } from 'react'
import { Plus, Mail, Phone, Grid3X3, List, SlidersHorizontal, X, Upload, Camera, User, CreditCard, Image, MapPin, Pencil, Dumbbell, Calendar, Eye, EyeOff, Trash2 } from 'lucide-react'
import { motion } from 'framer-motion'
import { useSearchParams } from 'react-router-dom'
import managerApi from '../../api/managerApi'
import { useAuth } from '../../context/AuthContext'
import WebcamCapture from '../../shared/WebcamCapture'
import AdminPasswordModal from '../../shared/components/AdminPasswordModal'
import '../../shared/components/AdminPasswordModal.css'
import './ManagerMembers.css'

const STATIC_MEMBERS = []

function getInitials(name) {
  return name ? name.split(' ').map(n => n[0]).join('').toUpperCase().slice(0, 2) : '?'
}

function normalizeMember(m) {
  const membership = m.active_membership ?? m.activeMembership ?? m.memberships?.[0] ?? null
  return {
    id: m.id,
    name: m.name,
    email: m.email,
    phone: m.phone ?? '',
    gender: m.gender ?? '',
    dateOfBirth: m.date_of_birth ?? '',
    address: m.address ?? '',
    plan: membership?.plan?.name ?? m.plan ?? 'No Plan',
    planDuration: membership?.plan?.duration_days ? `${membership.plan.duration_days} days` : '',
    planStart: membership?.start_date ?? '',
    planEnd: membership?.end_date ?? '',
    status: membership ? (membership.status.charAt(0).toUpperCase() + membership.status.slice(1)) : (m.status ?? 'No Plan'),
    expiration: membership?.end_date ? new Date(membership.end_date).toLocaleDateString('en-US', { month: 'short', day: '2-digit', year: 'numeric' }) : (m.expiration ?? ''),
    location: m.branch?.name ?? m.location ?? '',
    avatar: m.name ? m.name.split(' ').map(n => n[0]).join('').toUpperCase().slice(0, 2) : '??',
    created_at: m.created_at ?? '',
    rawAttendance: m.attendance ?? [],
    avatar_url: m.avatar_url ?? null,
  }
}

function ManagerMembers() {
  const { token } = useAuth()
  const [members, setMembers] = useState(null)
  const [pageLoading, setPageLoading] = useState(true)
  const [activeFilter, setActiveFilter] = useState('All')
  const [viewMode, setViewMode] = useState('list')
  const [sortField, setSortField] = useState('name')
  const [sortDirection, setSortDirection] = useState('asc')
  const [showSortDropdown, setShowSortDropdown] = useState(false)
  const [showAddMemberModal, setShowAddMemberModal] = useState(false)
  const [showMemberDetailsModal, setShowMemberDetailsModal] = useState(false)
  const [selectedMember, setSelectedMember] = useState(null)
  const [showEditMemberModal, setShowEditMemberModal] = useState(false)
  const [editMember, setEditMember] = useState({ fullName: '', email: '', phone: '', dateOfBirth: '', gender: '', address: '' })
  const [editSelectedPlan, setEditSelectedPlan] = useState('')
  const [selectedPlan, setSelectedPlan] = useState('')
  const [saving, setSaving] = useState(false)
  const [newMember, setNewMember] = useState({ fullName: '', email: '', phone: '', password: '', dateOfBirth: '', gender: '', address: '' })
  const [showPassword, setShowPassword] = useState(false)
  const [formErrors, setFormErrors] = useState({})

  const validateField = (field, value) => {
    let error = ''
    switch (field) {
      case 'fullName':
        if (!value.trim()) error = 'Full name is required'
        else if (!/^[a-zA-Z\s\-'.]+$/.test(value)) error = 'Name should only contain letters, spaces, hyphens, and apostrophes'
        break
      case 'email':
        if (!value.trim()) error = 'Email address is required'
        else if (!/\S+@\S+\.\S+/.test(value)) error = 'Please enter a valid email address'
        break
      case 'phone':
        if (value && !/^\+?[\d\s\-()]+$/.test(value)) error = 'Phone number should only contain digits, +, -, (, ) and spaces'
        else if (value && value.replace(/\D/g, '').length > 13) error = 'Phone number cannot exceed 13 digits'
        else if (value && value.replace(/\D/g, '').length < 10) error = 'Phone number must be at least 10 digits'
        break
      case 'password':
        if (!value) error = 'Password is required'
        else if (value.length < 8) error = 'Password must be at least 8 characters'
        break
      default: break
    }
    return error
  }

  const handleFieldChange = (field, value) => {
    if (field === 'fullName') value = value.replace(/[^a-zA-Z\s\-'.]/g, '')
    if (field === 'phone') {
      value = value.replace(/[^\d+\-() ]/g, '')
      if (value.replace(/\D/g, '').length > 13) return
    }
    setNewMember(prev => ({ ...prev, [field]: value }))
    setFormErrors(prev => ({ ...prev, [field]: validateField(field, value) }))
  }

  const [newMemberPhoto, setNewMemberPhoto] = useState(null)
  const [editMemberPhoto, setEditMemberPhoto] = useState(null)
  const [newMemberFile, setNewMemberFile] = useState(null)
  const [editMemberFile, setEditMemberFile] = useState(null)
  const newMemberFileRef = useRef(null)
  const editMemberFileRef = useRef(null)
  const [apiPlans, setApiPlans] = useState([])
  const [showWebcam, setShowWebcam] = useState(null)
  const [showAdminPasswordModal, setShowAdminPasswordModal] = useState(false)
  const [pendingAction, setPendingAction] = useState(null)
  const [memberToDelete, setMemberToDelete] = useState(null)
  const [showDeleteMemberModal, setShowDeleteMemberModal] = useState(false)

  const requestAdminAuth = (action) => {
    setPendingAction(() => action)
    setShowAdminPasswordModal(true)
  }
  const handleAdminVerified = () => {
    setShowAdminPasswordModal(false)
    if (pendingAction) pendingAction()
    setPendingAction(null)
  }

  const fetchMembers = useCallback(async () => {
    if (!token) { setMembers(STATIC_MEMBERS); setPageLoading(false); return }
    try {
      const res = await managerApi.getMembers({ per_page: 100 })
      if (res.success) {
        setMembers((res.data.data ?? res.data).map(normalizeMember))
      } else { setMembers(STATIC_MEMBERS) }
    } catch { setMembers(STATIC_MEMBERS) }
    finally { setPageLoading(false) }
  }, [token])

  useEffect(() => { fetchMembers() }, [fetchMembers])

  useEffect(() => {
    if (!token) return
    const fetchPlans = async () => {
      try {
        const res = await managerApi.getPlans()
        if (res.success && Array.isArray(res.data)) setApiPlans(res.data)
      } catch { /* ignore */ }
    }
    fetchPlans()
  }, [token])

  const membershipPlans = apiPlans.length > 0
    ? apiPlans.map(p => ({ id: p.id, name: p.name, price: `₱${p.price}`, popular: false }))
    : [
        { id: 'daily', name: 'Daily Pass Plan', price: '₱15 billed per day', popular: false },
        { id: 'monthly', name: 'Monthly Plan', price: '₱49 billed monthly', popular: true },
        { id: 'quarterly', name: 'Quarterly Plan', price: '₱129 billed every 3 months', popular: false },
        { id: 'semi-annual', name: 'Semi-Annual Plan', price: '₱229 billed every 6 months', popular: false },
        { id: 'annual', name: 'Annual Plan', price: '₱399 billed yearly', popular: false },
      ]

  const filters = ['All', 'Active', 'Expiring', 'Expired']

  const [searchParams] = useSearchParams()
  const urlSearch = searchParams.get('search') || ''

  const membersList = members ?? []
  const filteredMembers = (activeFilter === 'All'
    ? membersList
    : membersList.filter(m => m.status === activeFilter)
  ).filter(m => !urlSearch || m.name?.toLowerCase().includes(urlSearch.toLowerCase()) || m.email?.toLowerCase().includes(urlSearch.toLowerCase())
  ).sort((a, b) => {
     let valA = a[sortField] ?? ''
     let valB = b[sortField] ?? ''
     if (typeof valA === 'string') valA = valA.toLowerCase()
     if (typeof valB === 'string') valB = valB.toLowerCase()
     if (valA < valB) return sortDirection === 'asc' ? -1 : 1
     if (valA > valB) return sortDirection === 'asc' ? 1 : -1
     return 0
   })

  const handleSort = (field) => {
    if (sortField === field) {
      setSortDirection(prev => prev === 'asc' ? 'desc' : 'asc')
    } else {
      setSortField(field)
      setSortDirection('asc')
    }
    setShowSortDropdown(false)
  }

  const handleViewMember = async (member) => {
    setSelectedMember(member)
    setShowMemberDetailsModal(true)
    if (token) {
      try {
        const res = await managerApi.getMember(member.id)
        if (res.success) {
          const m = res.data
          const membership = m.active_membership ?? m.activeMembership ?? m.memberships?.[0] ?? null
          setSelectedMember({
            ...member,
            phone: m.phone ?? member.phone,
            gender: m.gender ?? '',
            dateOfBirth: m.date_of_birth ?? '',
            address: m.address ?? '',
            plan: membership?.plan?.name ?? member.plan,
            planDuration: membership?.plan?.duration_days ? `${membership.plan.duration_days} days` : '',
            planStart: membership?.start_date ?? '',
            planEnd: membership?.end_date ?? '',
            rawAttendance: m.attendance ?? [],
          })
        }
      } catch { /* keep existing data */ }
    }
  }

  const handleEditMember = (member) => {
    setEditMember({
      fullName: member.name,
      email: member.email,
      phone: member.phone,
      dateOfBirth: member.dateOfBirth || '',
      gender: member.gender || '',
      address: member.address || ''
    })
    setEditSelectedPlan('')
    setShowMemberDetailsModal(false)
    setShowEditMemberModal(true)
  }

  const doDeleteMember = async () => {
    if (!token || !memberToDelete) return
    try {
      await managerApi.deleteMember(memberToDelete.id)
      setShowDeleteMemberModal(false)
      setMemberToDelete(null)
      await fetchMembers()
    } catch (err) {
      alert(err.response?.data?.message ?? 'Failed to delete member.')
    }
  }
  const handleDeleteMember = (member) => {
    if (!token) return
    setMemberToDelete(member)
    setShowDeleteMemberModal(true)
  }
  const confirmDeleteMember = () => {
    requestAdminAuth(doDeleteMember)
  }

  const doSaveNewMember = async () => {
    if (!token) { setShowAddMemberModal(false); return }
    setSaving(true)
    try {
      const payload = new FormData()
      payload.append('name', newMember.fullName)
      payload.append('email', newMember.email)
      if (newMember.password) payload.append('password', newMember.password)
      if (newMember.phone) payload.append('phone', newMember.phone)
      if (newMember.dateOfBirth) payload.append('date_of_birth', newMember.dateOfBirth)
      if (newMember.gender) payload.append('gender', newMember.gender)
      if (newMember.address) payload.append('address', newMember.address)
      if (selectedPlan) payload.append('plan_id', selectedPlan)
      if (newMemberFile) payload.append('photo', newMemberFile)
      await managerApi.createMember(payload)
      setShowAddMemberModal(false)
      setNewMember({ fullName: '', email: '', phone: '', password: '', dateOfBirth: '', gender: '', address: '' })
      setSelectedPlan('')
      setNewMemberPhoto(null)
      setNewMemberFile(null)
      await fetchMembers()
    } catch (err) {
      alert(err.response?.data?.message ?? 'Failed to create member.')
    } finally { setSaving(false) }
  }

  const handleSaveNewMember = () => {
    requestAdminAuth(doSaveNewMember)
  }

  const doSaveEditMember = async () => {
    if (!token || !selectedMember) { setShowEditMemberModal(false); return }
    setSaving(true)
    try {
      const payload = new FormData()
      payload.append('name', editMember.fullName)
      payload.append('email', editMember.email)
      if (editMember.phone) payload.append('phone', editMember.phone)
      if (editMember.gender) payload.append('gender', editMember.gender)
      if (editMember.dateOfBirth) payload.append('date_of_birth', editMember.dateOfBirth)
      if (editMember.address) payload.append('address', editMember.address)
      if (editSelectedPlan) payload.append('plan_id', editSelectedPlan)
      if (editMemberFile) payload.append('photo', editMemberFile)
      await managerApi.updateMember(selectedMember.id, payload)
      setShowEditMemberModal(false)
      setEditMemberPhoto(null)
      setEditMemberFile(null)
      await fetchMembers()
    } catch (err) {
      alert(err.response?.data?.message ?? 'Failed to update member.')
    } finally { setSaving(false) }
  }

  const handleSaveEditMember = () => {
    requestAdminAuth(doSaveEditMember)
  }

  return (
    <motion.div
      className="mgr-members-page"
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.4 }}
    >
      <div className="mgr-members-toolbar">
        <div className="mgr-toolbar-left">
          <div className="mgr-filter-group">
            {filters.map((filter) => (
              <button
                key={filter}
                className={`mgr-filter-tab ${activeFilter === filter ? 'active' : ''}`}
                onClick={() => setActiveFilter(filter)}
              >
                {filter}
              </button>
            ))}
          </div>
        </div>
        <div className="mgr-toolbar-right">
          <div className="mgr-sort-dropdown-wrapper">
            <button className="mgr-sort-btn" onClick={() => setShowSortDropdown(!showSortDropdown)}>
              <SlidersHorizontal size={16} />
              <span>Sort</span>
            </button>
            {showSortDropdown && (
              <div className="mgr-dropdown-menu">
                <button className={`mgr-dropdown-item ${sortField === 'name' ? 'active' : ''}`} onClick={() => handleSort('name')}>Name {sortField === 'name' && (sortDirection === 'asc' ? '↑' : '↓')}</button>
                <button className={`mgr-dropdown-item ${sortField === 'plan' ? 'active' : ''}`} onClick={() => handleSort('plan')}>Plan {sortField === 'plan' && (sortDirection === 'asc' ? '↑' : '↓')}</button>
                <button className={`mgr-dropdown-item ${sortField === 'status' ? 'active' : ''}`} onClick={() => handleSort('status')}>Status {sortField === 'status' && (sortDirection === 'asc' ? '↑' : '↓')}</button>
                <button className={`mgr-dropdown-item ${sortField === 'expiration' ? 'active' : ''}`} onClick={() => handleSort('expiration')}>End Date {sortField === 'expiration' && (sortDirection === 'asc' ? '↑' : '↓')}</button>
              </div>
            )}
          </div>
          <div className="mgr-view-toggle-group">
            <button className={`mgr-view-toggle-btn ${viewMode === 'list' ? 'active' : ''}`} onClick={() => setViewMode('list')}>
              <List size={18} />
            </button>
            <button className={`mgr-view-toggle-btn ${viewMode === 'grid' ? 'active' : ''}`} onClick={() => setViewMode('grid')}>
              <Grid3X3 size={18} />
            </button>
          </div>
          <button className="mgr-add-member-btn" onClick={() => setShowAddMemberModal(true)}>
            <Plus size={18} />
            <span>Add Member</span>
          </button>
        </div>
      </div>

      {viewMode === 'list' ? (
        <div className="mgr-members-table">
          <table>
            <thead>
              <tr>
                <th>Member</th>
                <th>Phone</th>
                <th>Plan</th>
                <th>Branch</th>
                <th>Status</th>
                <th>End date</th>
                <th>Actions</th>
              </tr>
            </thead>
            <tbody>
              {filteredMembers.map((member) => (
                <tr key={member.id}>
                  <td>
                    <div className="mgr-member-cell">
                      <div className="mgr-member-avatar">
                        {member.avatar_url
                          ? <img src={member.avatar_url} alt={`Profile picture of ${member.name}`} style={{ width: '100%', height: '100%', borderRadius: '50%', objectFit: 'cover' }} />
                          : getInitials(member.name)
                        }
                      </div>
                      <div className="mgr-member-info">
                        <span className="mgr-member-name">{member.name}</span>
                        <span className="mgr-member-email">{member.email}</span>
                      </div>
                    </div>
                  </td>
                  <td>{member.phone}</td>
                  <td>{member.plan}</td>
                  <td>{member.location}</td>
                  <td>
                    <span className={`mgr-status-badge ${member.status.toLowerCase()}`}>
                      {member.status}
                    </span>
                  </td>
                  <td>{member.expiration}</td>
                  <td>
                    <div className="mgr-action-buttons">
                      <button className="mgr-action-icon-btn" title="View" onClick={(e) => { e.stopPropagation(); handleViewMember(member) }}>
                        <Eye size={16} />
                      </button>
                      <button className="mgr-action-icon-btn" title="Edit" onClick={(e) => { e.stopPropagation(); handleEditMember(member) }}>
                        <Pencil size={16} />
                      </button>
                      <button className="mgr-action-icon-btn delete" title="Delete" onClick={(e) => { e.stopPropagation(); handleDeleteMember(member) }}>
                        <Trash2 size={16} />
                      </button>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      ) : (
        <div className="mgr-members-grid">
          {filteredMembers.map((member) => (
            <div key={member.id} className="mgr-member-card">
              <div className="mgr-card-header">
                <div className="mgr-member-avatar">
                  {member.avatar_url
                    ? <img src={member.avatar_url} alt={`Profile picture of ${member.name}`} style={{ width: '100%', height: '100%', borderRadius: '50%', objectFit: 'cover' }} />
                    : getInitials(member.name)
                  }
                </div>
                <div className="mgr-card-content">
                  <div className="mgr-member-name">{member.name}</div>
                  <div className="mgr-member-role">Member</div>
                </div>
                <div className="mgr-action-buttons">
                  <button className="mgr-action-icon-btn" title="View" onClick={() => handleViewMember(member)}><Eye size={16} /></button>
                  <button className="mgr-action-icon-btn" title="Edit" onClick={() => handleEditMember(member)}><Pencil size={16} /></button>
                  <button className="mgr-action-icon-btn delete" title="Delete" onClick={() => handleDeleteMember(member)}><Trash2 size={16} /></button>
                </div>
              </div>
              <div className="mgr-card-body">
                <div className="mgr-card-row"><Mail size={16} /><span>{member.email}</span></div>
                <div className="mgr-card-row"><Phone size={16} /><span>{member.phone}</span></div>
                <div className="mgr-card-row"><MapPin size={16} /><span>{member.location || 'No Branch'}</span></div>
              </div>
              <div className="mgr-card-footer">
                <span className="mgr-plan-name">{member.plan}</span>
                <span className={`mgr-status-badge ${member.status.toLowerCase()}`}>{member.status}</span>
              </div>
            </div>
          ))}
        </div>
      )}

      {showAddMemberModal && (
        <div className="mgr-modal-overlay" onClick={() => setShowAddMemberModal(false)}>
          <div className="mgr-modal-container mgr-add-member-modal" onClick={(e) => e.stopPropagation()}>
            <div className="mgr-modal-header-simple">
              <h2>Add New Member</h2>
              <button className="mgr-close-modal-btn" onClick={() => setShowAddMemberModal(false)}><X size={20} /></button>
            </div>
            <div className="mgr-modal-body-scroll">
              <div className="mgr-photo-upload-section">
                <span className="mgr-photo-label">Member Photo</span>
                <div className="mgr-photo-upload-row">
                  <div className="mgr-photo-placeholder-circle" style={newMemberPhoto ? { overflow: 'hidden' } : {}}>
                    {newMemberPhoto ? <img src={newMemberPhoto} alt="Preview" style={{ width: '100%', height: '100%', objectFit: 'cover', borderRadius: '50%' }} /> : <Image size={28} />}
                  </div>
                  <div className="mgr-photo-upload-content">
                    <input type="file" ref={newMemberFileRef} accept="image/png,image/jpeg,image/gif" style={{ display: 'none' }} onChange={(e) => { if (e.target.files[0]) { setNewMemberPhoto(URL.createObjectURL(e.target.files[0])); setNewMemberFile(e.target.files[0]) } }} />
                    <div className="mgr-photo-actions">
                      <button className="mgr-upload-btn" onClick={() => newMemberFileRef.current?.click()}><Upload size={16} /><span>Upload</span></button>
                      <button className="mgr-camera-btn" onClick={() => setShowWebcam('newMember')}><Camera size={16} /><span>Open Camera</span></button>
                    </div>
                    <span className="mgr-photo-hint">Min 400×400px, JPG or PNG format.</span>
                  </div>
                </div>
              </div>
              <div className="mgr-form-section-member">
                <div className="mgr-section-header-member">
                  <div className="mgr-section-icon-circle"><User size={18} /></div>
                  <div>
                    <h3>Personal Information</h3>
                    <p>Provide accurate personal details to ensure proper identification and communication.</p>
                  </div>
                </div>
                <div className="mgr-form-row">
                  <div className="mgr-form-group">
                    <label>Full Name</label>
                    <input type="text" placeholder="John Doe" value={newMember.fullName} onChange={(e) => handleFieldChange('fullName', e.target.value)} style={formErrors.fullName ? { borderColor: '#dc2626' } : {}} />
                    {formErrors.fullName && <span style={{ color: '#dc2626', fontSize: '12px', marginTop: '4px', display: 'block' }}>{formErrors.fullName}</span>}
                  </div>
                  <div className="mgr-form-group">
                    <label>Email Address</label>
                    <input type="email" placeholder="john.doe@email.com" value={newMember.email} onChange={(e) => setNewMember({...newMember, email: e.target.value})} />
                  </div>
                </div>
                <div className="mgr-form-row">
                  <div className="mgr-form-group">
                    <label>Password</label>
                    <div className="password-input-wrapper">
                      <input type={showPassword ? 'text' : 'password'} placeholder="Min 8 characters" value={newMember.password} onChange={(e) => setNewMember({...newMember, password: e.target.value})} />
                      <button type="button" className="password-toggle-btn" onClick={() => setShowPassword(!showPassword)}>
                        {showPassword ? <EyeOff size={18} /> : <Eye size={18} />}
                      </button>
                    </div>
                  </div>
                  <div className="mgr-form-group">
                    <label>Phone Number</label>
                    <input type="tel" placeholder="+1 (555) 000-0000" value={newMember.phone} onChange={(e) => setNewMember({...newMember, phone: e.target.value})} />
                  </div>
                </div>
                <div className="mgr-form-row">
                  <div className="mgr-form-group">
                    <label>Date of Birth</label>
                    <input type="date" value={newMember.dateOfBirth} onChange={(e) => setNewMember({...newMember, dateOfBirth: e.target.value})} />
                  </div>
                </div>
                <div className="mgr-form-row">
                  <div className="mgr-form-group">
                    <label>Gender</label>
                    <select value={newMember.gender} onChange={(e) => setNewMember({...newMember, gender: e.target.value})}>
                      <option value="">Select a gender</option>
                      <option value="male">Male</option>
                      <option value="female">Female</option>
                      <option value="other">Other</option>
                    </select>
                  </div>
                  <div className="mgr-form-group">
                    <label>Address (Optional)</label>
                    <input type="text" placeholder="Street Address, City, State, ZIP" value={newMember.address} onChange={(e) => setNewMember({...newMember, address: e.target.value})} />
                  </div>
                </div>
              </div>
              <div className="mgr-form-section-member">
                <div className="mgr-section-header-member">
                  <div className="mgr-section-icon-circle"><CreditCard size={18} /></div>
                  <div>
                    <h3>Membership Plan</h3>
                    <p>Select the appropriate membership plan for the member.</p>
                  </div>
                </div>
                <label className="mgr-plan-tier-label">Choose Tier</label>
                <div className="mgr-plan-options-grid">
                  {membershipPlans.map((plan) => (
                    <div key={plan.id} className={`mgr-plan-option ${selectedPlan === plan.id ? 'selected' : ''}`} onClick={() => setSelectedPlan(plan.id)}>
                      <div className="mgr-plan-option-radio"><div className={`mgr-radio-circle ${selectedPlan === plan.id ? 'active' : ''}`}></div></div>
                      <div className="mgr-plan-option-info">
                        <span className="mgr-plan-option-name">{plan.name}{plan.popular && <span className="mgr-popular-tag">Most Popular</span>}</span>
                        <span className="mgr-plan-option-price">{plan.price}</span>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            </div>
            <div className="mgr-modal-footer">
              <button className="mgr-cancel-btn" onClick={() => setShowAddMemberModal(false)}>Close</button>
              <button className="mgr-submit-btn" onClick={handleSaveNewMember} disabled={saving}>{saving ? 'Saving...' : 'Add Member'}</button>
            </div>
          </div>
        </div>
      )}

      {showMemberDetailsModal && selectedMember && (
        <div className="mgr-modal-overlay" onClick={() => setShowMemberDetailsModal(false)}>
          <div className="mgr-modal-container mgr-member-details-modal" onClick={(e) => e.stopPropagation()}>
            <div className="mgr-modal-header-simple">
              <h2>Member Details</h2>
              <button className="mgr-close-modal-btn" onClick={() => setShowMemberDetailsModal(false)}><X size={20} /></button>
            </div>
            <div className="mgr-modal-body-scroll">
              <div className="mgr-member-profile-header">
                <div className="mgr-member-profile-avatar-wrapper">
                  <div className="mgr-member-profile-avatar">
                    {selectedMember.avatar_url
                      ? <img src={selectedMember.avatar_url} alt={`Profile picture of ${selectedMember.name}`} style={{ width: '100%', height: '100%', borderRadius: '50%', objectFit: 'cover' }} />
                      : getInitials(selectedMember.name)
                    }
                  </div>
                  <span className="mgr-status-dot active"></span>
                </div>
                <div className="mgr-member-profile-info">
                  <h3>{selectedMember.name}</h3>
                  <div className="mgr-member-profile-meta"><Dumbbell size={14} className="mgr-meta-icon" /><span>Gym Member</span></div>
                </div>
                <div className="mgr-member-profile-actions">
                  <button className="mgr-edit-profile-btn" onClick={() => handleEditMember(selectedMember)}><Pencil size={14} /><span>Edit Profile</span></button>
                  <button className="mgr-deactivate-btn" onClick={() => { setShowMemberDetailsModal(false); handleDeleteMember(selectedMember) }}><X size={14} /><span>Deactivate</span></button>
                </div>
              </div>
              <div className="mgr-member-details-grid">
                <div className="mgr-member-details-left">
                  <div className="mgr-section-header-member">
                    <div className="mgr-section-icon-circle-blue"><User size={16} /></div>
                    <div><h4>Personal Information</h4><p className="mgr-section-subtitle">Basic info for identification and communication.</p></div>
                  </div>
                  <div className="mgr-personal-info-grid">
                    <div className="mgr-detail-item"><span className="mgr-detail-label">Full Name</span><span className="mgr-detail-value">{selectedMember.name}</span></div>
                    <div className="mgr-detail-item"><span className="mgr-detail-label">Email Address</span><span className="mgr-detail-value">{selectedMember.email}</span></div>
                    <div className="mgr-detail-item"><span className="mgr-detail-label">Phone Number</span><span className="mgr-detail-value">{selectedMember.phone}</span></div>
                    <div className="mgr-detail-item"><span className="mgr-detail-label">Branch</span><span className="mgr-detail-value">{selectedMember.location} Branch</span></div>
                    <div className="mgr-detail-item"><span className="mgr-detail-label">Date of Birth</span><span className="mgr-detail-value">N/A</span></div>
                    <div className="mgr-detail-item"><span className="mgr-detail-label">Gender</span><span className="mgr-detail-value">N/A</span></div>
                  </div>
                  <div className="mgr-detail-item-address"><span className="mgr-detail-label">Address</span><span className="mgr-detail-value">N/A</span></div>
                </div>
                <div className="mgr-member-details-right">
                  <div className="mgr-section-header-member">
                    <div className="mgr-section-icon-circle-blue"><CreditCard size={16} /></div>
                    <div><h4>Membership Plan</h4><p className="mgr-section-subtitle">Subscription type, duration, and access level.</p></div>
                  </div>
                  <div className="mgr-membership-plan-card">
                    <div className="mgr-plan-info-row">
                      <div className="mgr-plan-info-item"><span className="mgr-plan-info-label">CURRENT PLAN</span><span className="mgr-plan-info-value plan-name">{selectedMember.plan}</span></div>
                      <div className="mgr-plan-info-item mgr-plan-info-right"><span className="mgr-plan-info-label">EXPIRES ON</span><span className="mgr-plan-info-value">{selectedMember.expiration}</span></div>
                    </div>
                    <div className="mgr-plan-usage-row"><span className="mgr-usage-label">USAGE</span><span className="mgr-usage-percent">75%</span></div>
                    <div className="mgr-usage-bar"><div className="mgr-usage-fill" style={{ width: '75%' }}></div></div>
                    <div className="mgr-plan-footer-row">
                      <span className="mgr-member-id-tag">#GF-{String(selectedMember.id).padStart(4, '0')}</span>
                      <button className="mgr-extend-plan-btn" onClick={() => handleEditMember(selectedMember)}>Extend Plan</button>
                    </div>
                  </div>
                </div>
              </div>
              <div className="mgr-attendance-history-section">
                <div className="mgr-section-header-member">
                  <div className="mgr-section-icon-circle-blue"><Calendar size={16} /></div>
                  <div><h4>Attendance History</h4><p className="mgr-section-subtitle">Record of member check-ins, check-outs, and visit activity.</p></div>
                </div>
                <div className="mgr-attendance-history-table">
                  <table>
                    <thead><tr><th>Date of Check-ins</th><th>Time In</th><th>Time Out</th><th>Duration</th></tr></thead>
                    <tbody>
                      <tr><td>Feb 13, 2026</td><td><span className="mgr-time-in">6:30 AM</span></td><td><span className="mgr-time-out">8:15 AM</span></td><td>1 hr 45 mins</td></tr>
                      <tr><td>Feb 12, 2026</td><td><span className="mgr-time-in">9:10 AM</span></td><td><span className="mgr-time-out">9:10 AM</span></td><td>3 hrs 30 mins</td></tr>
                      <tr><td>Feb 11, 2026</td><td><span className="mgr-time-in">1:25 PM</span></td><td><span className="mgr-time-out">1:25 PM</span></td><td>2 hrs 40 mins</td></tr>
                    </tbody>
                  </table>
                </div>
              </div>
            </div>
            <div className="mgr-modal-footer-center">
              <button className="mgr-close-btn-primary" onClick={() => setShowMemberDetailsModal(false)}>Close</button>
            </div>
          </div>
        </div>
      )}

      {showEditMemberModal && (
        <div className="mgr-modal-overlay" onClick={() => setShowEditMemberModal(false)}>
          <div className="mgr-modal-container mgr-add-member-modal" onClick={(e) => e.stopPropagation()}>
            <div className="mgr-modal-header-simple">
              <h2>Edit Member Details</h2>
              <button className="mgr-close-modal-btn" onClick={() => setShowEditMemberModal(false)}><X size={20} /></button>
            </div>
            <div className="mgr-modal-body-scroll">
              <div className="mgr-photo-upload-section">
                <span className="mgr-photo-label">Member Photo</span>
                <div className="mgr-photo-upload-row">
                  <div className="mgr-photo-placeholder-circle has-image" style={editMemberPhoto ? { overflow: 'hidden' } : {}}>
                    {editMemberPhoto ? <img src={editMemberPhoto} alt="Preview" style={{ width: '100%', height: '100%', objectFit: 'cover', borderRadius: '50%' }} /> : selectedMember?.avatar_url ? <img src={selectedMember.avatar_url} alt={`Profile picture of ${selectedMember?.name || 'member'}`} style={{ width: '100%', height: '100%', objectFit: 'cover', borderRadius: '50%' }} /> : (editMember.fullName ? editMember.fullName.split(' ').map(n => n[0]).join('') : 'M')}
                  </div>
                  <div className="mgr-photo-upload-content">
                    <input type="file" ref={editMemberFileRef} accept="image/png,image/jpeg,image/gif" style={{ display: 'none' }} onChange={(e) => { if (e.target.files[0]) { setEditMemberPhoto(URL.createObjectURL(e.target.files[0])); setEditMemberFile(e.target.files[0]) } }} />
                    <div className="mgr-photo-actions">
                      <button className="mgr-upload-btn" onClick={() => editMemberFileRef.current?.click()}><Upload size={16} /><span>Upload</span></button>
                      <button className="mgr-camera-btn" onClick={() => setShowWebcam('editMember')}><Camera size={16} /><span>Open Camera</span></button>
                    </div>
                    <span className="mgr-photo-hint">Min 400×400px, JPG or PNG format.</span>
                  </div>
                </div>
              </div>
              <div className="mgr-form-section-member">
                <div className="mgr-section-header-member">
                  <div className="mgr-section-icon-circle"><User size={18} /></div>
                  <div>
                    <h3>Personal Information</h3>
                    <p>Provide accurate personal details to ensure proper identification and communication.</p>
                  </div>
                </div>
                <div className="mgr-form-row">
                  <div className="mgr-form-group"><label>Full Name</label><input type="text" value={editMember.fullName} onChange={(e) => { const v = e.target.value.replace(/[^a-zA-Z\s\-'.]/g, ''); setEditMember({...editMember, fullName: v}) }} /></div>
                  <div className="mgr-form-group"><label>Email Address</label><input type="email" value={editMember.email} onChange={(e) => setEditMember({...editMember, email: e.target.value})} /></div>
                </div>
                <div className="mgr-form-row">
                  <div className="mgr-form-group"><label>Phone Number</label><input type="tel" value={editMember.phone} onChange={(e) => { const cleaned = e.target.value.replace(/[^\d+\-() ]/g, ''); if (cleaned.replace(/\D/g, '').length > 13) return; setEditMember({...editMember, phone: cleaned}) }} /></div>
                  <div className="mgr-form-group"><label>Date of Birth</label><input type="date" value={editMember.dateOfBirth} onChange={(e) => setEditMember({...editMember, dateOfBirth: e.target.value})} /></div>
                </div>
                <div className="mgr-form-row">
                  <div className="mgr-form-group">
                    <label>Gender</label>
                    <select value={editMember.gender} onChange={(e) => setEditMember({...editMember, gender: e.target.value})}>
                      <option value="">Select a gender</option>
                      <option value="male">Male</option>
                      <option value="female">Female</option>
                      <option value="other">Other</option>
                    </select>
                  </div>
                  <div className="mgr-form-group"><label>Address (Optional)</label><input type="text" value={editMember.address} onChange={(e) => setEditMember({...editMember, address: e.target.value})} /></div>
                </div>
              </div>
              <div className="mgr-form-section-member">
                <div className="mgr-section-header-member">
                  <div className="mgr-section-icon-circle"><CreditCard size={18} /></div>
                  <div>
                    <h3>Membership Plan</h3>
                    <p>Select the appropriate membership plan for the member.</p>
                  </div>
                </div>
                <label className="mgr-plan-tier-label">Choose Tier</label>
                <div className="mgr-plan-options-grid">
                  {membershipPlans.map((plan) => (
                    <div key={plan.id} className={`mgr-plan-option ${editSelectedPlan === plan.id ? 'selected' : ''}`} onClick={() => setEditSelectedPlan(plan.id)}>
                      <div className="mgr-plan-option-radio"><div className={`mgr-radio-circle ${editSelectedPlan === plan.id ? 'active' : ''}`}></div></div>
                      <div className="mgr-plan-option-info">
                        <span className="mgr-plan-option-name">{plan.name}{plan.popular && <span className="mgr-popular-tag">Most Popular</span>}</span>
                        <span className="mgr-plan-option-price">{plan.price}</span>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            </div>
            <div className="mgr-modal-footer">
              <button className="mgr-cancel-btn" onClick={() => setShowEditMemberModal(false)}>Close</button>
              <button className="mgr-submit-btn" onClick={handleSaveEditMember} disabled={saving}>{saving ? 'Saving...' : 'Save Changes'}</button>
            </div>
          </div>
        </div>
      )}

      {showWebcam && (
        <WebcamCapture
          onCapture={(file, previewUrl) => {
            if (showWebcam === 'newMember') {
              setNewMemberPhoto(previewUrl)
              setNewMemberFile(file)
            } else if (showWebcam === 'editMember') {
              setEditMemberPhoto(previewUrl)
              setEditMemberFile(file)
            }
          }}
          onClose={() => setShowWebcam(null)}
        />
      )}

      {showDeleteMemberModal && memberToDelete && (
        <div className="mgr-modal-overlay" onClick={() => setShowDeleteMemberModal(false)}>
          <div className="mgr-modal-container" style={{ maxWidth: 400 }} onClick={(e) => e.stopPropagation()}>
            <div style={{ textAlign: 'center', padding: '24px' }}>
              <Trash2 size={32} style={{ color: '#dc2626', marginBottom: 16 }} />
              <h3>Delete Member</h3>
              <p style={{ color: '#6b7280', margin: '12px 0 24px' }}>Are you sure you want to delete <strong>{memberToDelete.name}</strong>? This action cannot be undone.</p>
              <div style={{ display: 'flex', gap: 12 }}>
                <button className="mgr-cancel-btn" style={{ flex: 1 }} onClick={() => setShowDeleteMemberModal(false)}>Cancel</button>
                <button className="mgr-submit-btn" style={{ flex: 1, background: '#dc2626' }} onClick={confirmDeleteMember}>Delete</button>
              </div>
            </div>
          </div>
        </div>
      )}

      <AdminPasswordModal
        isOpen={showAdminPasswordModal}
        onClose={() => { setShowAdminPasswordModal(false); setPendingAction(null) }}
        onVerified={handleAdminVerified}
        actionLabel="Confirm"
      />
    </motion.div>
  )
}

export default ManagerMembers
