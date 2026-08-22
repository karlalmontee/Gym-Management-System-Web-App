import { useState, useEffect, useCallback, useRef } from 'react'
import { createPortal } from 'react-dom'
import { Plus, Grid3X3, List, ChevronDown, SlidersHorizontal, Eye, EyeOff, Pencil, Trash2, MoreVertical, Mail, Phone, X, Upload, Camera, Image, MapPin, User, Briefcase, Calendar, Users, FileText, BarChart3, Clock, CheckCircle, Activity } from 'lucide-react'
import { motion } from 'framer-motion'
import { useSearchParams } from 'react-router-dom'
import adminApi from '../../api/adminApi'
import { useAuth } from '../../context/AuthContext'
import WebcamCapture from '../../shared/WebcamCapture'
import './AdminStaff.css'

const STATIC_STAFF = []

function getInitials(name) {
  return name ? name.split(' ').map(n => n[0]).join('').toUpperCase().slice(0, 2) : '?'
}

function normalizeStaff(s) {
  const roleMap = { staff: 'Staff', manager: 'Branch Manager', trainer: 'Trainer' }
  return {
    id: s.id,
    name: s.name,
    email: s.email,
    role: roleMap[s.role] ?? (s.job_title ?? 'Staff'),
    rawRole: s.role ?? 'staff',
    phone: s.phone ?? '',
    branch: s.branch?.name ?? '',
    branch_id: s.branch_id ?? s.branch?.id ?? '',
    status: 'Active',
    created_at: s.created_at ?? '',
    rawAttendance: s.attendance ?? [],
    avatar_url: s.avatar_url ?? null,
  }
}

