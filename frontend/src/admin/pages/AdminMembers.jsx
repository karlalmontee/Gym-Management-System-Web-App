import { useState, useEffect, useCallback, useRef } from 'react'
import { createPortal } from 'react-dom'
import { Plus, Mail, Phone, MoreVertical, Grid3X3, List, ChevronDown, SlidersHorizontal, X, Upload, Camera, User, CreditCard, Calendar, Image, MapPin, Pencil, Clock, Dumbbell, Eye, EyeOff, Trash2 } from 'lucide-react'
import { motion } from 'framer-motion'
import { useSearchParams } from 'react-router-dom'
import adminApi from '../../api/adminApi'
import { useAuth } from '../../context/AuthContext'
import WebcamCapture from '../../shared/WebcamCapture'
import './AdminMembers.css'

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
    planStatus: membership?.status ?? '',
    status: membership ? (membership.status.charAt(0).toUpperCase() + membership.status.slice(1)) : (m.status ?? 'No Plan'),
    expiration: membership?.end_date ? new Date(membership.end_date).toLocaleDateString('en-US', { month: 'short', day: '2-digit', year: 'numeric' }) : (m.expiration ?? ''),
    location: m.branch?.name ?? m.location ?? '',
    branch_id: m.branch_id ?? m.branch?.id ?? '',
    avatar: m.name ? m.name.split(' ').map(n => n[0]).join('').toUpperCase().slice(0, 2) : '??',
    created_at: m.created_at ?? '',
    rawAttendance: m.attendance ?? [],
    avatar_url: m.avatar_url ?? null,
    emergency_contact_name: m.emergency_contact_name ?? '',
    emergency_contact_phone: m.emergency_contact_phone ?? '',
    emergency_contact_relationship: m.emergency_contact_relationship ?? '',
    role: m.role ?? 'member',
  }
}

