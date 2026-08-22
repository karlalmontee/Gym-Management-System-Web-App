import { useState, useEffect, useCallback, useRef } from 'react'
import { createPortal } from 'react-dom'
import { Plus, Grid3X3, List, ChevronDown, SlidersHorizontal, Eye, EyeOff, Pencil, Trash2, MoreVertical, Mail, Phone, X, Upload, Camera, Image, User, Briefcase, Shield, Calendar } from 'lucide-react'
import { motion } from 'framer-motion'
import { useSearchParams } from 'react-router-dom'
import superadminApi from '../../api/superadminApi'
import { useAuth } from '../../context/AuthContext'
import WebcamCapture from '../../shared/WebcamCapture'
import './SuperAdminManagement.css'

const STATIC_SUPERADMINS = []

function getInitials(name) {
  return name ? name.split(' ').map(n => n[0]).join('').toUpperCase().slice(0, 2) : '?'
}

function normalizeSuperAdmin(s) {
  return {
    id: s.id,
    name: s.name,
    email: s.email,
    role: 'Super Admin',
    rawRole: 'superadmin',
    phone: s.phone ?? '',
    status: 'Active',
    created_at: s.created_at ?? '',
    avatar_url: s.avatar_url ?? null,
  }
}

function SuperAdminManagement() {
  const [searchParams] = useSearchParams()
  const urlSearch = searchParams.get('search') || ''
  const { token, backendOnline } = useAuth()
  const [superadmins, setSuperAdmins] = useState(null)
  const [isLive, setIsLive] = useState(false)
  const [pageLoading, setPageLoading] = useState(true)
  const [activeFilter, setActiveFilter] = useState('All')
  const [viewMode, setViewMode] = useState('list')
  const [showAddModal, setShowAddModal] = useState(false)
  const [showViewModal, setShowViewModal] = useState(false)
  const [showEditModal, setShowEditModal] = useState(false)
  const [showDeleteModal, setShowDeleteModal] = useState(false)
  const [selectedSuperAdmin, setSelectedSuperAdmin] = useState(null)
  const [saving, setSaving] = useState(false)
  const [newSuperAdmin, setNewSuperAdmin] = useState({ firstName: '', lastName: '', email: '', phone: '', password: '', address: '' })
  const [editSuperAdmin, setEditSuperAdmin] = useState({ fullName: '', email: '', phone: '', address: '' })
  const [emailValidation, setEmailValidation] = useState({ checking: false, isGoogle: null, message: '' })
  const [showPassword, setShowPassword] = useState(false)
  const [formErrors, setFormErrors] = useState({})
  const [newSuperAdminPhoto, setNewSuperAdminPhoto] = useState(null)
  const [editSuperAdminPhoto, setEditSuperAdminPhoto] = useState(null)
  const [newSuperAdminFile, setNewSuperAdminFile] = useState(null)
  const [editSuperAdminFile, setEditSuperAdminFile] = useState(null)
  const newSuperAdminFileRef = useRef(null)
  const editSuperAdminFileRef = useRef(null)
  const [showWebcam, setShowWebcam] = useState(null)
  const [sortField, setSortField] = useState('name')
  const [sortDir, setSortDir] = useState('asc')
  const [showSortMenu, setShowSortMenu] = useState(false)

  const fetchSuperAdmins = useCallback(async () => {
    if (!token) {
      setSuperAdmins(STATIC_SUPERADMINS)
      setPageLoading(false)
      return
    }
    try {
      const res = await superadminApi.getSuperAdmins({ per_page: 100 })
      
      if (res.success) {
        // Handle different response formats
        let adminData = null
        
        // Laravel pagination format: { data: [...], current_page: 1, ... }
        if (res.data && typeof res.data === 'object' && 'data' in res.data) {
          adminData = res.data.data
        }
        // Direct array format: { data: [...] }
        else if (Array.isArray(res.data)) {
          adminData = res.data
        }
        // Fallback
        else {
          adminData = res.data.data ?? res.data
        }
        
        if (Array.isArray(adminData)) {
          const normalizedAdmins = adminData.map(normalizeSuperAdmin)
          setSuperAdmins(normalizedAdmins)
          setIsLive(true)
        } else {
          setSuperAdmins(STATIC_SUPERADMINS)
          setIsLive(false)
        }
      } else {
        setSuperAdmins(STATIC_SUPERADMINS)
        setIsLive(false)
      }
    } catch (error) {
      setSuperAdmins(STATIC_SUPERADMINS)
      setIsLive(false)
    } finally {
      setPageLoading(false)
    }
  }, [token])

  useEffect(() => { fetchSuperAdmins() }, [fetchSuperAdmins])

  useEffect(() => {
    if (showAddModal) {
      resetNewSuperAdminForm()
    }
  }, [showAddModal])

  const handleViewSuperAdmin = (admin) => {
    setSelectedSuperAdmin(admin)
    setShowViewModal(true)
  }

  const handleEditSuperAdmin = (admin) => {
    setSelectedSuperAdmin(admin)
    setEditSuperAdmin({
      fullName: admin.name,
      email: admin.email,
      phone: admin.phone,
      address: ''
    })
    setShowEditModal(true)
  }

  const handleDeleteSuperAdmin = (admin) => {
    setSelectedSuperAdmin(admin)
    setShowDeleteModal(true)
  }

  const confirmDelete = async () => {
    if (isLive && selectedSuperAdmin) {
      try {
        await superadminApi.deleteSuperAdmin(selectedSuperAdmin.id)
        await fetchSuperAdmins()
      } catch (err) {
        alert(err.response?.data?.message ?? 'Failed to delete super admin.')
      }
    }
    setShowDeleteModal(false)
    setSelectedSuperAdmin(null)
  }

  const handleValidateEmail = async (email) => {
    if (!email || !email.includes('@')) {
      setEmailValidation({ checking: false, isGoogle: null, message: '' })
      return
    }
    setEmailValidation({ checking: true, isGoogle: null, message: 'Validating email...' })
    try {
      const res = await superadminApi.validateGoogleEmail(email)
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

  const resetNewSuperAdminForm = () => {
    // Force clear all state immediately
    setNewSuperAdmin({ firstName: '', lastName: '', email: '', phone: '', password: '', address: '' })
    setNewSuperAdminPhoto(null)
    setNewSuperAdminFile(null)
    setFormErrors({})
    setEmailValidation({ checking: false, isGoogle: null, message: '' })
    setShowPassword(false)
    
    // Clear any file input references
    if (newSuperAdminFileRef.current) {
      newSuperAdminFileRef.current.value = ''
    }
    
    // Clear any localStorage data that might be causing autofill
    try {
      localStorage.removeItem('gymflow_new_superadmin_form')
      sessionStorage.removeItem('gymflow_new_superadmin_form')
    } catch (e) {
      // Ignore errors
    }
  }

  const handleSaveNewSuperAdmin = async () => {
    if (!isLive) { setShowAddModal(false); return }
    const errors = {}
    if (!newSuperAdmin.firstName.trim()) errors.firstName = 'First name is required'
    if (!newSuperAdmin.lastName.trim()) errors.lastName = 'Last name is required'
    if (!newSuperAdmin.email.trim()) errors.email = 'Email address is required'
    else if (!/\S+@\S+\.\S+/.test(newSuperAdmin.email)) errors.email = 'Please enter a valid email'
    if (!newSuperAdmin.password) errors.password = 'Password is required'
    else if (newSuperAdmin.password.length < 8) errors.password = 'Password must be at least 8 characters'
    if (Object.keys(errors).length > 0) { setFormErrors(errors); return }
    setFormErrors({})
    if (emailValidation.isGoogle === false) {
      if (!window.confirm('This email does not appear to be a Google/Gmail account. Do you still want to proceed?')) return
    }
    setSaving(true)
    try {
      const fullName = `${newSuperAdmin.firstName} ${newSuperAdmin.lastName}`
      const payload = new FormData()
      payload.append('name', fullName)
      payload.append('email', newSuperAdmin.email)
      payload.append('password', newSuperAdmin.password)
      if (newSuperAdmin.phone) payload.append('phone', newSuperAdmin.phone)
      if (newSuperAdmin.address) payload.append('address', newSuperAdmin.address)
      if (newSuperAdminFile) payload.append('photo', newSuperAdminFile)
      
      await superadminApi.createSuperAdmin(payload)
      setShowAddModal(false)
      resetNewSuperAdminForm()
      await fetchSuperAdmins()
    } catch (err) {
      const errorMsg = err.response?.data?.message ?? 'Failed to create super admin.'
      const errors = err.response?.data?.errors
      if (errors) {
        const errorDetails = Object.entries(errors).map(([field, msgs]) => `${field}: ${msgs.join(', ')}`).join('\n')
        alert(`${errorMsg}\n\n${errorDetails}`)
      } else {
        alert(errorMsg)
      }
    } finally { setSaving(false) }
  }

  const handleSaveEditSuperAdmin = async () => {
    if (!isLive || !selectedSuperAdmin) { setShowEditModal(false); return }
    setSaving(true)
    try {
      const payload = new FormData()
      payload.append('name', editSuperAdmin.fullName)
      payload.append('email', editSuperAdmin.email)
      if (editSuperAdmin.phone) payload.append('phone', editSuperAdmin.phone)
      if (editSuperAdminFile) payload.append('photo', editSuperAdminFile)
      await superadminApi.updateSuperAdmin(selectedSuperAdmin.id, payload)
      setShowEditModal(false)
      setEditSuperAdminPhoto(null)
      setEditSuperAdminFile(null)
      await fetchSuperAdmins()
    } catch (err) {
      alert(err.response?.data?.message ?? 'Failed to update super admin.')
    } finally { setSaving(false) }
  }

  const filters = ['All', 'Active']

  const handleSort = (field) => {
    if (sortField === field) { setSortDir(prev => prev === 'asc' ? 'desc' : 'asc') }
    else { setSortField(field); setSortDir('asc') }
    setShowSortMenu(false)
  }

  const adminList = superadmins ?? []
  const filteredAdmins = (activeFilter === 'All'
    ? adminList
    : adminList.filter(a => a.status === activeFilter)
  ).filter(a => !urlSearch || a.name?.toLowerCase().includes(urlSearch.toLowerCase()) || a.email?.toLowerCase().includes(urlSearch.toLowerCase())
  ).sort((a, b) => {
    let valA = (a[sortField] ?? '').toString().toLowerCase()
    let valB = (b[sortField] ?? '').toString().toLowerCase()
    if (valA < valB) return sortDir === 'asc' ? -1 : 1
    if (valA > valB) return sortDir === 'asc' ? 1 : -1
    return 0
  })

  if (pageLoading) {
    return (
      <motion.div className="superadmin-page" initial={{ opacity: 0 }} animate={{ opacity: 1 }}>
        <div className="superadmin-toolbar">
          <div className="toolbar-left">
            <div className="filter-group">
              {['All', 'Active'].map(f => (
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
      className="superadmin-page"
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.4 }}
    >
      <div className="superadmin-toolbar">
        <div className="toolbar-left">
          <div className="filter-group">
            {filters.map(filter => (
              <button key={filter} className={`filter-tab ${activeFilter === filter ? 'active' : ''}`} onClick={() => setActiveFilter(filter)}>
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
                {[{ label: 'Name', value: 'name' }, { label: 'Email', value: 'email' }, { label: 'Status', value: 'status' }].map(opt => (
                  <button key={opt.value} className={`sort-dropdown-item ${sortField === opt.value ? 'active' : ''}`} onClick={() => handleSort(opt.value)}>
                    {opt.label} {sortField === opt.value ? (sortDir === 'asc' ? '↑' : '↓') : ''}
                  </button>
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
          <button className="add-btn" onClick={() => { resetNewSuperAdminForm(); setShowAddModal(true) }}>
            <Plus size={18} />
            <span>Add Super Admin</span>
          </button>
        </div>
      </div>

      {viewMode === 'list' ? (
        <div className="superadmin-table">
          <table>
            <thead>
              <tr>
                <th>Name</th>
                <th>Email</th>
                <th>Phone number</th>
                <th>Status</th>
                <th>Actions</th>
              </tr>
            </thead>
            <tbody>
              {filteredAdmins.map((admin) => (
                <tr key={admin.id}>
                  <td>
                    <div className="admin-cell">
                      <div className="admin-avatar">
                        {admin.avatar_url
                          ? <img src={admin.avatar_url} alt={`Profile picture of ${admin.name}`} style={{ width: '100%', height: '100%', borderRadius: '50%', objectFit: 'cover' }} />
                          : getInitials(admin.name)
                        }
                      </div>
                      <div className="admin-info">
                        <span className="admin-name">{admin.name}</span>
                      </div>
                    </div>
                  </td>
                  <td>{admin.email}</td>
                  <td>{admin.phone}</td>
                  <td>
                    <span className={`status-badge ${admin.status === 'Active' ? 'active' : 'inactive'}`}>
                      {admin.status}
                    </span>
                  </td>
                  <td>
                    <div className="action-buttons">
                      <button className="action-icon-btn" title="View" onClick={() => handleViewSuperAdmin(admin)}>
                        <Eye size={16} />
                      </button>
                      <button className="action-icon-btn" title="Edit" onClick={() => handleEditSuperAdmin(admin)}>
                        <Pencil size={16} />
                      </button>
                      <button className="action-icon-btn delete" title="Delete" onClick={() => handleDeleteSuperAdmin(admin)}>
                        <Trash2 size={16} />
                      </button>
                    </div>
                  </td>
                </tr>
              ))}
              {filteredAdmins.length === 0 && (
                <tr>
                  <td colSpan="5" style={{ textAlign: 'center', padding: '40px 20px', color: '#9ca3af' }}>
                    No super admins found
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      ) : (
        <div className="superadmin-grid">
          {filteredAdmins.map((admin) => (
            <div key={admin.id} className="admin-card">
              <div className="card-header">
                <div className="admin-avatar">
                  {admin.avatar_url
                    ? <img src={admin.avatar_url} alt={`Profile picture of ${admin.name}`} style={{ width: '100%', height: '100%', borderRadius: '50%', objectFit: 'cover' }} />
                    : admin.name.charAt(0)
                  }
                </div>
                <div className="admin-info">
                  <span className="admin-name">{admin.name}</span>
                  <span className="admin-role">{admin.role}</span>
                </div>
                <div className="action-buttons">
                  <button className="action-icon-btn" title="View" onClick={() => handleViewSuperAdmin(admin)}>
                    <Eye size={16} />
                  </button>
                  <button className="action-icon-btn" title="Edit" onClick={() => handleEditSuperAdmin(admin)}>
                    <Pencil size={16} />
                  </button>
                  <button className="action-icon-btn delete" title="Delete" onClick={() => handleDeleteSuperAdmin(admin)}>
                    <Trash2 size={16} />
                  </button>
                </div>
              </div>
              <div className="card-body">
                <div className="card-row">
                  <Mail size={14} />
                  <span>{admin.email}</span>
                </div>
                <div className="card-row">
                  <Phone size={14} />
                  <span>{admin.phone}</span>
                </div>
              </div>
              <div className="card-footer">
                <span className={`status-badge ${admin.status === 'Active' ? 'active' : 'inactive'}`}>
                  {admin.status}
                </span>
              </div>
            </div>
          ))}
        </div>
      )}

      {filteredAdmins.length === 0 && (
        <div className="empty-table">
          <p className="no-data-text">No super admins found. Click "Add Super Admin" to create one.</p>
        </div>
      )}

      {showAddModal && createPortal(
        <div className="modal-overlay" onClick={() => setShowAddModal(false)}>
          <div className="modal-container add-modal" onClick={(e) => e.stopPropagation()}>
            <div className="modal-header-simple">
              <h2>Add New Super Admin</h2>
              <button className="close-modal-btn" onClick={() => setShowAddModal(false)}>
                <X size={20} />
              </button>
            </div>
            
            <div className="modal-body-scroll">
              <div className="photo-upload-section">
                <span className="photo-label">Profile Photo</span>
                <div className="photo-upload-row">
                  <div className="photo-placeholder-circle" style={newSuperAdminPhoto ? { overflow: 'hidden' } : {}}>
                    {newSuperAdminPhoto ? <img src={newSuperAdminPhoto} alt="Preview" style={{ width: '100%', height: '100%', objectFit: 'cover', borderRadius: '50%' }} /> : <Image size={28} />}
                  </div>
                  <div className="photo-upload-content">
                    <input type="file" ref={newSuperAdminFileRef} accept="image/png,image/jpeg,image/gif" style={{ display: 'none' }} onChange={(e) => { if (e.target.files[0]) { setNewSuperAdminFile(e.target.files[0]); setNewSuperAdminPhoto(URL.createObjectURL(e.target.files[0])) } }} />
                    <div className="photo-actions">
                      <button className="upload-btn" onClick={() => newSuperAdminFileRef.current?.click()}>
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

              <div className="form-section-member">
                <div className="section-header-member">
                  <div className="section-icon-circle">
                    <User size={18} />
                  </div>
                  <div>
                    <h3>Personal Information</h3>
                    <p>Provide accurate personal details for the super admin account.</p>
                  </div>
                </div>

                <form id="new-superadmin-form" autoComplete="off">

                <div className="form-row-custom">
                  <div className="form-column">
                    <div className="form-group">
                      <label>First Name</label>
                      <input 
                        type="text" 
                        placeholder="Enter first name"
                        value={newSuperAdmin.firstName || ''}
                        onChange={(e) => { const val = e.target.value; setNewSuperAdmin(prev => ({...prev, firstName: val})); setFormErrors(prev => ({...prev, firstName: ''})) }}
                        style={formErrors.firstName ? { borderColor: '#dc2626' } : {}}
                        autoComplete="off"
                      />
                      {formErrors.firstName && <span style={{ fontSize: 12, color: '#dc2626', marginTop: 4, display: 'block' }}>{formErrors.firstName}</span>}
                    </div>

                    <div className="form-group">
                      <label>Phone Number</label>
                      <input 
                        type="tel" 
                        placeholder="Enter phone number"
                        value={newSuperAdmin.phone}
                        onChange={(e) => { const val = e.target.value; setNewSuperAdmin(prev => ({...prev, phone: val})) }}
                        autoComplete="off"
                      />
                    </div>

                    <div className="form-group">
                      <label>Email Address</label>
                      <input 
                        type="email" 
                        placeholder="Enter email address"
                        value={newSuperAdmin.email}
                        onChange={(e) => { const val = e.target.value; setNewSuperAdmin(prev => ({...prev, email: val})); setEmailValidation({ checking: false, isGoogle: null, message: '' }); setFormErrors(prev => ({...prev, email: ''})) }}
                        onBlur={(e) => handleValidateEmail(e.target.value)}
                        style={formErrors.email ? { borderColor: '#dc2626' } : {}}
                        autoComplete="off"
                      />
                      {formErrors.email && <span style={{ fontSize: 12, color: '#dc2626', marginTop: 4, display: 'block' }}>{formErrors.email}</span>}
                      {emailValidation.message && (
                        <span style={{ fontSize: 12, marginTop: 4, display: 'block', color: emailValidation.checking ? '#6b7280' : emailValidation.isGoogle ? '#16a34a' : emailValidation.isGoogle === false ? '#dc2626' : '#6b7280' }}>
                          {emailValidation.checking ? '...' : emailValidation.isGoogle ? ' ' : emailValidation.isGoogle === false ? ' ' : ' '} {emailValidation.message}
                        </span>
                      )}
                    </div>
                  </div>

                  <div className="form-column">
                    <div className="form-group">
                      <label>Last Name</label>
                      <input 
                        type="text" 
                        placeholder="Enter last name"
                        value={newSuperAdmin.lastName || ''}
                        onChange={(e) => { const val = e.target.value; setNewSuperAdmin(prev => ({...prev, lastName: val})); setFormErrors(prev => ({...prev, lastName: ''})) }}
                        style={formErrors.lastName ? { borderColor: '#dc2626' } : {}}
                        autoComplete="off"
                      />
                      {formErrors.lastName && <span style={{ fontSize: 12, color: '#dc2626', marginTop: 4, display: 'block' }}>{formErrors.lastName}</span>}
                    </div>

                    <div className="form-group">
                      <label>Address <span style={{ color: '#9ca3af' }}>(Optional)</span></label>
                      <input 
                        type="text" 
                        placeholder="Enter address"
                        value={newSuperAdmin.address}
                        onChange={(e) => { const val = e.target.value; setNewSuperAdmin(prev => ({...prev, address: val})) }}
                        autoComplete="off"
                      />
                    </div>

                    <div className="form-group">
                      <label>Password</label>
                      <div style={{ position: 'relative' }}>
                        <input 
                          type={showPassword ? 'text' : 'password'}
                          placeholder="Enter password"
                          value={newSuperAdmin.password}
                          onChange={(e) => { const val = e.target.value; setNewSuperAdmin(prev => ({...prev, password: val})); setFormErrors(prev => ({...prev, password: ''})) }}
                          style={formErrors.password ? { borderColor: '#dc2626', paddingRight: 40 } : { paddingRight: 40 }}
                          autoComplete="new-password"
                        />
                        <button type="button" onClick={() => setShowPassword(!showPassword)} style={{ position: 'absolute', right: 10, top: '50%', transform: 'translateY(-50%)', background: 'none', border: 'none', cursor: 'pointer', color: '#6b7280', padding: 4 }}>
                          {showPassword ? <EyeOff size={18} /> : <Eye size={18} />}
                        </button>
                      </div>
                      {formErrors.password && <span style={{ fontSize: 12, color: '#dc2626', marginTop: 4, display: 'block' }}>{formErrors.password}</span>}
                    </div>
                  </div>
                </div>
                </form>
              </div>
            </div>

            <div className="modal-footer">
              <button className="cancel-btn" onClick={() => setShowAddModal(false)}>Close</button>
              <button className="submit-btn" onClick={handleSaveNewSuperAdmin} disabled={saving}>{saving ? 'Saving...' : 'Save Details'}</button>
            </div>
          </div>
        </div>
      , document.body)}

      {showViewModal && selectedSuperAdmin && createPortal(
        <div className="modal-overlay" onClick={() => setShowViewModal(false)}>
          <div className="modal-container view-staff-modal" onClick={(e) => e.stopPropagation()}>
            <div className="modal-header-simple">
              <h2>Super Admin Details</h2>
              <button className="close-modal-btn" onClick={() => setShowViewModal(false)}>
                <X size={20} />
              </button>
            </div>
            
            <div className="modal-body-scroll">
              <div className="staff-profile-header">
                <div className="staff-profile-avatar-wrapper">
                  <div className="staff-profile-avatar">
                    {selectedSuperAdmin.avatar_url
                      ? <img src={selectedSuperAdmin.avatar_url} alt={`Profile picture of ${selectedSuperAdmin.name}`} style={{ width: '100%', height: '100%', borderRadius: '50%', objectFit: 'cover' }} />
                      : selectedSuperAdmin.name.split(' ').map(n => n[0]).join('')
                    }
                  </div>
                  <span className="status-dot active"></span>
                </div>
                <div className="staff-profile-info">
                  <h3>{selectedSuperAdmin.name}</h3>
                  <div className="staff-profile-meta">
                    <span className="staff-role-badge">
                      <Shield size={12} />
                      {selectedSuperAdmin.role}
                    </span>
                  </div>
                </div>
                <div className="staff-profile-actions">
                  <button className="edit-profile-btn" onClick={() => { setShowViewModal(false); handleEditSuperAdmin(selectedSuperAdmin); }}>
                    <Pencil size={14} />
                    <span>Edit Profile</span>
                  </button>
                  <button className="deactivate-btn" onClick={() => { setShowViewModal(false); handleDeleteSuperAdmin(selectedSuperAdmin); }}>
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
                        <h4>Personal Information</h4>
                        <p className="section-subtitle">Basic info for identification and communication.</p>
                      </div>
                    </div>
                    <div className="details-grid">
                      <div className="detail-item">
                        <span className="detail-label">Full Name</span>
                        <span className="detail-value">{selectedSuperAdmin.name}</span>
                      </div>
                      <div className="detail-item">
                        <span className="detail-label">Email Address</span>
                        <span className="detail-value">{selectedSuperAdmin.email}</span>
                      </div>
                      <div className="detail-item">
                        <span className="detail-label">Phone Number</span>
                        <span className="detail-value">{selectedSuperAdmin.phone || 'Not provided'}</span>
                      </div>
                      <div className="detail-item">
                        <span className="detail-label">Created Account Date</span>
                        <span className="detail-value">{selectedSuperAdmin.created_at ? new Date(selectedSuperAdmin.created_at).toLocaleDateString('en-US', { month: 'long', day: 'numeric', year: 'numeric' }) : 'N/A'}</span>
                      </div>
                    </div>
                  </div>

                  <div className="staff-details-section">
                    <div className="section-header-view">
                      <div className="section-icon-circle-blue">
                        <Briefcase size={16} />
                      </div>
                      <div>
                        <h4>Account Status</h4>
                        <p className="section-subtitle">Shows current account role and status.</p>
                      </div>
                    </div>
                    <div className="employment-card">
                      <div className="employment-item">
                        <span className="employment-label">ROLE</span>
                        <span className="employment-value">{selectedSuperAdmin.role}</span>
                      </div>
                      <div className="employment-item">
                        <span className="employment-label">ADMIN ID</span>
                        <span className="employment-value employee-id">#{selectedSuperAdmin.id ? `GF-${String(selectedSuperAdmin.id).padStart(4, '0')}` : 'N/A'}</span>
                      </div>
                    </div>
                  </div>
                </div>

                <div className="view-staff-right">
                </div>
              </div>
            </div>

            <div className="modal-footer-center">
              <button className="close-btn-outline" onClick={() => setShowViewModal(false)}>Close</button>
            </div>
          </div>
        </div>
      , document.body)}

      {showEditModal && selectedSuperAdmin && createPortal(
        <div className="modal-overlay" onClick={() => setShowEditModal(false)}>
          <div className="modal-container edit-modal" onClick={(e) => e.stopPropagation()}>
            <div className="modal-header-simple">
              <h2>Edit Super Admin</h2>
              <button className="close-modal-btn" onClick={() => setShowEditModal(false)}>
                <X size={20} />
              </button>
            </div>
            
            <div className="modal-body-scroll">
              <div className="photo-upload-section">
                <span className="photo-label">Profile Photo</span>
                <div className="photo-upload-row">
                  <div className="photo-placeholder-circle" style={editSuperAdminPhoto || selectedSuperAdmin.avatar_url ? { overflow: 'hidden' } : {}}>
                    {editSuperAdminPhoto ? <img src={editSuperAdminPhoto} alt="Preview" style={{ width: '100%', height: '100%', objectFit: 'cover', borderRadius: '50%' }} /> : selectedSuperAdmin.avatar_url ? <img src={selectedSuperAdmin.avatar_url} alt={`Profile picture of ${selectedSuperAdmin.name}`} style={{ width: '100%', height: '100%', objectFit: 'cover', borderRadius: '50%' }} /> : <User size={28} />}
                  </div>
                  <div className="photo-upload-content">
                    <input type="file" ref={editSuperAdminFileRef} accept="image/png,image/jpeg,image/gif" style={{ display: 'none' }} onChange={(e) => { if (e.target.files[0]) { setEditSuperAdminFile(e.target.files[0]); setEditSuperAdminPhoto(URL.createObjectURL(e.target.files[0])) } }} />
                    <div className="photo-actions">
                      <button className="upload-btn" onClick={() => editSuperAdminFileRef.current?.click()}>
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

              <div className="form-fields">
                <div className="form-row">
                  <div className="form-group">
                    <label>Full Name</label>
                    <input 
                      type="text" 
                      value={editSuperAdmin.fullName}
                      onChange={(e) => { const val = e.target.value; setEditSuperAdmin(prev => ({...prev, fullName: val})) }}
                    />
                  </div>
                  <div className="form-group">
                    <label>Email Address</label>
                    <input 
                      type="email" 
                      value={editSuperAdmin.email}
                      onChange={(e) => { const val = e.target.value; setEditSuperAdmin(prev => ({...prev, email: val})) }}
                    />
                  </div>
                </div>

                <div className="form-row">
                  <div className="form-group">
                    <label>Phone Number</label>
                    <input 
                      type="tel" 
                      value={editSuperAdmin.phone}
                      onChange={(e) => { const val = e.target.value; setEditSuperAdmin(prev => ({...prev, phone: val})) }}
                    />
                  </div>
                </div>

                <div className="form-group form-group-full">
                  <label>Address</label>
                  <input 
                    type="text" 
                    value={editSuperAdmin.address}
                    onChange={(e) => { const val = e.target.value; setEditSuperAdmin(prev => ({...prev, address: val})) }}
                  />
                </div>
              </div>
            </div>

            <div className="modal-footer">
              <button className="cancel-btn" onClick={() => setShowEditModal(false)}>Close</button>
              <button className="submit-btn" onClick={handleSaveEditSuperAdmin} disabled={saving}>{saving ? 'Saving...' : 'Save Changes'}</button>
            </div>
          </div>
        </div>
      , document.body)}

      {showDeleteModal && selectedSuperAdmin && createPortal(
        <div className="modal-overlay" onClick={() => setShowDeleteModal(false)}>
          <div className="modal-container delete-modal" onClick={(e) => e.stopPropagation()}>
            <div className="modal-header-simple">
              <h2>Delete Super Admin</h2>
              <button className="close-modal-btn" onClick={() => setShowDeleteModal(false)}>
                <X size={20} />
              </button>
            </div>
            
            <div className="modal-body">
              <p style={{ marginBottom: '20px', color: '#374151' }}>
                Are you sure you want to delete <strong>{selectedSuperAdmin.name}</strong>? This action cannot be undone.
              </p>
            </div>

            <div className="modal-footer">
              <button className="cancel-btn" onClick={() => setShowDeleteModal(false)}>Cancel</button>
              <button className="delete-btn" onClick={confirmDelete} disabled={saving}>{saving ? 'Deleting...' : 'Delete'}</button>
            </div>
          </div>
        </div>
      , document.body)}

      {showWebcam && createPortal(
        <WebcamCapture 
          onCapture={(photo) => {
            if (showWebcam === 'new') {
              setNewSuperAdminPhoto(photo)
              setNewSuperAdminFile(null)
            } else {
              setEditSuperAdminPhoto(photo)
              setEditSuperAdminFile(null)
            }
            setShowWebcam(null)
          }}
          onClose={() => setShowWebcam(null)}
        />
      , document.body)}
    </motion.div>
  )
}

export default SuperAdminManagement

