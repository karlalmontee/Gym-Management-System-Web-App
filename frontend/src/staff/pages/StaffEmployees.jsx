import { useState, useEffect, useCallback, useRef } from 'react'
import { Plus, Grid3X3, List, SlidersHorizontal, Eye, EyeOff, Pencil, Trash2, MoreVertical, Mail, Phone, X, Upload, Camera, Image, MapPin, User, Briefcase, Calendar, Users, FileText, BarChart3, Clock, CheckCircle, Activity } from 'lucide-react'
import { motion } from 'framer-motion'
import { useAuth } from '../../context/AuthContext'
import staffApi from '../../api/staffApi'
import WebcamCapture from '../../shared/WebcamCapture'
import AdminPasswordModal from '../../shared/components/AdminPasswordModal'
import '../../shared/components/AdminPasswordModal.css'
import './StaffEmployees.css'

const STATIC_STAFF = []

function normalizeStaff(s) {
  return {
    id: s.id,
    name: s.name,
    email: s.email,
    phone: s.phone ?? '',
    role: s.role ?? 'staff',
    status: 'Active',
    branch: s.branch?.name ?? '',
    branch_id: s.branch_id ?? null,
    avatar_url: s.avatar_url ?? null,
    created_at: s.created_at ?? '',
    rawAttendance: s.attendance ?? [],
  }
}

