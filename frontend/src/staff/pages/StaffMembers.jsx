import { useState, useEffect, useCallback, useRef } from 'react'
import { Plus, Mail, Phone, MoreVertical, Grid3X3, List, SlidersHorizontal, ChevronDown, X, Upload, Camera, User, CreditCard, Image, MapPin, Pencil, Clock, Dumbbell, Calendar, CalendarIcon, Eye, EyeOff, Trash2 } from 'lucide-react'
import { motion } from 'framer-motion'
import { useSearchParams } from 'react-router-dom'
import staffApi from '../../api/staffApi'
import { useAuth } from '../../context/AuthContext'
import WebcamCapture from '../../shared/WebcamCapture'
import AdminPasswordModal from '../../shared/components/AdminPasswordModal'
import '../../shared/components/AdminPasswordModal.css'
import './StaffMembers.css'

const STATIC_MEMBERS = []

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

function StaffMembers() {
  const { token } = useAuth()
  const [members, setMembers] = useState(null)
  const [pageLoading, setPageLoading] = useState(true)
  const [activeFilter, setActiveFilter] = useState('All')
  const [viewMode, setViewMode] = useState('list')
  const [showAddMemberModal, setShowAddMemberModal] = useState(false)
  const [showMemberDetailsModal, setShowMemberDetailsModal] = useState(false)
  const [selectedMember, setSelectedMember] = useState(null)
  const [showEditMemberModal, setShowEditMemberModal] = useState(false)
  const [editMember, setEditMember] = useState({
    fullName: '',
    email: '',
    phone: '',
    dateOfBirth: '',
    gender: '',
    address: ''
  })
  const [editSelectedPlan, setEditSelectedPlan] = useState('annual')
  const [selectedPlan, setSelectedPlan] = useState('')
  const [saving, setSaving] = useState(false)
  const [newMember, setNewMember] = useState({
    fullName: '',
    email: '',
    phone: '',
    password: '',
    dateOfBirth: '',
    gender: '',
    address: ''
  })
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
  const [sortField, setSortField] = useState('name')
  const [sortDirection, setSortDirection] = useState('asc')
  const [showSortDropdown, setShowSortDropdown] = useState(false)

  const fetchMembers = useCallback(async () => {
    if (!token) { setMembers(STATIC_MEMBERS); setPageLoading(false); return }
    try {
      const res = await staffApi.getMembers({ per_page: 100 })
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
        const res = await staffApi.getPlans()
        if (res.success && Array.isArray(res.data)) setApiPlans(res.data)
      } catch { /* ignore */ }
    }
    fetchPlans()
  }, [token])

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

  const requestAdminAuth = (action) => {
    setPendingAction(() => action)
    setShowAdminPasswordModal(true)
  }

  const handleAdminVerified = () => {
    setShowAdminPasswordModal(false)
    if (pendingAction) pendingAction()
    setPendingAction(null)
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
      await staffApi.createMember(payload)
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
      await staffApi.updateMember(selectedMember.id, payload)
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

  const [memberToDelete, setMemberToDelete] = useState(null)
  const [showDeleteMemberModal, setShowDeleteMemberModal] = useState(false)

  const doDeleteMember = async () => {
    if (!token || !memberToDelete) return
    try {
      await staffApi.deleteMember(memberToDelete.id)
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

  const handleViewMember = async (member) => {
    setSelectedMember(member)
    setShowMemberDetailsModal(true)
    if (token) {
      try {
        const res = await staffApi.getMember(member.id)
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
    setEditSelectedPlan('annual')
    setShowMemberDetailsModal(false)
    setShowEditMemberModal(true)
  }

  if (pageLoading) {
    return (
      <motion.div className="members-page" initial={{ opacity: 0 }} animate={{ opacity: 1 }}>
        <div style={{ padding: '20px' }}>
          {[1,2,3,4,5,6].map(i => (
            <div key={i} style={{ display: 'flex', gap: 16, alignItems: 'center', padding: '16px 0', borderBottom: '1px solid #f3f4f6' }}>
              <div style={{ width: 40, height: 40, borderRadius: '50%', background: '#e5e7eb' }} />
              <div style={{ flex: 1 }}>
                <div style={{ width: '30%', height: 14, background: '#e5e7eb', borderRadius: 6, marginBottom: 6 }} />
                <div style={{ width: '20%', height: 10, background: '#f3f4f6', borderRadius: 6 }} />
              </div>
            </div>
          ))}
        </div>
      </motion.div>
    )
  }

  return (
    <motion.div 
      className="members-page"
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.4 }}
    >
      <div className="members-toolbar">
        <div className="toolbar-left">
          <div className="filter-group">
            {filters.map((filter) => (
              <button
                key={filter}
                className={`filter-tab ${activeFilter === filter ? 'active' : ''}`}
                onClick={() => setActiveFilter(filter)}
              >
                {filter}
              </button>
            ))}
          </div>
        </div>
        <div className="toolbar-right">
          <div className="sort-dropdown-wrapper">
            <button className="sort-btn" onClick={() => setShowSortDropdown(!showSortDropdown)}>
              <SlidersHorizontal size={16} />
              <span>Sort</span>
            </button>
            {showSortDropdown && (
              <div className="dropdown-menu sort-menu">
                <button className={`dropdown-item ${sortField === 'name' ? 'active' : ''}`} onClick={() => handleSort('name')}>Name {sortField === 'name' && (sortDirection === 'asc' ? '↑' : '↓')}</button>
                <button className={`dropdown-item ${sortField === 'plan' ? 'active' : ''}`} onClick={() => handleSort('plan')}>Plan {sortField === 'plan' && (sortDirection === 'asc' ? '↑' : '↓')}</button>
                <button className={`dropdown-item ${sortField === 'status' ? 'active' : ''}`} onClick={() => handleSort('status')}>Status {sortField === 'status' && (sortDirection === 'asc' ? '↑' : '↓')}</button>
                <button className={`dropdown-item ${sortField === 'expiration' ? 'active' : ''}`} onClick={() => handleSort('expiration')}>End Date {sortField === 'expiration' && (sortDirection === 'asc' ? '↑' : '↓')}</button>
              </div>
            )}
          </div>
          <div className="branch-dropdown-wrapper">
            <div className="branch-dropdown">
              <span>GYM Members</span>
              <ChevronDown size={16} />
            </div>
          </div>
          <div className="view-toggle-group">
            <button 
              className={`view-toggle-btn ${viewMode === 'list' ? 'active' : ''}`}
              onClick={() => setViewMode('list')}
            >
              <List size={18} />
            </button>
            <button 
              className={`view-toggle-btn ${viewMode === 'grid' ? 'active' : ''}`}
              onClick={() => setViewMode('grid')}
            >
              <Grid3X3 size={18} />
            </button>
          </div>
          <button className="add-member-btn" onClick={() => setShowAddMemberModal(true)}>
            <Plus size={18} />
            <span>Add Member</span>
          </button>
        </div>
      </div>

      {viewMode === 'list' ? (
        <div className="members-table">
          <table>
            <thead>
              <tr>
                <th>Member</th>
                <th>Phone</th>
                <th>Plan</th>
                <th>Branch</th>
                <th>Status</th>
                <th>End date</th>
                <th></th>
              </tr>
            </thead>
            <tbody>
              {filteredMembers.map((member) => (
                <tr key={member.id} onClick={() => handleViewMember(member)} style={{ cursor: 'pointer' }}>
                  <td>
                    <div className="member-cell">
                      <div className="member-avatar">
                        {member.avatar_url
                          ? <img src={member.avatar_url} alt={`Profile picture of ${member.name}`} style={{ width: '100%', height: '100%', borderRadius: '50%', objectFit: 'cover' }} />
                          : member.avatar
                        }
                      </div>
                      <div className="member-info">
                        <span className="member-name">{member.name}</span>
                        <span className="member-email">{member.email}</span>
                      </div>
                    </div>
                  </td>
                  <td>{member.phone}</td>
                  <td>{member.plan}</td>
                  <td>{member.location}</td>
                  <td>
                    <span className={`status-badge ${member.status.toLowerCase()}`}>
                      {member.status}
                    </span>
                  </td>
                  <td>{member.expiration}</td>
                  <td>
                    <div className="action-buttons">
                      <button className="action-icon-btn" title="View" onClick={(e) => { e.stopPropagation(); handleViewMember(member) }}>
                        <Eye size={16} />
                      </button>
                      <button className="action-icon-btn" title="Edit" onClick={(e) => { e.stopPropagation(); handleEditMember(member) }}>
                        <Pencil size={16} />
                      </button>
                      <button className="action-icon-btn delete" title="Delete" onClick={(e) => { e.stopPropagation(); handleDeleteMember(member) }}>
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
        <div className="members-grid">
          {filteredMembers.map((member) => (
            <div key={member.id} className="member-card" onClick={() => handleViewMember(member)} style={{ cursor: 'pointer' }}>
              <div className="card-header">
                <div className="member-avatar">
                  {member.avatar_url
                    ? <img src={member.avatar_url} alt={`Profile picture of ${member.name}`} style={{ width: '100%', height: '100%', borderRadius: '50%', objectFit: 'cover' }} />
                    : member.avatar
                  }
                </div>
                <div className="card-content">
                  <div className="member-name">{member.name}</div>
                  <div className="member-role">Member</div>
                </div>
                <button className="action-btn-icon" onClick={(e) => e.stopPropagation()}>
                  <MoreVertical size={18} />
                </button>
              </div>
              <div className="card-body">
                <div className="card-row">
                  <Mail size={16} />
                  <span>{member.email}</span>
                </div>
                <div className="card-row">
                  <Phone size={16} />
                  <span>{member.phone}</span>
                </div>
                <div className="card-row">
                  <MapPin size={16} />
                  <span>{member.location || 'No Branch'}</span>
                </div>
              </div>
              <div className="card-footer">
                <span className="plan-name">{member.plan}</span>
                <span className={`status-badge ${member.status.toLowerCase()}`}>
                  {member.status}
                </span>
              </div>
            </div>
          ))}
        </div>
      )}

      {showAddMemberModal && (
        <div className="modal-overlay" onClick={() => setShowAddMemberModal(false)}>
          <div className="modal-container add-member-modal" onClick={(e) => e.stopPropagation()}>
            <div className="modal-header-simple">
              <h2>Add New Member</h2>
              <button className="close-modal-btn" onClick={() => setShowAddMemberModal(false)}>
                <X size={20} />
              </button>
            </div>
            
            <div className="modal-body-scroll">
              <div className="photo-upload-section">
                <span className="photo-label">Member Photo</span>
                <div className="photo-upload-row">
                  <div className="photo-placeholder-circle" style={newMemberPhoto ? { overflow: 'hidden' } : {}}>
                    {newMemberPhoto ? <img src={newMemberPhoto} alt="Preview" style={{ width: '100%', height: '100%', objectFit: 'cover', borderRadius: '50%' }} /> : <Image size={28} />}
                  </div>
                  <div className="photo-upload-content">
                    <input type="file" ref={newMemberFileRef} accept="image/png,image/jpeg,image/gif" style={{ display: 'none' }} onChange={(e) => { if (e.target.files[0]) { setNewMemberFile(e.target.files[0]); setNewMemberPhoto(URL.createObjectURL(e.target.files[0])) } }} />
                    <div className="photo-actions">
                      <button className="upload-btn" onClick={() => newMemberFileRef.current?.click()}>
                        <Upload size={16} />
                        <span>Upload</span>
                      </button>
                      <button className="camera-btn" onClick={() => setShowWebcam('newMember')}>
                        <Camera size={16} />
                        <span>Open Camera</span>
                      </button>
                    </div>
                    <span className="photo-hint">Min 400×400px, JPG or PNG format.</span>
                  </div>
                </div>
              </div>

              <div className="form-section-member">
                <div className="section-header-member">
                  <div className="section-icon-circle">
                    <User size={18} />
                  </div>
                  <div>
                    <h3>Personal Information</h3>
                    <p>Provide accurate personal details to ensure proper identification and communication.</p>
                  </div>
                </div>
                
                <div className="form-row">
                  <div className="form-group">
                    <label>Full Name</label>
                    <input 
                      type="text" 
                      placeholder="John Doe"
                      value={newMember.fullName}
                      onChange={(e) => handleFieldChange('fullName', e.target.value)}
                      style={formErrors.fullName ? { borderColor: '#dc2626' } : {}}
                    />
                    {formErrors.fullName && <span style={{ color: '#dc2626', fontSize: '12px', marginTop: '4px', display: 'block' }}>{formErrors.fullName}</span>}
                  </div>
                  <div className="form-group">
                    <label>Email Address</label>
                    <input 
                      type="email" 
                      placeholder="john.doe@email.com"
                      value={newMember.email}
                      onChange={(e) => handleFieldChange('email', e.target.value)}
                      style={formErrors.email ? { borderColor: '#dc2626' } : {}}
                    />
                    {formErrors.email && <span style={{ color: '#dc2626', fontSize: '12px', marginTop: '4px', display: 'block' }}>{formErrors.email}</span>}
                  </div>
                </div>

                <div className="form-row">
                  <div className="form-group">
                    <label>Password</label>
                    <div className="password-input-wrapper">
                      <input 
                        type={showPassword ? 'text' : 'password'} 
                        placeholder="Min 8 characters"
                        value={newMember.password}
                        onChange={(e) => handleFieldChange('password', e.target.value)}
                        style={formErrors.password ? { borderColor: '#dc2626' } : {}}
                      />
                      <button type="button" className="password-toggle-btn" onClick={() => setShowPassword(!showPassword)}>
                        {showPassword ? <EyeOff size={18} /> : <Eye size={18} />}
                      </button>
                    </div>
                    {formErrors.password && <span style={{ color: '#dc2626', fontSize: '12px', marginTop: '4px', display: 'block' }}>{formErrors.password}</span>}
                  </div>
                  <div className="form-group">
                    <label>Phone Number</label>
                    <input 
                      type="tel" 
                      placeholder="+63 9XX XXX XXXX"
                      value={newMember.phone}
                      onChange={(e) => handleFieldChange('phone', e.target.value)}
                      style={formErrors.phone ? { borderColor: '#dc2626' } : {}}
                    />
                    {formErrors.phone && <span style={{ color: '#dc2626', fontSize: '12px', marginTop: '4px', display: 'block' }}>{formErrors.phone}</span>}
                  </div>
                </div>

                <div className="form-row">
                  <div className="form-group">
                    <label>Date of Birth</label>
                    <input 
                      type="date" 
                      value={newMember.dateOfBirth}
                      onChange={(e) => setNewMember({...newMember, dateOfBirth: e.target.value})}
                    />
                  </div>
                  <div className="form-group">
                    <label>Gender</label>
                    <select 
                      value={newMember.gender}
                      onChange={(e) => setNewMember({...newMember, gender: e.target.value})}
                    >
                      <option value="">Select a gender</option>
                      <option value="male">Male</option>
                      <option value="female">Female</option>
                      <option value="other">Other</option>
                    </select>
                  </div>
                </div>

                <div className="form-group form-group-full">
                  <label>Address (Optional)</label>
                  <input 
                    type="text" 
                    placeholder="Street Address, City, State, ZIP"
                    value={newMember.address}
                    onChange={(e) => setNewMember({...newMember, address: e.target.value})}
                  />
                </div>
              </div>

              <div className="form-section-member">
                <div className="section-header-member">
                  <div className="section-icon-circle">
                    <CreditCard size={18} />
                  </div>
                  <div>
                    <h3>Membership Plan</h3>
                    <p>Select the appropriate membership plan for the member.</p>
                  </div>
                </div>
                
                <label className="plan-tier-label">Choose Tier</label>
                <div className="plan-options-grid">
                  {apiPlans.map((plan) => (
                    <div 
                      key={plan.id} 
                      className={`plan-option ${selectedPlan === String(plan.id) ? 'selected' : ''}`}
                      onClick={() => setSelectedPlan(String(plan.id))}
                    >
                      <div className="plan-option-radio">
                        <div className={`radio-circle ${selectedPlan === String(plan.id) ? 'active' : ''}`}></div>
                      </div>
                      <div className="plan-option-info">
                        <span className="plan-option-name">{plan.name}</span>
                        <span className="plan-option-price">₱{parseFloat(plan.price).toLocaleString()} / {plan.duration_days} days</span>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            </div>

            <div className="modal-footer">
              <button className="cancel-btn" onClick={() => setShowAddMemberModal(false)}>Close</button>
              <button className="submit-btn" onClick={handleSaveNewMember} disabled={saving}>{saving ? 'Saving...' : 'Add Member'}</button>
            </div>
          </div>
        </div>
      )}

      {showMemberDetailsModal && selectedMember && (
        <div className="modal-overlay" onClick={() => setShowMemberDetailsModal(false)}>
          <div className="modal-container member-details-modal" onClick={(e) => e.stopPropagation()}>
            <div className="modal-header-simple">
              <h2>Member Details</h2>
              <button className="close-modal-btn" onClick={() => setShowMemberDetailsModal(false)}>
                <X size={20} />
              </button>
            </div>
            
            <div className="modal-body-scroll">
              <div className="member-profile-header">
                <div className="member-profile-avatar-wrapper">
                  <div className="member-profile-avatar">
                    {selectedMember.avatar_url
                      ? <img src={selectedMember.avatar_url} alt={`Profile picture of ${selectedMember.name}`} style={{ width: '100%', height: '100%', borderRadius: '50%', objectFit: 'cover' }} />
                      : selectedMember.avatar
                    }
                  </div>
                  <span className="status-dot active"></span>
                </div>
                <div className="member-profile-info">
                  <h3>{selectedMember.name}</h3>
                  <div className="member-profile-meta">
                    <Dumbbell size={14} className="meta-icon" />
                    <span>Gym Member</span>
                  </div>
                </div>
                <div className="member-profile-actions">
                  <button className="edit-profile-btn" onClick={() => handleEditMember(selectedMember)}>
                    <Pencil size={14} />
                    <span>Edit Profile</span>
                  </button>
                  <button className="deactivate-btn">
                    <X size={14} />
                    <span>Deactivate</span>
                  </button>
                </div>
              </div>

              <div className="member-details-grid">
                <div className="member-details-left">
                  <div className="section-header-member">
                    <div className="section-icon-circle-blue">
                      <User size={16} />
                    </div>
                    <div>
                      <h4>Personal Infomation</h4>
                      <p className="section-subtitle">Basic info for identification and communication.</p>
                    </div>
                  </div>
                  <div className="personal-info-grid">
                    <div className="detail-item">
                      <span className="detail-label">Full Name</span>
                      <span className="detail-value">{selectedMember.name}</span>
                    </div>
                    <div className="detail-item">
                      <span className="detail-label">Email Address</span>
                      <span className="detail-value">{selectedMember.email}</span>
                    </div>
                    <div className="detail-item">
                      <span className="detail-label">Phone Number</span>
                      <span className="detail-value">{selectedMember.phone || 'N/A'}</span>
                    </div>
                    <div className="detail-item">
                      <span className="detail-label">Branch</span>
                      <span className="detail-value">{selectedMember.location || 'N/A'}</span>
                    </div>
                    <div className="detail-item">
                      <span className="detail-label">Date of Birth</span>
                      <span className="detail-value">{selectedMember.dateOfBirth ? new Date(selectedMember.dateOfBirth).toLocaleDateString('en-US', { month: 'long', day: 'numeric', year: 'numeric' }) : 'N/A'}</span>
                    </div>
                    <div className="detail-item">
                      <span className="detail-label">Gender</span>
                      <span className="detail-value">{selectedMember.gender ? selectedMember.gender.charAt(0).toUpperCase() + selectedMember.gender.slice(1) : 'N/A'}</span>
                    </div>
                  </div>
                  <div className="detail-item-address">
                    <span className="detail-label">Address</span>
                    <span className="detail-value">{selectedMember.address || 'N/A'}</span>
                  </div>
                </div>

                <div className="member-details-right">
                  <div className="section-header-member">
                    <div className="section-icon-circle-blue">
                      <CreditCard size={16} />
                    </div>
                    <div>
                      <h4>Membership Plan</h4>
                      <p className="section-subtitle">Subscription type, duration, and access level.</p>
                    </div>
                  </div>
                  <div className="membership-plan-card">
                    {selectedMember.plan !== 'No Plan' ? (
                      <>
                        <div className="plan-info-row">
                          <div className="plan-info-item">
                            <span className="plan-info-label">CURRENT PLAN</span>
                            <span className="plan-info-value plan-name">{selectedMember.plan} {selectedMember.planDuration && <span className="plan-duration">/{selectedMember.planDuration}</span>}</span>
                          </div>
                          <div className="plan-info-item plan-info-right">
                            <span className="plan-info-label">EXPIRES ON</span>
                            <span className="plan-info-value">{selectedMember.planEnd ? new Date(selectedMember.planEnd).toLocaleDateString('en-US', { month: 'long', day: 'numeric', year: 'numeric' }) : 'N/A'}</span>
                          </div>
                        </div>
                        {(() => {
                          const start = selectedMember.planStart ? new Date(selectedMember.planStart) : null
                          const end = selectedMember.planEnd ? new Date(selectedMember.planEnd) : null
                          const now = new Date()
                          const usage = start && end ? Math.min(100, Math.round(((now - start) / (end - start)) * 100)) : 0
                          return (
                            <>
                              <div className="plan-usage-row">
                                <span className="usage-label">USAGE</span>
                                <span className="usage-percent">{usage}%</span>
                              </div>
                              <div className="usage-bar">
                                <div className="usage-fill" style={{ width: `${usage}%` }}></div>
                              </div>
                            </>
                          )
                        })()}
                        <div className="plan-footer-row">
                          <span className="member-id-tag">#GF-{String(selectedMember.id).padStart(4, '0')}</span>
                          <button className="extend-plan-btn" onClick={() => handleEditMember(selectedMember)}>Extend Plan</button>
                        </div>
                      </>
                    ) : (
                      <div style={{ padding: '20px', textAlign: 'center', color: '#9ca3af' }}>
                        <p>No active membership plan</p>
                      </div>
                    )}
                  </div>
                </div>
              </div>

              <div className="attendance-history-section">
                <div className="section-header-member">
                  <div className="section-icon-circle-blue">
                    <Calendar size={16} />
                  </div>
                  <div>
                    <h4>Attendance History</h4>
                    <p className="section-subtitle">Record of member check-ins, check-outs, and visit activity.</p>
                  </div>
                </div>
                <div className="attendance-history-table">
                  <table>
                    <thead>
                      <tr>
                        <th>Date of Check-ins</th>
                        <th>Time In</th>
                        <th>Time Out</th>
                        <th>Duration</th>
                      </tr>
                    </thead>
                    <tbody>
                      {(selectedMember.rawAttendance && selectedMember.rawAttendance.length > 0) ? (
                        selectedMember.rawAttendance.slice(0, 10).map((a, i) => {
                          const cin = a.check_in_time ? new Date(a.check_in_time) : null
                          const cout = a.check_out_time ? new Date(a.check_out_time) : null
                          const dur = cin && cout ? Math.round((cout - cin) / 60000) : null
                          const durStr = dur ? (dur >= 60 ? `${Math.floor(dur/60)} hr${Math.floor(dur/60)>1?'s':''} ${dur%60} mins` : `${dur} mins`) : '-'
                          return (
                            <tr key={a.id || i}>
                              <td>{cin ? cin.toLocaleDateString('en-US', { month: 'short', day: '2-digit', year: 'numeric' }) : '-'}</td>
                              <td><span className="time-in">{cin ? cin.toLocaleTimeString('en-US', { hour: 'numeric', minute: '2-digit' }) : '-'}</span></td>
                              <td><span className="time-out">{cout ? cout.toLocaleTimeString('en-US', { hour: 'numeric', minute: '2-digit' }) : '-'}</span></td>
                              <td>{durStr}</td>
                            </tr>
                          )
                        })
                      ) : (
                        <tr><td colSpan="4" style={{ textAlign: 'center', color: '#9ca3af', padding: 20 }}>No attendance records</td></tr>
                      )}
                    </tbody>
                  </table>
                </div>
              </div>
            </div>

            <div className="modal-footer-center">
              <button className="close-btn-primary" onClick={() => setShowMemberDetailsModal(false)}>Close</button>
            </div>
          </div>
        </div>
      )}

      {showEditMemberModal && (
        <div className="modal-overlay" onClick={() => setShowEditMemberModal(false)}>
          <div className="modal-container add-member-modal" onClick={(e) => e.stopPropagation()}>
            <div className="modal-header-simple">
              <h2>Edit Member Details</h2>
              <button className="close-modal-btn" onClick={() => setShowEditMemberModal(false)}>
                <X size={20} />
              </button>
            </div>
            
            <div className="modal-body-scroll">
              <div className="photo-upload-section">
                <span className="photo-label">Member Photo</span>
                <div className="photo-upload-row">
                  <div className="photo-placeholder-circle has-image" style={(editMemberPhoto || selectedMember?.avatar_url) ? { overflow: 'hidden' } : {}}>
                    {editMemberPhoto ? <img src={editMemberPhoto} alt="Preview" style={{ width: '100%', height: '100%', objectFit: 'cover', borderRadius: '50%' }} /> : selectedMember?.avatar_url ? <img src={selectedMember.avatar_url} alt={`Profile picture of ${selectedMember?.name || 'member'}`} style={{ width: '100%', height: '100%', objectFit: 'cover', borderRadius: '50%' }} /> : (editMember.fullName ? editMember.fullName.split(' ').map(n => n[0]).join('') : 'M')}
                  </div>
                  <div className="photo-upload-content">
                    <input type="file" ref={editMemberFileRef} accept="image/png,image/jpeg,image/gif" style={{ display: 'none' }} onChange={(e) => { if (e.target.files[0]) { setEditMemberFile(e.target.files[0]); setEditMemberPhoto(URL.createObjectURL(e.target.files[0])) } }} />
                    <div className="photo-actions">
                      <button className="upload-btn" onClick={() => editMemberFileRef.current?.click()}>
                        <Upload size={16} />
                        <span>Upload</span>
                      </button>
                      <button className="camera-btn" onClick={() => setShowWebcam('editMember')}>
                        <Camera size={16} />
                        <span>Open Camera</span>
                      </button>
                    </div>
                    <span className="photo-hint">Min 400×400px, JPG or PNG format.</span>
                  </div>
                </div>
              </div>

              <div className="form-section-member">
                <div className="section-header-member">
                  <div className="section-icon-circle">
                    <User size={18} />
                  </div>
                  <div>
                    <h3>Personal Infomation</h3>
                    <p>Provide accurate personal details to ensure proper identification and communication.</p>
                  </div>
                </div>
                
                <div className="form-row">
                  <div className="form-group">
                    <label>Full Name</label>
                    <input 
                      type="text" 
                      value={editMember.fullName}
                      onChange={(e) => setEditMember({...editMember, fullName: e.target.value})}
                    />
                  </div>
                  <div className="form-group">
                    <label>Email Address</label>
                    <input 
                      type="email" 
                      value={editMember.email}
                      onChange={(e) => setEditMember({...editMember, email: e.target.value})}
                    />
                  </div>
                </div>

                <div className="form-row">
                  <div className="form-group">
                    <label>Phone Number</label>
                    <input 
                      type="tel" 
                      placeholder="+63 9XX XXX XXXX"
                      value={editMember.phone || ''}
                      onChange={(e) => setEditMember({...editMember, phone: e.target.value})}
                    />
                  </div>
                  <div className="form-group">
                    <label>Date of Birth</label>
                    <input 
                      type="date" 
                      value={editMember.dateOfBirth}
                      onChange={(e) => setEditMember({...editMember, dateOfBirth: e.target.value})}
                    />
                  </div>
                </div>

                <div className="form-row">
                  <div className="form-group">
                    <label>Gender</label>
                    <select 
                      value={editMember.gender}
                      onChange={(e) => setEditMember({...editMember, gender: e.target.value})}
                    >
                      <option value="">Select a gender</option>
                      <option value="male">Male</option>
                      <option value="female">Female</option>
                      <option value="other">Other</option>
                    </select>
                  </div>
                  <div className="form-group">
                    <label>Address (Optional)</label>
                    <input 
                      type="text" 
                      value={editMember.address}
                      onChange={(e) => setEditMember({...editMember, address: e.target.value})}
                    />
                  </div>
                </div>
              </div>

              <div className="form-section-member">
                <div className="section-header-member">
                  <div className="section-icon-circle">
                    <CreditCard size={18} />
                  </div>
                  <div>
                    <h3>Membership Plan</h3>
                    <p>Select the appropriate membership plan for the member.</p>
                  </div>
                </div>
                
                <label className="plan-tier-label">Choose Tier</label>
                <div className="plan-options-grid">
                  {apiPlans.map((plan) => (
                    <div 
                      key={plan.id} 
                      className={`plan-option ${editSelectedPlan === String(plan.id) ? 'selected' : ''}`}
                      onClick={() => setEditSelectedPlan(String(plan.id))}
                    >
                      <div className="plan-option-radio">
                        <div className={`radio-circle ${editSelectedPlan === String(plan.id) ? 'active' : ''}`}></div>
                      </div>
                      <div className="plan-option-info">
                        <span className="plan-option-name">{plan.name}</span>
                        <span className="plan-option-price">₱{parseFloat(plan.price).toLocaleString()} / {plan.duration_days} days</span>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            </div>

            <div className="modal-footer">
              <button className="cancel-btn" onClick={() => setShowEditMemberModal(false)}>Close</button>
              <button className="submit-btn" onClick={handleSaveEditMember} disabled={saving}>{saving ? 'Updating...' : 'Update Member'}</button>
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
        <div className="modal-overlay" onClick={() => setShowDeleteMemberModal(false)}>
          <div className="modal-container delete-modal" onClick={(e) => e.stopPropagation()}>
            <div className="delete-modal-content">
              <div className="delete-icon">
                <Trash2 size={24} />
              </div>
              <h3>Delete Member</h3>
              <p>Are you sure you want to delete <strong>{memberToDelete.name}</strong>? This action cannot be undone.</p>
              <div className="delete-modal-actions">
                <button className="cancel-btn" onClick={() => setShowDeleteMemberModal(false)}>Cancel</button>
                <button className="delete-confirm-btn" onClick={confirmDeleteMember}>Delete</button>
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

export default StaffMembers