function AdminMembers() {
  const [searchParams] = useSearchParams()
  const urlSearch = searchParams.get('search') || ''
  const { backendOnline, token } = useAuth()
  const [members, setMembers] = useState(null)
  const [isLive, setIsLive] = useState(false)
  const [pageLoading, setPageLoading] = useState(true)
  const [activeFilter, setActiveFilter] = useState('All')
  const [viewMode, setViewMode] = useState('list')
  const [showAddMemberModal, setShowAddMemberModal] = useState(false)
  const [showMemberDetailsModal, setShowMemberDetailsModal] = useState(false)
  const [selectedMember, setSelectedMember] = useState(null)
  const [showEditMemberModal, setShowEditMemberModal] = useState(false)
  const [editMember, setEditMember] = useState({ fullName: '', email: '', phone: '', dateOfBirth: '', gender: '', address: '', role: 'member', branch_id: '' })
  const [editSelectedPlan, setEditSelectedPlan] = useState('')
  const [selectedPlan, setSelectedPlan] = useState('')
  const [newMember, setNewMember] = useState({ fullName: '', email: '', phone: '', dateOfBirth: '', gender: '', address: '', branch: '', password: '' })
  const [showPassword, setShowPassword] = useState(false)
  const [formErrors, setFormErrors] = useState({})
  const [saving, setSaving] = useState(false)
  const [newMemberPhoto, setNewMemberPhoto] = useState(null)
  const [editMemberPhoto, setEditMemberPhoto] = useState(null)
  const [newMemberFile, setNewMemberFile] = useState(null)
  const [editMemberFile, setEditMemberFile] = useState(null)
  const newMemberFileRef = useRef(null)
  const editMemberFileRef = useRef(null)
  const [showWebcam, setShowWebcam] = useState(null)
  const [apiPlans, setApiPlans] = useState([])
  const [apiBranches, setApiBranches] = useState([])
  const [sortField, setSortField] = useState('name')
  const [sortDirection, setSortDirection] = useState('asc')
  const [showSortDropdown, setShowSortDropdown] = useState(false)
  const [branchFilter, setBranchFilter] = useState('All Branches')
  const [showBranchDropdown, setShowBranchDropdown] = useState(false)

  const fetchMembers = useCallback(async () => {
    if (!token) {
      setMembers(STATIC_MEMBERS)
      setPageLoading(false)
      return
    }
    try {
      const res = await adminApi.getMembers({ per_page: 100 })
      if (res.success) {
        setMembers((res.data.data ?? res.data).map(normalizeMember))
        setIsLive(true)
      } else {
        setMembers(STATIC_MEMBERS)
      }
    } catch {
      setMembers(STATIC_MEMBERS)
      setIsLive(false)
    } finally {
      setPageLoading(false)
    }
  }, [token, backendOnline])

  const fetchPlans = useCallback(async () => {
    if (!token) return
    try {
      const res = await adminApi.getPlans()
      if (res.success) setApiPlans(res.data)
    } catch { /* keep empty */ }
  }, [token, backendOnline])

  const fetchBranches = useCallback(async () => {
    if (!token) return
    try {
      const res = await adminApi.getBranches()
      if (res.success) {
        const sorted = [...res.data].sort((a, b) => a.name.localeCompare(b.name))
        setApiBranches(sorted)
      }
    } catch { /* keep empty */ }
  }, [token])

  useEffect(() => { fetchMembers(); fetchPlans(); fetchBranches() }, [fetchMembers, fetchPlans, fetchBranches])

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

  const membersList = members ?? []
  const filteredMembers = (activeFilter === 'All'
    ? membersList
    : membersList.filter(m => m.status === activeFilter)
  ).filter(m => branchFilter === 'All Branches' || m.location === branchFilter)
  .filter(m => !urlSearch || m.name?.toLowerCase().includes(urlSearch.toLowerCase()) || m.email?.toLowerCase().includes(urlSearch.toLowerCase()))
    .sort((a, b) => {
      let valA = a[sortField] ?? ''
      let valB = b[sortField] ?? ''
      if (typeof valA === 'string') valA = valA.toLowerCase()
      if (typeof valB === 'string') valB = valB.toLowerCase()
      if (valA < valB) return sortDirection === 'asc' ? -1 : 1
      if (valA > valB) return sortDirection === 'asc' ? 1 : -1
      return 0
    })

  const uniqueBranches = [...new Set(membersList.map(m => m.location).filter(Boolean))].sort()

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
    if (isLive) {
      try {
        const res = await adminApi.getMember(member.id)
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
    setSelectedMember(member)
    setEditMember({
      fullName: member.name,
      email: member.email,
      phone: member.phone,
      dateOfBirth: member.dateOfBirth || '',
      gender: member.gender || '',
      address: member.address || '',
      role: member.role || 'member',
      branch_id: member.branch_id || ''
    })
    // Pre-fill the current plan if the member has one
    const currentPlanName = member.plan
    if (currentPlanName && currentPlanName !== 'No Plan') {
      const matchingPlan = apiPlans.find(p => p.name === currentPlanName)
      setEditSelectedPlan(matchingPlan ? matchingPlan.id : '')
    } else {
      setEditSelectedPlan('')
    }
    setShowMemberDetailsModal(false)
    setShowEditMemberModal(true)
  }

  const validateNewMemberField = (field, value) => {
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
      default:
        break
    }
    return error
  }

  const handleNewMemberChange = (field, value) => {
    // For phone: only allow digits, +, -, (, ), spaces and limit length
    if (field === 'phone') {
      const cleaned = value.replace(/[^\d+\-() ]/g, '')
      if (cleaned.replace(/\D/g, '').length > 13) return
      value = cleaned
    }
    // For name: allow only letters, spaces, hyphens, apostrophes
    if (field === 'fullName') {
      value = value.replace(/[^a-zA-Z\s\-'.]/g, '')
    }
    setNewMember(prev => ({ ...prev, [field]: value }))
    const error = validateNewMemberField(field, value)
    setFormErrors(prev => ({ ...prev, [field]: error }))
  }

  const handleSaveNewMember = async () => {
    if (!isLive) { setShowAddMemberModal(false); return }
    // Validate all fields before saving
    const errors = {}
    const nameErr = validateNewMemberField('fullName', newMember.fullName)
    if (nameErr) errors.fullName = nameErr
    const emailErr = validateNewMemberField('email', newMember.email)
    if (emailErr) errors.email = emailErr
    const phoneErr = validateNewMemberField('phone', newMember.phone)
    if (phoneErr) errors.phone = phoneErr
    const passErr = validateNewMemberField('password', newMember.password)
    if (passErr) errors.password = passErr
    if (Object.keys(errors).length > 0) {
      setFormErrors(errors)
      return
    }
    setFormErrors({})
    setSaving(true)
    try {
      const payload = new FormData()
      payload.append('name', newMember.fullName)
      payload.append('email', newMember.email)
      if (newMember.password) payload.append('password', newMember.password)
      if (newMember.phone) payload.append('phone', newMember.phone)
      if (selectedPlan) payload.append('plan_id', selectedPlan)
      if (newMember.branch) payload.append('branch_id', newMember.branch)
      if (newMemberFile) payload.append('photo', newMemberFile)
      await adminApi.createMember(payload)
      setShowAddMemberModal(false)
      setNewMember({ fullName: '', email: '', phone: '', dateOfBirth: '', gender: '', address: '', branch: '', password: '' })
      setSelectedPlan('')
      setNewMemberPhoto(null)
      setNewMemberFile(null)
      await fetchMembers()
    } catch (err) {
      alert(err.response?.data?.message ?? 'Failed to create member.')
    } finally { setSaving(false) }
  }

  const handleSaveEditMember = async () => {
    if (!isLive || !selectedMember) { setShowEditMemberModal(false); return }
    setSaving(true)
    try {
      const payload = new FormData()
      payload.append('name', editMember.fullName)
      payload.append('email', editMember.email)
      if (editMember.phone) payload.append('phone', editMember.phone)
      if (editMember.gender) payload.append('gender', editMember.gender)
      if (editMember.dateOfBirth) payload.append('date_of_birth', editMember.dateOfBirth)
      if (editMember.address) payload.append('address', editMember.address)
      if (editMember.role) payload.append('role', editMember.role)
      if (editMember.branch_id) payload.append('branch_id', editMember.branch_id)
      if (editSelectedPlan) payload.append('plan_id', editSelectedPlan)
      if (editMemberFile) payload.append('photo', editMemberFile)
      await adminApi.updateMember(selectedMember.id, payload)
      setShowEditMemberModal(false)
      setEditMemberPhoto(null)
      setEditMemberFile(null)
      await fetchMembers()
    } catch (err) {
      alert(err.response?.data?.message ?? 'Failed to update member.')
    } finally { setSaving(false) }
  }

  const handleDeleteMember = async (member) => {
    if (!isLive) return
    if (!window.confirm(`Delete ${member.name}?`)) return
    try {
      await adminApi.deleteMember(member.id)
      await fetchMembers()
    } catch (err) {
      alert(err.response?.data?.message ?? 'Failed to delete member.')
    }
  }

  if (pageLoading) {
    return (
      <motion.div className="members-page" initial={{ opacity: 0 }} animate={{ opacity: 1 }}>
        <div className="members-toolbar">
          <div className="toolbar-left">
            <div className="filter-group">
              {['All', 'Active', 'Expiring', 'Expired'].map(f => (
                <button key={f} className={`filter-tab ${f === 'All' ? 'active' : ''}`}>{f}</button>
              ))}
            </div>
          </div>
        </div>
        <div style={{ padding: '20px' }}>
          {[1, 2, 3, 4, 5, 6].map(i => (
            <div key={i} style={{ display: 'flex', gap: 16, alignItems: 'center', padding: '16px 0', borderBottom: '1px solid #f3f4f6' }}>
              <div style={{ width: 40, height: 40, borderRadius: '50%', background: '#e5e7eb' }} />
              <div style={{ flex: 1 }}>
                <div style={{ width: '30%', height: 14, background: '#e5e7eb', borderRadius: 6, marginBottom: 6 }} />
                <div style={{ width: '20%', height: 10, background: '#f3f4f6', borderRadius: 6 }} />
              </div>
              <div style={{ width: '15%', height: 14, background: '#f3f4f6', borderRadius: 6 }} />
              <div style={{ width: '10%', height: 24, background: '#e5e7eb', borderRadius: 12 }} />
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
            <button className="sort-btn" onClick={() => { setShowSortDropdown(!showSortDropdown); setShowBranchDropdown(false) }}>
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
            <div className="branch-dropdown" onClick={() => { setShowBranchDropdown(!showBranchDropdown); setShowSortDropdown(false) }}>
              <span>{branchFilter}</span>
              <ChevronDown size={16} />
            </div>
            {showBranchDropdown && (
              <div className="dropdown-menu branch-menu">
                <button className={`dropdown-item ${branchFilter === 'All Branches' ? 'active' : ''}`} onClick={() => { setBranchFilter('All Branches'); setShowBranchDropdown(false) }}>All Branches</button>
                {uniqueBranches.map(branch => (
                  <button key={branch} className={`dropdown-item ${branchFilter === branch ? 'active' : ''}`} onClick={() => { setBranchFilter(branch); setShowBranchDropdown(false) }}>{branch}</button>
                ))}
              </div>
            )}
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
                <th>Actions</th>
              </tr>
            </thead>
            <tbody>
              {filteredMembers.map((member) => (
                <tr key={member.id}>
                  <td>
                    <div className="member-cell">
                      <div className="member-avatar">
                        {member.avatar_url
                          ? <img src={member.avatar_url} alt={`Profile picture of ${member.name}`} style={{ width: '100%', height: '100%', borderRadius: '50%', objectFit: 'cover' }} />
                          : getInitials(member.name)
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
            <div key={member.id} className="member-card">
              <div className="card-header">
                <div className="member-avatar">
                  {member.avatar_url
                    ? <img src={member.avatar_url} alt={`Profile picture of ${member.name}`} style={{ width: '100%', height: '100%', borderRadius: '50%', objectFit: 'cover' }} />
                    : getInitials(member.name)
                  }
                </div>
                <div className="card-content">
                  <div className="member-name">{member.name}</div>
                  <div className="member-role">Member</div>
                </div>
                <div className="action-buttons">
                  <button className="action-icon-btn" title="View" onClick={() => handleViewMember(member)}>
                    <Eye size={16} />
                  </button>
                  <button className="action-icon-btn" title="Edit" onClick={() => handleEditMember(member)}>
                    <Pencil size={16} />
                  </button>
                  <button className="action-icon-btn delete" title="Delete" onClick={() => handleDeleteMember(member)}>
                    <Trash2 size={16} />
                  </button>
                </div>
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
      {showAddMemberModal && createPortal(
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
                    <h3>Personal Infomation</h3>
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
                      onChange={(e) => handleNewMemberChange('fullName', e.target.value)}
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
                      onChange={(e) => handleNewMemberChange('email', e.target.value)}
                      style={formErrors.email ? { borderColor: '#dc2626' } : {}}
                    />
                    {formErrors.email && <span style={{ color: '#dc2626', fontSize: '12px', marginTop: '4px', display: 'block' }}>{formErrors.email}</span>}
                  </div>
                </div>

                <div className="form-row">
                  <div className="form-group">
                    <label>Phone Number</label>
                    <input
                      type="tel"
                      placeholder="+63 9XX XXX XXXX"
                      value={newMember.phone}
                      onChange={(e) => handleNewMemberChange('phone', e.target.value)}
                      style={formErrors.phone ? { borderColor: '#dc2626' } : {}}
                    />
                    {formErrors.phone && <span style={{ color: '#dc2626', fontSize: '12px', marginTop: '4px', display: 'block' }}>{formErrors.phone}</span>}
                  </div>
                  <div className="form-group">
                    <label>Date of Birth</label>
                    <input
                      type="date"
                      placeholder="mm/dd/yyyy"
                      value={newMember.dateOfBirth}
                      onChange={(e) => setNewMember({ ...newMember, dateOfBirth: e.target.value })}
                    />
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
                        onChange={(e) => handleNewMemberChange('password', e.target.value)}
                        style={formErrors.password ? { borderColor: '#dc2626' } : {}}
                      />
                      <button type="button" className="password-toggle-btn" onClick={() => setShowPassword(!showPassword)}>
                        {showPassword ? <EyeOff size={18} /> : <Eye size={18} />}
                      </button>
                    </div>
                    {formErrors.password && <span style={{ color: '#dc2626', fontSize: '12px', marginTop: '4px', display: 'block' }}>{formErrors.password}</span>}
                  </div>
                  <div className="form-group">
                    <label>Gender</label>
                    <select
                      value={newMember.gender}
                      onChange={(e) => setNewMember({ ...newMember, gender: e.target.value })}
                    >
                      <option value="">Select a gender</option>
                      <option value="male">Male</option>
                      <option value="female">Female</option>
                      <option value="other">Other</option>
                    </select>
                  </div>
                </div>

                <div className="form-row">
                  <div className="form-group">
                    <label>Select Branch</label>
                    <select
                      value={newMember.branch}
                      onChange={(e) => setNewMember({ ...newMember, branch: e.target.value })}
                    >
                      <option value="">Select a branch</option>
                      {apiBranches.map(b => (
                        <option key={b.id} value={b.id}>{b.name}</option>
                      ))}
                    </select>
                  </div>
                  <div className="form-group">
                    <label>Address (Optional)</label>
                    <input
                      type="text"
                      placeholder="Street Address, City, State, ZIP"
                      value={newMember.address}
                      onChange={(e) => setNewMember({ ...newMember, address: e.target.value })}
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
                  {membershipPlans.map((plan) => (
                    <div
                      key={plan.id}
                      className={`plan-option ${selectedPlan === plan.id ? 'selected' : ''}`}
                      onClick={() => setSelectedPlan(plan.id)}
                    >
                      <div className="plan-option-radio">
                        <div className={`radio-circle ${selectedPlan === plan.id ? 'active' : ''}`}></div>
                      </div>
                      <div className="plan-option-info">
                        <span className="plan-option-name">
                          {plan.name}
                          {plan.popular && <span className="popular-tag">Most Popular</span>}
                        </span>
                        <span className="plan-option-price">{plan.price}</span>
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
        , document.body)}

      {showMemberDetailsModal && selectedMember && createPortal(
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
                      : (selectedMember.avatar || getInitials(selectedMember.name))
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
                  <button className="deactivate-btn" onClick={() => { setShowMemberDetailsModal(false); handleDeleteMember(selectedMember) }}>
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
                      <span className="detail-value">{selectedMember.location ? `${selectedMember.location}` : 'N/A'}</span>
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

                  <div className="section-header-member" style={{ marginTop: '24px' }}>
                    <div className="section-icon-circle-blue">
                      <Phone size={16} />
                    </div>
                    <div>
                      <h4>Emergency Contact</h4>
                      <p className="section-subtitle">Person to contact in case of emergencies.</p>
                    </div>
                  </div>
                  <div className="personal-info-grid">
                    <div className="detail-item">
                      <span className="detail-label">Contact Name</span>
                      <span className="detail-value">{selectedMember.emergency_contact_name || 'N/A'}</span>
                    </div>
                    <div className="detail-item">
                      <span className="detail-label">Contact Phone</span>
                      <span className="detail-value">{selectedMember.emergency_contact_phone || 'N/A'}</span>
                    </div>
                    <div className="detail-item">
                      <span className="detail-label">Relationship</span>
                      <span className="detail-value">{selectedMember.emergency_contact_relationship || 'N/A'}</span>
                    </div>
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
                        <button className="extend-plan-btn" style={{ marginTop: 10 }} onClick={() => handleEditMember(selectedMember)}>Assign Plan</button>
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
                          const durStr = dur ? (dur >= 60 ? `${Math.floor(dur / 60)} hr${Math.floor(dur / 60) > 1 ? 's' : ''} ${dur % 60} mins` : `${dur} mins`) : '-'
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
        , document.body)}

      {showEditMemberModal && createPortal(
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
                      onChange={(e) => {
                        const v = e.target.value.replace(/[^a-zA-Z\s\-'.]/g, '')
                        setEditMember({ ...editMember, fullName: v })
                      }}
                    />
                  </div>
                  <div className="form-group">
                    <label>Email Address</label>
                    <input
                      type="email"
                      value={editMember.email}
                      onChange={(e) => setEditMember({ ...editMember, email: e.target.value })}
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
                      onChange={(e) => {
                        const cleaned = e.target.value.replace(/[^\d+\-() ]/g, '')
                        if (cleaned.replace(/\D/g, '').length > 13) return
                        setEditMember({ ...editMember, phone: cleaned })
                      }}
                    />
                  </div>
                  <div className="form-group">
                    <label>Date of Birth</label>
                    <input
                      type="date"
                      value={editMember.dateOfBirth}
                      onChange={(e) => setEditMember({ ...editMember, dateOfBirth: e.target.value })}
                    />
                  </div>
                </div>

                <div className="form-row">
                  <div className="form-group">
                    <label>Gender</label>
                    <select
                      value={editMember.gender}
                      onChange={(e) => setEditMember({ ...editMember, gender: e.target.value })}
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
                      onChange={(e) => setEditMember({ ...editMember, address: e.target.value })}
                    />
                  </div>
                </div>

                <div className="form-row">
                  <div className="form-group">
                    <label>Select Branch</label>
                    <select
                      value={editMember.branch_id}
                      onChange={(e) => setEditMember({ ...editMember, branch_id: e.target.value })}
                    >
                      <option value="">Select a branch</option>
                      {apiBranches.map(b => (
                        <option key={b.id} value={b.id}>{b.name}</option>
                      ))}
                    </select>
                  </div>
                  <div className="form-group">
                    <label>Role / Access Level</label>
                    <select
                      value={editMember.role}
                      onChange={(e) => setEditMember({ ...editMember, role: e.target.value })}
                    >
                      <option value="member">Member</option>
                      <option value="staff">Staff</option>
                    </select>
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
                  {membershipPlans.map((plan) => (
                    <div
                      key={plan.id}
                      className={`plan-option ${editSelectedPlan === plan.id ? 'selected' : ''}`}
                      onClick={() => setEditSelectedPlan(plan.id)}
                    >
                      <div className="plan-option-radio">
                        <div className={`radio-circle ${editSelectedPlan === plan.id ? 'active' : ''}`}></div>
                      </div>
                      <div className="plan-option-info">
                        <span className="plan-option-name">
                          {plan.name}
                          {plan.popular && <span className="popular-tag">Most Popular</span>}
                        </span>
                        <span className="plan-option-price">{plan.price}</span>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            </div>

            <div className="modal-footer">
              <button className="cancel-btn" onClick={() => setShowEditMemberModal(false)}>Close</button>
              <button className="submit-btn" onClick={handleSaveEditMember} disabled={saving}>{saving ? 'Saving...' : 'Save Changes'}</button>
            </div>
          </div>
        </div>
        , document.body)}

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
    </motion.div>
  )
}

export default AdminMembers