function StaffEmployees() {
  const { token, user } = useAuth()
  const [staffData, setStaffData] = useState(null)
  const [pageLoading, setPageLoading] = useState(true)
  const [activeFilter, setActiveFilter] = useState('All')
  const [viewMode, setViewMode] = useState('list')
  const [showAddStaffModal, setShowAddStaffModal] = useState(false)
  const [showViewStaffModal, setShowViewStaffModal] = useState(false)
  const [showEditStaffModal, setShowEditStaffModal] = useState(false)
  const [showDeleteModal, setShowDeleteModal] = useState(false)
  const [selectedStaff, setSelectedStaff] = useState(null)
  const [saving, setSaving] = useState(false)
  const [newStaff, setNewStaff] = useState({
    fullName: '',
    email: '',
    phone: '',
    password: '',
    role: '',
    address: ''
  })
  const [editStaff, setEditStaff] = useState({
    fullName: '',
    email: '',
    phone: '',
    role: '',
    address: ''
  })
  const [showPassword, setShowPassword] = useState(false)
  const [newStaffPhoto, setNewStaffPhoto] = useState(null)
  const [editStaffPhoto, setEditStaffPhoto] = useState(null)
  const [newStaffFile, setNewStaffFile] = useState(null)
  const [editStaffFile, setEditStaffFile] = useState(null)
  const newStaffFileRef = useRef(null)
  const editStaffFileRef = useRef(null)
  const [showWebcam, setShowWebcam] = useState(null)
  const [showAdminPasswordModal, setShowAdminPasswordModal] = useState(false)
  const [pendingAction, setPendingAction] = useState(null)
  const [sortField, setSortField] = useState('name')
  const [sortDir, setSortDir] = useState('asc')
  const [showSortMenu, setShowSortMenu] = useState(false)

  const fetchStaff = useCallback(async () => {
    if (!token) { setStaffData(STATIC_STAFF); setPageLoading(false); return }
    try {
      const res = await staffApi.getStaff({ per_page: 100 })
      if (res.success) {
        setStaffData((res.data.data ?? res.data).map(normalizeStaff))
      } else { setStaffData(STATIC_STAFF) }
    } catch { setStaffData(STATIC_STAFF) }
    finally { setPageLoading(false) }
  }, [token])

  useEffect(() => { fetchStaff() }, [fetchStaff])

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
      role: staff.role,
      address: ''
    })
    setEditStaffPhoto(null)
    setEditStaffFile(null)
    setShowEditStaffModal(true)
  }

  const handleDeleteStaff = (staff) => {
    setSelectedStaff(staff)
    setShowDeleteModal(true)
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

  const doSaveNewStaff = async () => {
    if (!token) { setShowAddStaffModal(false); return }
    if (!newStaff.fullName.trim() || !newStaff.email.trim() || !newStaff.password) {
      alert('Full name, email, and password are required.'); return
    }
    setSaving(true)
    try {
      const payload = new FormData()
      payload.append('name', newStaff.fullName)
      payload.append('email', newStaff.email)
      payload.append('password', newStaff.password)
      if (newStaff.phone) payload.append('phone', newStaff.phone)
      if (newStaff.role) payload.append('role', newStaff.role === 'branch-manager' ? 'manager' : newStaff.role)
      if (newStaffFile) payload.append('photo', newStaffFile)
      await staffApi.createStaff(payload)
      setShowAddStaffModal(false)
      setNewStaff({ fullName: '', email: '', phone: '', password: '', role: '', address: '' })
      setNewStaffPhoto(null)
      setNewStaffFile(null)
      await fetchStaff()
    } catch (err) {
      alert(err.response?.data?.message ?? 'Failed to create staff.')
    } finally { setSaving(false) }
  }

  const handleSaveNewStaff = () => {
    if (!newStaff.fullName.trim() || !newStaff.email.trim() || !newStaff.password) {
      alert('Full name, email, and password are required.'); return
    }
    requestAdminAuth(doSaveNewStaff)
  }

  const doSaveEditStaff = async () => {
    if (!token || !selectedStaff) { setShowEditStaffModal(false); return }
    setSaving(true)
    try {
      const payload = new FormData()
      payload.append('name', editStaff.fullName)
      payload.append('email', editStaff.email)
      if (editStaff.phone) payload.append('phone', editStaff.phone)
      if (editStaff.role) payload.append('role', editStaff.role)
      if (editStaffFile) payload.append('photo', editStaffFile)
      await staffApi.updateStaff(selectedStaff.id, payload)
      setShowEditStaffModal(false)
      setEditStaffPhoto(null)
      setEditStaffFile(null)
      await fetchStaff()
    } catch (err) {
      alert(err.response?.data?.message ?? 'Failed to update staff.')
    } finally { setSaving(false) }
  }

  const handleSaveEditStaff = () => {
    requestAdminAuth(doSaveEditStaff)
  }

  const doConfirmDelete = async () => {
    if (!token || !selectedStaff) { setShowDeleteModal(false); return }
    try {
      await staffApi.deleteStaff(selectedStaff.id)
      setShowDeleteModal(false)
      setSelectedStaff(null)
      await fetchStaff()
    } catch (err) {
      alert(err.response?.data?.message ?? 'Failed to delete staff.')
    }
  }

  const confirmDelete = () => {
    requestAdminAuth(doConfirmDelete)
  }

  const filters = ['All', 'Active', 'On Leave']

  const handleSort = (field) => {
    if (sortField === field) { setSortDir(prev => prev === 'asc' ? 'desc' : 'asc') }
    else { setSortField(field); setSortDir('asc') }
    setShowSortMenu(false)
  }

  const staffMembers = (staffData ?? []).filter(s => !user || s.id !== user.id)

  const filteredStaff = (activeFilter === 'All'
    ? staffMembers
    : staffMembers.filter(s => s.status === activeFilter)
  ).sort((a, b) => {
    let valA = (a[sortField] ?? '').toString().toLowerCase()
    let valB = (b[sortField] ?? '').toString().toLowerCase()
    if (valA < valB) return sortDir === 'asc' ? -1 : 1
    if (valA > valB) return sortDir === 'asc' ? 1 : -1
    return 0
  })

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
                {[{ label: 'Name', value: 'name' }, { label: 'Role', value: 'role' }, { label: 'Status', value: 'status' }].map(opt => (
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
                          : staff.name.charAt(0)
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
                <button className="action-btn">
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
                <span className="role-label">{staff.role}</span>
                <span className={`status-badge ${staff.status === 'Active' ? 'active' : 'on-leave'}`}>
                  {staff.status}
                </span>
              </div>
            </div>
          ))}
        </div>
      )}

      {showAddStaffModal && (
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
                      onChange={(e) => setNewStaff({ ...newStaff, fullName: e.target.value })}
                    />
                  </div>
                  <div className="form-group">
                    <label>Email Address</label>
                    <input
                      type="email"
                      placeholder="john.doe@email.com"
                      value={newStaff.email}
                      onChange={(e) => setNewStaff({ ...newStaff, email: e.target.value })}
                    />
                  </div>
                </div>

                <div className="form-row">
                  <div className="form-group">
                    <label>Phone Number</label>
                    <input
                      type="tel"
                      placeholder="+63 9XX XXX XXXX"
                      value={newStaff.phone}
                      onChange={(e) => setNewStaff({ ...newStaff, phone: e.target.value })}
                    />
                  </div>
                  <div className="form-group">
                    <label>Password</label>
                    <div className="password-input-wrapper">
                      <input
                        type={showPassword ? 'text' : 'password'}
                        placeholder="Min 8 characters"
                        value={newStaff.password}
                        onChange={(e) => setNewStaff({ ...newStaff, password: e.target.value })}
                      />
                      <button type="button" className="password-toggle-btn" onClick={() => setShowPassword(!showPassword)}>
                        {showPassword ? <EyeOff size={18} /> : <Eye size={18} />}
                      </button>
                    </div>
                  </div>
                </div>

                <div className="form-group form-group-full">
                  <label>Role</label>
                  <select
                    value={newStaff.role}
                    onChange={(e) => setNewStaff({ ...newStaff, role: e.target.value })}
                  >
                    <option value="">Select a role</option>
                    <option value="staff">Staff</option>
                    <option value="branch-manager">Branch Manager</option>
                  </select>
                </div>

              </div>
            </div>

            <div className="modal-footer">
              <button className="cancel-btn" onClick={() => setShowAddStaffModal(false)}>Close</button>
              <button className="submit-btn" onClick={handleSaveNewStaff} disabled={saving}>{saving ? 'Saving...' : 'Save Details'}</button>
            </div>
          </div>
        </div>
      )}

      {showViewStaffModal && selectedStaff && (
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
                      Downtown Branch
                    </span>
                  </div>
                </div>
                <div className="staff-profile-actions">
                  <button className="edit-profile-btn" onClick={() => { setShowViewStaffModal(false); handleEditStaff(selectedStaff); }}>
                    <Pencil size={14} />
                    <span>Edit Profile</span>
                  </button>
                  <button className="deactivate-btn">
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
                        <span className="detail-value">{selectedStaff.created_at ? new Date(selectedStaff.created_at).toLocaleDateString('en-US', { month: 'short', day: '2-digit', year: 'numeric' }) : 'N/A'}</span>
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
                        <span className="employment-value employee-id">#GF-2940-AM</span>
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
      )}

      {showEditStaffModal && selectedStaff && (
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
                      onChange={(e) => setEditStaff({ ...editStaff, fullName: e.target.value })}
                    />
                  </div>
                  <div className="form-group">
                    <label>Email Address</label>
                    <input
                      type="email"
                      value={editStaff.email}
                      onChange={(e) => setEditStaff({ ...editStaff, email: e.target.value })}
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
                      onChange={(e) => setEditStaff({ ...editStaff, phone: e.target.value })}
                    />
                  </div>
                  <div className="form-group">
                    <label>Role</label>
                    <select
                      value={editStaff.role}
                      onChange={(e) => setEditStaff({ ...editStaff, role: e.target.value })}
                    >
                      <option value="staff">Staff</option>
                      <option value="manager">Branch Manager</option>
                    </select>
                  </div>
                </div>

              </div>
            </div>

            <div className="modal-footer">
              <button className="cancel-btn" onClick={() => setShowEditStaffModal(false)}>Cancel</button>
              <button className="submit-btn" onClick={handleSaveEditStaff} disabled={saving}>{saving ? 'Updating...' : 'Update Details'}</button>
            </div>
          </div>
        </div>
      )}

      {showDeleteModal && selectedStaff && (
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
      )}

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

      <AdminPasswordModal
        isOpen={showAdminPasswordModal}
        onClose={() => { setShowAdminPasswordModal(false); setPendingAction(null) }}
        onVerified={handleAdminVerified}
        actionLabel="Confirm"
      />
    </motion.div>
  )
}

export default StaffEmployees