function AdminStaff() {
  const [searchParams] = useSearchParams()
  const urlSearch = searchParams.get('search') || ''
  const { token, backendOnline } = useAuth()
  const [staffMembers, setStaffMembers] = useState(null)
  const [isLive, setIsLive] = useState(false)
  const [pageLoading, setPageLoading] = useState(true)
  const [activeFilter, setActiveFilter] = useState('All')
  const [viewMode, setViewMode] = useState('list')
  const [showAddStaffModal, setShowAddStaffModal] = useState(false)
  const [showViewStaffModal, setShowViewStaffModal] = useState(false)
  const [showEditStaffModal, setShowEditStaffModal] = useState(false)
  const [showDeleteModal, setShowDeleteModal] = useState(false)
  const [selectedStaff, setSelectedStaff] = useState(null)
  const [saving, setSaving] = useState(false)
  const [newStaff, setNewStaff] = useState({ fullName: '', email: '', phone: '', password: '', dateOfBirth: '', branch: '', role: '', address: '' })
  const [editStaff, setEditStaff] = useState({ fullName: '', email: '', phone: '', dateOfBirth: '', branch: '', role: '', address: '' })
  const [permissions, setPermissions] = useState({ manageMembers: false, editPlans: false, viewReports: false, attendance: false })
  const togglePermission = (key) => setPermissions(prev => ({ ...prev, [key]: !prev[key] }))
  const [emailValidation, setEmailValidation] = useState({ checking: false, isGoogle: null, message: '' })
  const [showPassword, setShowPassword] = useState(false)
  const [formErrors, setFormErrors] = useState({})
  const [newStaffPhoto, setNewStaffPhoto] = useState(null)
  const [editStaffPhoto, setEditStaffPhoto] = useState(null)
  const [newStaffFile, setNewStaffFile] = useState(null)
  const [editStaffFile, setEditStaffFile] = useState(null)
  const newStaffFileRef = useRef(null)
  const editStaffFileRef = useRef(null)
  const [showWebcam, setShowWebcam] = useState(null)

  const [apiBranches, setApiBranches] = useState([])
  const [sortField, setSortField] = useState('name')
  const [sortDir, setSortDir] = useState('asc')
  const [showSortMenu, setShowSortMenu] = useState(false)
  const [selectedBranch, setSelectedBranch] = useState('all')
  const [showBranchDropdown, setShowBranchDropdown] = useState(false)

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

  const fetchStaff = useCallback(async () => {
    if (!token) {
      setStaffMembers(STATIC_STAFF)
      setPageLoading(false)
      return
    }
    try {
      const res = await adminApi.getStaff({ per_page: 100 })
      if (res.success) {
        setStaffMembers((res.data.data ?? res.data).map(normalizeStaff))
        setIsLive(true)
      } else {
        setStaffMembers(STATIC_STAFF)
      }
    } catch {
      setStaffMembers(STATIC_STAFF)
      setIsLive(false)
    } finally {
      setPageLoading(false)
    }
  }, [token, backendOnline])

  useEffect(() => { fetchStaff(); fetchBranches() }, [fetchStaff, fetchBranches])

  const handleViewStaff = (staff) => {
    setSelectedStaff(staff)
    setShowViewStaffModal(true)
  }

  const handleEditStaff = (staff) => {
    setSelectedStaff(staff)
    setEditStaff({
      fullName: staff.name,
      email: staff.email,
      phone: staff.phone,
      dateOfBirth: '02/15/2000',
      branch: staff.branch_id ? String(staff.branch_id) : '',
      role: staff.rawRole || (staff.role === 'Branch Manager' ? 'manager' : 'staff'),
      address: ''
    })
    setShowEditStaffModal(true)
  }

  const handleDeleteStaff = (staff) => {
    setSelectedStaff(staff)
    setShowDeleteModal(true)
  }

  const confirmDelete = async () => {
    if (isLive && selectedStaff) {
      try {
        await adminApi.deleteStaff(selectedStaff.id)
        await fetchStaff()
      } catch (err) {
        alert(err.response?.data?.message ?? 'Failed to delete staff.')
      }
    }
    setShowDeleteModal(false)
    setSelectedStaff(null)
  }

  const handleValidateEmail = async (email) => {
    if (!email || !email.includes('@')) {
      setEmailValidation({ checking: false, isGoogle: null, message: '' })
      return
    }
    setEmailValidation({ checking: true, isGoogle: null, message: 'Validating email...' })
    try {
      const res = await adminApi.validateGoogleEmail(email)
      if (res.success) {
        const isGoogle = res.data.is_google
        setEmailValidation({
          checking: false,
          isGoogle,
          message: isGoogle ? 'Valid Google/Gmail account' : 'Not a Google/Gmail account',
        })
      }
    } catch {
      setEmailValidation({ checking: false, isGoogle: null, message: 'Could not validate email' })
    }
  }

  const handleSaveNewStaff = async () => {
    if (!isLive) { setShowAddStaffModal(false); return }
    const errors = {}
    if (!newStaff.fullName.trim()) errors.fullName = 'Full name is required'
    if (!newStaff.email.trim()) errors.email = 'Email address is required'
    else if (!/\S+@\S+\.\S+/.test(newStaff.email)) errors.email = 'Please enter a valid email'
    if (!newStaff.password) errors.password = 'Password is required'
    else if (newStaff.password.length < 8) errors.password = 'Password must be at least 8 characters'
    if (Object.keys(errors).length > 0) { setFormErrors(errors); return }
    setFormErrors({})
    if (emailValidation.isGoogle === false) {
      if (!window.confirm('This email does not appear to be a Google/Gmail account. Do you still want to proceed?')) return
    }
    setSaving(true)
    try {
      const payload = new FormData()
      payload.append('name', newStaff.fullName)
      payload.append('email', newStaff.email)
      payload.append('password', newStaff.password)
      if (newStaff.phone) payload.append('phone', newStaff.phone)
      if (newStaff.branch) payload.append('branch_id', Number(newStaff.branch))
      if (newStaff.role) payload.append('role', newStaff.role === 'branch-manager' ? 'manager' : newStaff.role)
      if (newStaffFile) payload.append('photo', newStaffFile)
      await adminApi.createStaff(payload)
      setShowAddStaffModal(false)
      setNewStaff({ fullName: '', email: '', phone: '', password: '', dateOfBirth: '', branch: '', role: '', address: '' })
      setNewStaffPhoto(null)
      setNewStaffFile(null)
      await fetchStaff()
    } catch (err) {
      const errorMsg = err.response?.data?.message ?? 'Failed to create staff.'
      const errors = err.response?.data?.errors
      if (errors) {
        const errorDetails = Object.entries(errors).map(([field, msgs]) => `${field}: ${msgs.join(', ')}`).join('\n')
        alert(`${errorMsg}\n\n${errorDetails}`)
      } else {
        alert(errorMsg)
      }
    } finally { setSaving(false) }
  }

  const handleSaveEditStaff = async () => {
    if (!isLive || !selectedStaff) { setShowEditStaffModal(false); return }
    setSaving(true)
    try {
      const payload = new FormData()
      payload.append('name', editStaff.fullName)
      payload.append('email', editStaff.email)
      if (editStaff.phone) payload.append('phone', editStaff.phone)
      if (editStaff.branch) payload.append('branch_id', Number(editStaff.branch))
      if (editStaff.role) payload.append('role', editStaff.role)
      if (editStaffFile) payload.append('photo', editStaffFile)
      await adminApi.updateStaff(selectedStaff.id, payload)
      setShowEditStaffModal(false)
      setEditStaffPhoto(null)
      setEditStaffFile(null)
      await fetchStaff()
    } catch (err) {
      alert(err.response?.data?.message ?? 'Failed to update staff.')
    } finally { setSaving(false) }
  }

  const filters = ['All', 'Active', 'On Leave']

  const handleSort = (field) => {
    if (sortField === field) { setSortDir(prev => prev === 'asc' ? 'desc' : 'asc') }
    else { setSortField(field); setSortDir('asc') }
    setShowSortMenu(false)
  }

  const staffList = staffMembers ?? []
  const filteredStaff = (activeFilter === 'All'
    ? staffList
    : staffList.filter(s => s.status === activeFilter)
  ).filter(s => selectedBranch === 'all' || String(s.branch_id) === String(selectedBranch)
  ).filter(s => !urlSearch || s.name?.toLowerCase().includes(urlSearch.toLowerCase()) || s.email?.toLowerCase().includes(urlSearch.toLowerCase())
  ).sort((a, b) => {
    let valA = (a[sortField] ?? '').toString().toLowerCase()
    let valB = (b[sortField] ?? '').toString().toLowerCase()
    if (valA < valB) return sortDir === 'asc' ? -1 : 1
    if (valA > valB) return sortDir === 'asc' ? 1 : -1
    return 0
  })

  if (pageLoading) {
    return (
      <motion.div className="staff-page" initial={{ opacity: 0 }} animate={{ opacity: 1 }}>
        <div className="staff-toolbar">
          <div className="toolbar-left">
            <div className="filter-group">
              {['All', 'Active', 'On Leave'].map(f => (
                <button key={f} className={`filter-tab ${f === 'All' ? 'active' : ''}`}>{f}</button>
              ))}
            </div>
          </div>
        </div>
        <div style={{ padding: '20px' }}>
          {[1,2,3,4].map(i => (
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
      className="staff-page"
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.4 }}
    >
      <div className="staff-toolbar">
        <div className="toolbar-left">
          <div className="filter-tabs">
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
          <div style={{ position: 'relative' }}>
            <button className="sort-btn" onClick={() => setShowSortMenu(!showSortMenu)}>
              <SlidersHorizontal size={16} />
              <span>Sort</span>
            </button>
            {showSortMenu && (
              <div className="sort-dropdown">
                {[{ label: 'Name', value: 'name' }, { label: 'Role', value: 'role' }, { label: 'Branch', value: 'branch' }, { label: 'Status', value: 'status' }].map(opt => (
                  <button key={opt.value} className={`sort-dropdown-item ${sortField === opt.value ? 'active' : ''}`} onClick={() => handleSort(opt.value)}>
                    {opt.label} {sortField === opt.value ? (sortDir === 'asc' ? '↑' : '↓') : ''}
                  </button>
                ))}
              </div>
            )}
          </div>
          <div className="branch-dropdown" style={{ position: 'relative', cursor: 'pointer' }} onClick={() => setShowBranchDropdown(!showBranchDropdown)}>
            <span>{selectedBranch === 'all' ? 'All Branches' : apiBranches.find(b => String(b.id) === String(selectedBranch))?.name || 'All Branches'}</span>
            <ChevronDown size={16} />
            {showBranchDropdown && (
              <div className="branch-filter-dropdown" style={{ position: 'absolute', top: 'calc(100% + 4px)', right: 0, background: 'white', border: '1px solid #e5e7eb', borderRadius: 8, boxShadow: '0 4px 16px rgba(0,0,0,0.12)', minWidth: 180, zIndex: 100, overflow: 'hidden' }}>
                <div className={`branch-filter-option ${selectedBranch === 'all' ? 'active' : ''}`} style={{ padding: '10px 14px', fontSize: 13, cursor: 'pointer' }} onClick={(e) => { e.stopPropagation(); setSelectedBranch('all'); setShowBranchDropdown(false) }}>
                  All Branches
                </div>
                {apiBranches.map(b => (
                  <div key={b.id} className={`branch-filter-option ${String(selectedBranch) === String(b.id) ? 'active' : ''}`} style={{ padding: '10px 14px', fontSize: 13, cursor: 'pointer' }} onClick={(e) => { e.stopPropagation(); setSelectedBranch(String(b.id)); setShowBranchDropdown(false) }}>
                    {b.name}
                  </div>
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
          <button className="add-staff-btn" onClick={() => setShowAddStaffModal(true)}>
            <Plus size={18} />
            <span>Add Staff</span>
          </button>
        </div>
      </div>

      {viewMode === 'list' ? (
        <div className="staff-table">
          <table>
            <thead>
              <tr>
                <th>Staff</th>
                <th>Role</th>
                <th>Phone number</th>
                <th>Branch</th>
                <th>Status</th>
                <th>Actions</th>
              </tr>
            </thead>
            <tbody>
              {filteredStaff.map((staff) => (
                <tr key={staff.id}>
                  <td>
                    <div className="staff-cell">
                      <div className="staff-avatar">
                        {staff.avatar_url
                          ? <img src={staff.avatar_url} alt={`Profile picture of ${staff.name}`} style={{ width: '100%', height: '100%', borderRadius: '50%', objectFit: 'cover' }} />
                          : getInitials(staff.name)
                        }
                      </div>
                      <div className="staff-info">
                        <span className="staff-name">{staff.name}</span>
                        <span className="staff-email">{staff.email}</span>
                      </div>
                    </div>
                  </td>
                  <td>{staff.role}</td>
                  <td>{staff.phone}</td>
                  <td>{staff.branch}</td>
                  <td>
                    <span className={`status-badge ${staff.status === 'Active' ? 'active' : 'on-leave'}`}>
                      {staff.status}
                    </span>
                  </td>
                  <td>
                    <div className="action-buttons">
                      <button className="action-icon-btn" title="View" onClick={() => handleViewStaff(staff)}>
                        <Eye size={16} />
                      </button>
                      <button className="action-icon-btn" title="Edit" onClick={() => handleEditStaff(staff)}>
                        <Pencil size={16} />
                      </button>
                      <button className="action-icon-btn delete" title="Delete" onClick={() => handleDeleteStaff(staff)}>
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
        <div className="staff-grid">
          {filteredStaff.map((staff) => (
            <div key={staff.id} className="staff-card">
              <div className="card-header">
                <div className="staff-avatar large">
                  {staff.avatar_url
                    ? <img src={staff.avatar_url} alt={`Profile picture of ${staff.name}`} style={{ width: '100%', height: '100%', borderRadius: '50%', objectFit: 'cover' }} />
                    : staff.name.charAt(0)
                  }
                </div>
                <div className="staff-info">
                  <span className="staff-name">{staff.name}</span>
                  <span className="staff-role">{staff.role}</span>
                </div>
                <button className="action-btn" onClick={() => handleEditStaff(staff)}>
                  <MoreVertical size={18} />
                </button>
              </div>
              <div className="card-body">
                <div className="card-row">
                  <Mail size={14} />
                  <span>{staff.email}</span>
                </div>
                <div className="card-row">
                  <Phone size={14} />
                  <span>{staff.phone}</span>
                </div>
              </div>
              <div className="card-footer">
                <span className="branch-name">{staff.branch}</span>
                <span className={`status-badge ${staff.status === 'Active' ? 'active' : 'on-leave'}`}>
                  {staff.status}
                </span>
              </div>
            </div>
          ))}
        </div>
      )}

      {showAddStaffModal && createPortal(
        <div className="modal-overlay" onClick={() => setShowAddStaffModal(false)}>
          <div className="modal-container add-staff-modal" onClick={(e) => e.stopPropagation()}>
            <div className="modal-header-simple">
              <h2>Add New Staff</h2>
              <button className="close-modal-btn" onClick={() => setShowAddStaffModal(false)}>
                <X size={20} />
              </button>
            </div>
            
            <div className="modal-body-scroll">
              <div className="photo-upload-section">
                <span className="photo-label">Staff Photo</span>
                <div className="photo-upload-row">
                  <div className="photo-placeholder-circle" style={newStaffPhoto ? { overflow: 'hidden' } : {}}>
                    {newStaffPhoto ? <img src={newStaffPhoto} alt="Preview" style={{ width: '100%', height: '100%', objectFit: 'cover', borderRadius: '50%' }} /> : <Image size={28} />}
                  </div>
                  <div className="photo-upload-content">
                    <input type="file" ref={newStaffFileRef} accept="image/png,image/jpeg,image/gif" style={{ display: 'none' }} onChange={(e) => { if (e.target.files[0]) { setNewStaffFile(e.target.files[0]); setNewStaffPhoto(URL.createObjectURL(e.target.files[0])) } }} />
                    <div className="photo-actions">
                      <button className="upload-btn" onClick={() => newStaffFileRef.current?.click()}>
                        <Upload size={16} />
                        <span>Upload</span>
                      </button>
                      <button className="camera-btn" onClick={() => setShowWebcam('new')}>
                        <Camera size={16} />
                        <span>Open Camera</span>
                      </button>
                    </div>
                    <span className="photo-hint">Min 400×400px, JPG or PNG format.</span>
                  </div>
                </div>
              </div>

              <div className="staff-form-fields">
                <div className="form-row">
                  <div className="form-group">
                    <label>Full Name</label>
                    <input 
                      type="text" 
                      placeholder="John Doe"
                      value={newStaff.fullName}
                      onChange={(e) => { setNewStaff({...newStaff, fullName: e.target.value}); setFormErrors(prev => ({...prev, fullName: ''})) }}
                      style={formErrors.fullName ? { borderColor: '#dc2626' } : {}}
                    />
                    {formErrors.fullName && <span style={{ fontSize: 12, color: '#dc2626', marginTop: 4, display: 'block' }}>{formErrors.fullName}</span>}
                  </div>
                  <div className="form-group">
                    <label>Email Address</label>
                    <input 
                      type="email" 
                      placeholder="john.doe@email.com"
                      value={newStaff.email}
                      onChange={(e) => { setNewStaff({...newStaff, email: e.target.value}); setEmailValidation({ checking: false, isGoogle: null, message: '' }); setFormErrors(prev => ({...prev, email: ''})) }}
                      onBlur={(e) => handleValidateEmail(e.target.value)}
                      style={formErrors.email ? { borderColor: '#dc2626' } : {}}
                    />
                    {formErrors.email && <span style={{ fontSize: 12, color: '#dc2626', marginTop: 4, display: 'block' }}>{formErrors.email}</span>}
                    {emailValidation.message && (
                      <span style={{ fontSize: 12, marginTop: 4, display: 'block', color: emailValidation.checking ? '#6b7280' : emailValidation.isGoogle ? '#16a34a' : emailValidation.isGoogle === false ? '#dc2626' : '#6b7280' }}>
                        {emailValidation.checking ? '...' : emailValidation.isGoogle ? '\u2713' : emailValidation.isGoogle === false ? '\u2717' : '\u2022'} {emailValidation.message}
                      </span>
                    )}
                  </div>
                </div>

                <div className="form-row">
                  <div className="form-group">
                    <label>Phone Number</label>
                    <input 
                      type="tel" 
                      placeholder="+63 9XX XXX XXXX"
                      value={newStaff.phone}
                      onChange={(e) => setNewStaff({...newStaff, phone: e.target.value})}
                    />
                  </div>
                  <div className="form-group">
                    <label>Password</label>
                    <div style={{ position: 'relative' }}>
                      <input 
                        type={showPassword ? 'text' : 'password'}
                        placeholder="Min 8 characters"
                        value={newStaff.password}
                        onChange={(e) => { setNewStaff({...newStaff, password: e.target.value}); setFormErrors(prev => ({...prev, password: ''})) }}
                        style={formErrors.password ? { borderColor: '#dc2626', paddingRight: 40 } : { paddingRight: 40 }}
                      />
                      <button type="button" onClick={() => setShowPassword(!showPassword)} style={{ position: 'absolute', right: 10, top: '50%', transform: 'translateY(-50%)', background: 'none', border: 'none', cursor: 'pointer', color: '#6b7280', padding: 4 }}>
                        {showPassword ? <EyeOff size={18} /> : <Eye size={18} />}
                      </button>
                    </div>
                    {formErrors.password && <span style={{ fontSize: 12, color: '#dc2626', marginTop: 4, display: 'block' }}>{formErrors.password}</span>}
                  </div>
                </div>

                <div className="form-row">
                  <div className="form-group">
                    <label>Branch</label>
                    <select 
                      value={newStaff.branch}
                      onChange={(e) => setNewStaff({...newStaff, branch: e.target.value})}
                    >
                      <option value="">No branch assigned</option>
                      {apiBranches.map(b => (
                        <option key={b.id} value={b.id}>{b.name}</option>
                      ))}
                    </select>
                  </div>
                  <div className="form-group">
                    <label>Role</label>
                    <select 
                      value={newStaff.role}
                      onChange={(e) => setNewStaff({...newStaff, role: e.target.value})}
                    >
                      <option value="">Select a role</option>
                      <option value="staff">Staff</option>
                      <option value="branch-manager">Branch Manager</option>
                      <option value="trainer">Trainer</option>
                    </select>
                  </div>
                </div>

                <div className="form-group form-group-full">
                  <label>Address</label>
                  <input 
                    type="text" 
                    placeholder="Street Address, City, State, ZIP"
                    value={newStaff.address}
                    onChange={(e) => setNewStaff({...newStaff, address: e.target.value})}
                  />
                </div>

              </div>
            </div>

            <div className="modal-footer">
              <button className="cancel-btn" onClick={() => setShowAddStaffModal(false)}>Close</button>
              <button className="submit-btn" onClick={handleSaveNewStaff} disabled={saving}>{saving ? 'Saving...' : 'Save Details'}</button>
            </div>
          </div>
        </div>
      , document.body)}

      {showViewStaffModal && selectedStaff && createPortal(
        <div className="modal-overlay" onClick={() => setShowViewStaffModal(false)}>
          <div className="modal-container view-staff-modal" onClick={(e) => e.stopPropagation()}>
            <div className="modal-header-simple">
              <h2>Staff Details</h2>
              <button className="close-modal-btn" onClick={() => setShowViewStaffModal(false)}>
                <X size={20} />
              </button>
            </div>
            
            <div className="modal-body-scroll">
              <div className="staff-profile-header">
                <div className="staff-profile-avatar-wrapper">
                  <div className="staff-profile-avatar">
                    {selectedStaff.name.split(' ').map(n => n[0]).join('')}
                  </div>
                  <span className="status-dot active"></span>
                </div>
                <div className="staff-profile-info">
                  <h3>{selectedStaff.name}</h3>
                  <div className="staff-profile-meta">
                    <span className="staff-role-badge">
                      <Briefcase size={12} />
                      {selectedStaff.role}
                    </span>
                    <span className="staff-branch-badge">
                      <MapPin size={12} />
                      {selectedStaff.branch || 'N/A'} Branch
                    </span>
                  </div>
                </div>
                <div className="staff-profile-actions">
                  <button className="edit-profile-btn" onClick={() => { setShowViewStaffModal(false); handleEditStaff(selectedStaff); }}>
                    <Pencil size={14} />
                    <span>Edit Profile</span>
                  </button>
                  <button className="deactivate-btn" onClick={() => { setShowViewStaffModal(false); handleDeleteStaff(selectedStaff); }}>
                    <X size={14} />
                    <span>Deactivate</span>
                  </button>
                </div>
              </div>

              <div className="view-staff-two-col">
                <div className="view-staff-left">
                  <div className="staff-details-section">
                    <div className="section-header-view">
                      <div className="section-icon-circle-blue">
                        <User size={16} />
                      </div>
                      <div>
                        <h4>Personal Infomation</h4>
                        <p className="section-subtitle">Basic info for identification and communication.</p>
                      </div>
                    </div>
                    <div className="details-grid">
                      <div className="detail-item">
                        <span className="detail-label">Full Name</span>
                        <span className="detail-value">{selectedStaff.name}</span>
                      </div>
                      <div className="detail-item">
                        <span className="detail-label">Email Address</span>
                        <span className="detail-value">{selectedStaff.email}</span>
                      </div>
                      <div className="detail-item">
                        <span className="detail-label">Phone Number</span>
                        <span className="detail-value">{selectedStaff.phone}</span>
                      </div>
                      <div className="detail-item">
                        <span className="detail-label">Created Account Date</span>
                        <span className="detail-value">{selectedStaff.created_at ? new Date(selectedStaff.created_at).toLocaleDateString('en-US', { month: 'long', day: 'numeric', year: 'numeric' }) : 'N/A'}</span>
                      </div>
                    </div>
                  </div>

                  <div className="staff-details-section">
                    <div className="section-header-view">
                      <div className="section-icon-circle-blue">
                        <Briefcase size={16} />
                      </div>
                      <div>
                        <h4>Employment Status</h4>
                        <p className="section-subtitle">Shows current employment status.</p>
                      </div>
                    </div>
                    <div className="employment-card">
                      <div className="employment-item">
                        <span className="employment-label">ROLE</span>
                        <span className="employment-value">{selectedStaff.role}</span>
                      </div>
                      <div className="employment-item">
                        <span className="employment-label">EMPLOYEE ID</span>
                        <span className="employment-value employee-id">#{selectedStaff.id ? `GF-${String(selectedStaff.id).padStart(4, '0')}` : 'N/A'}</span>
                      </div>
                    </div>
                  </div>
                </div>

                <div className="view-staff-right">
                </div>
              </div>

              <div className="staff-details-section">
                <div className="section-header-view">
                  <div className="section-icon-circle-blue">
                    <Calendar size={16} />
                  </div>
                  <div>
                    <h4>Attendance History</h4>
                    <p className="section-subtitle">Record of staff check-ins, check-outs, and work activity.</p>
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
                      {(selectedStaff.rawAttendance && selectedStaff.rawAttendance.length > 0) ? (
                        selectedStaff.rawAttendance.slice(0, 10).map((a, i) => {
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
              <button className="close-btn-outline" onClick={() => setShowViewStaffModal(false)}>Close</button>
            </div>
          </div>
        </div>
      , document.body)}

      {showEditStaffModal && selectedStaff && createPortal(
        <div className="modal-overlay" onClick={() => setShowEditStaffModal(false)}>
          <div className="modal-container edit-staff-modal" onClick={(e) => e.stopPropagation()}>
            <div className="modal-header-simple">
              <h2>Edit Staff Details</h2>
              <button className="close-modal-btn" onClick={() => setShowEditStaffModal(false)}>
                <X size={20} />
              </button>
            </div>
            
            <div className="modal-body-scroll">
              <div className="photo-upload-section">
                <span className="photo-label">Staff Photo</span>
                <div className="photo-upload-row">
                  <div className="photo-placeholder-circle has-image" style={(editStaffPhoto || selectedStaff.avatar_url) ? { overflow: 'hidden' } : {}}>
                    {editStaffPhoto ? <img src={editStaffPhoto} alt="Preview" style={{ width: '100%', height: '100%', objectFit: 'cover', borderRadius: '50%' }} /> : selectedStaff.avatar_url ? <img src={selectedStaff.avatar_url} alt={`Profile picture of ${selectedStaff.name}`} style={{ width: '100%', height: '100%', objectFit: 'cover', borderRadius: '50%' }} /> : selectedStaff.name.charAt(0)}
                  </div>
                  <div className="photo-upload-content">
                    <input type="file" ref={editStaffFileRef} accept="image/png,image/jpeg,image/gif" style={{ display: 'none' }} onChange={(e) => { if (e.target.files[0]) { setEditStaffFile(e.target.files[0]); setEditStaffPhoto(URL.createObjectURL(e.target.files[0])) } }} />
                    <div className="photo-actions">
                      <button className="upload-btn" onClick={() => editStaffFileRef.current?.click()}>
                        <Upload size={16} />
                        <span>Upload</span>
                      </button>
                      <button className="camera-btn" onClick={() => setShowWebcam('edit')}>
                        <Camera size={16} />
                        <span>Open Camera</span>
                      </button>
                    </div>
                    <span className="photo-hint">Min 400×400px, JPG or PNG format.</span>
                  </div>
                </div>
              </div>

              <div className="staff-form-fields">
                <div className="form-row">
                  <div className="form-group">
                    <label>Full Name</label>
                    <input 
                      type="text" 
                      value={editStaff.fullName}
                      onChange={(e) => setEditStaff({...editStaff, fullName: e.target.value})}
                    />
                  </div>
                  <div className="form-group">
                    <label>Email Address</label>
                    <input 
                      type="email" 
                      value={editStaff.email}
                      onChange={(e) => setEditStaff({...editStaff, email: e.target.value})}
                    />
                  </div>
                </div>

                <div className="form-row">
                  <div className="form-group">
                    <label>Phone Number</label>
                    <input 
                      type="tel" 
                      placeholder="+63 9XX XXX XXXX"
                      value={editStaff.phone || ''}
                      onChange={(e) => setEditStaff({...editStaff, phone: e.target.value})}
                    />
                  </div>
                  <div className="form-group">
                    <label>Date Of Birth</label>
                    <input 
                      type="date" 
                      value={editStaff.dateOfBirth}
                      onChange={(e) => setEditStaff({...editStaff, dateOfBirth: e.target.value})}
                    />
                  </div>
                </div>

                <div className="form-row">
                  <div className="form-group">
                    <label>Branch</label>
                    <select 
                      value={editStaff.branch}
                      onChange={(e) => setEditStaff({...editStaff, branch: e.target.value})}
                    >
                      <option value="">No branch assigned</option>
                      {apiBranches.map(b => (
                        <option key={b.id} value={b.id}>{b.name}</option>
                      ))}
                    </select>
                  </div>
                  <div className="form-group">
                    <label>Role</label>
                    <select 
                      value={editStaff.role}
                      onChange={(e) => setEditStaff({...editStaff, role: e.target.value})}
                    >
                      <option value="staff">Staff</option>
                      <option value="manager">Branch Manager</option>
                    </select>
                  </div>
                </div>

                <div className="form-group form-group-full">
                  <label>Address</label>
                  <input 
                    type="text" 
                    placeholder="Street Address, City, State, ZIP"
                    value={editStaff.address}
                    onChange={(e) => setEditStaff({...editStaff, address: e.target.value})}
                  />
                </div>

              </div>
            </div>

            <div className="modal-footer">
              <button className="cancel-btn" onClick={() => setShowEditStaffModal(false)}>Cancel</button>
              <button className="submit-btn" onClick={handleSaveEditStaff} disabled={saving}>{saving ? 'Saving...' : 'Update Details'}</button>
            </div>
          </div>
        </div>
      , document.body)}

      {showDeleteModal && selectedStaff && createPortal(
        <div className="modal-overlay" onClick={() => setShowDeleteModal(false)}>
          <div className="modal-container delete-modal" onClick={(e) => e.stopPropagation()}>
            <div className="delete-modal-content">
              <div className="delete-icon">
                <Trash2 size={24} />
              </div>
              <h3>Delete Staff Member</h3>
              <p>Are you sure you want to delete <strong>{selectedStaff.name}</strong>? This action cannot be undone.</p>
              <div className="delete-modal-actions">
                <button className="cancel-btn" onClick={() => setShowDeleteModal(false)}>Cancel</button>
                <button className="delete-confirm-btn" onClick={confirmDelete}>Delete</button>
              </div>
            </div>
          </div>
        </div>
      , document.body)}

      {showWebcam && (
        <WebcamCapture
          onCapture={(file, previewUrl) => {
            if (showWebcam === 'new') {
              setNewStaffPhoto(previewUrl)
              setNewStaffFile(file)
            } else if (showWebcam === 'edit') {
              setEditStaffPhoto(previewUrl)
              setEditStaffFile(file)
            }
          }}
          onClose={() => setShowWebcam(null)}
        />
      )}
    </motion.div>
  )
}

export default AdminStaff
