import { useState, useEffect, useCallback, useRef } from 'react'
import { Plus, Grid3X3, List, SlidersHorizontal, Eye, EyeOff, Pencil, Trash2, MoreVertical, Mail, Phone, X, Upload, Camera, Image, MapPin, User, Briefcase, Calendar, Users, FileText, BarChart3, Clock, CheckCircle, Activity } from 'lucide-react'
import { motion } from 'framer-motion'
import managerApi from '../../api/managerApi'
import { useAuth } from '../../context/AuthContext'
import WebcamCapture from '../../shared/WebcamCapture'
import AdminPasswordModal from '../../shared/components/AdminPasswordModal'
import '../../shared/components/AdminPasswordModal.css'
import './ManagerStaff.css'

const STATIC_STAFF = []

function getInitials(name) {
  return name ? name.split(' ').map(n => n[0]).join('').toUpperCase().slice(0, 2) : '?'
}

function normalizeStaff(s) {
  return {
    id: s.id,
    name: s.name,
    email: s.email,
    phone: s.phone ?? '',
    role: s.role === 'manager' ? 'Branch Manager' : (s.role ? s.role.charAt(0).toUpperCase() + s.role.slice(1) : 'Staff'),
    branch: s.branch?.name ?? '',
    branch_id: s.branch_id ?? s.branch?.id ?? '',
    status: 'Active',
    avatar_url: s.avatar_url ?? null,
    created_at: s.created_at ?? '',
    address: s.address ?? '',
    date_of_birth: s.date_of_birth ?? '',
    gender: s.gender ?? '',
  }
}

function ManagerStaff() {
  const { token } = useAuth()
  const [staffMembers, setStaffMembers] = useState(null)
  const [pageLoading, setPageLoading] = useState(true)
  const [activeFilter, setActiveFilter] = useState('All')
  const [viewMode, setViewMode] = useState('list')
  const [sortField, setSortField] = useState('name')
  const [sortDirection, setSortDirection] = useState('asc')
  const [showSortDropdown, setShowSortDropdown] = useState(false)
  const [showAddStaffModal, setShowAddStaffModal] = useState(false)
  const [showViewStaffModal, setShowViewStaffModal] = useState(false)
  const [showEditStaffModal, setShowEditStaffModal] = useState(false)
  const [showDeleteModal, setShowDeleteModal] = useState(false)
  const [selectedStaff, setSelectedStaff] = useState(null)
  const [saving, setSaving] = useState(false)
  const [newStaff, setNewStaff] = useState({ fullName: '', email: '', phone: '', password: '', dateOfBirth: '', role: '', address: '' })
  const [showPassword, setShowPassword] = useState(false)
  const [editStaff, setEditStaff] = useState({ fullName: '', email: '', phone: '', dateOfBirth: '', role: '', address: '' })
  const [newStaffPhoto, setNewStaffPhoto] = useState(null)
  const [editStaffPhoto, setEditStaffPhoto] = useState(null)
  const [newStaffFile, setNewStaffFile] = useState(null)
  const [editStaffFile, setEditStaffFile] = useState(null)
  const newStaffFileRef = useRef(null)
  const editStaffFileRef = useRef(null)
  const [showWebcam, setShowWebcam] = useState(null)
  const [showAdminPasswordModal, setShowAdminPasswordModal] = useState(false)
  const [pendingAction, setPendingAction] = useState(null)

  const requestAdminAuth = (action) => {
    setPendingAction(() => action)
    setShowAdminPasswordModal(true)
  }
  const handleAdminVerified = () => {
    setShowAdminPasswordModal(false)
    if (pendingAction) pendingAction()
    setPendingAction(null)
  }

  const fetchStaff = useCallback(async () => {
    if (!token) { setStaffMembers(STATIC_STAFF); setPageLoading(false); return }
    try {
      const res = await managerApi.getStaff({ per_page: 100 })
      if (res.success) {
        setStaffMembers((res.data.data ?? res.data).map(normalizeStaff))
      } else { setStaffMembers(STATIC_STAFF) }
    } catch { setStaffMembers(STATIC_STAFF) }
    finally { setPageLoading(false) }
  }, [token])

  useEffect(() => { fetchStaff() }, [fetchStaff])

  const filters = ['All', 'Active', 'On Leave']

  const staffList = staffMembers ?? []
  const filteredStaff = (activeFilter === 'All'
    ? staffList
    : staffList.filter(s => s.status === activeFilter)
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

  const handleViewStaff = (staff) => { setSelectedStaff(staff); setShowViewStaffModal(true) }
  const handleEditStaff = (staff) => {
    setSelectedStaff(staff)
    setEditStaff({ fullName: staff.name, email: staff.email, phone: staff.phone, dateOfBirth: staff.date_of_birth || '', role: staff.role === 'Branch Manager' ? 'manager' : 'staff', address: staff.address || '' })
    setShowEditStaffModal(true)
  }
  const handleDeleteStaff = (staff) => { setSelectedStaff(staff); setShowDeleteModal(true) }
  const doConfirmDelete = async () => {
    if (!token || !selectedStaff) { setShowDeleteModal(false); return }
    try {
      await managerApi.deleteStaff(selectedStaff.id)
      setShowDeleteModal(false)
      setSelectedStaff(null)
      await fetchStaff()
    } catch (err) {
      alert(err.response?.data?.message ?? 'Failed to delete staff.')
      setShowDeleteModal(false)
    }
  }
  const confirmDelete = () => {
    requestAdminAuth(doConfirmDelete)
  }

  const doSaveNewStaff = async () => {
    if (!token) { setShowAddStaffModal(false); return }
    setSaving(true)
    try {
      const payload = new FormData()
      payload.append('name', newStaff.fullName)
      payload.append('email', newStaff.email)
      if (newStaff.password) payload.append('password', newStaff.password)
      if (newStaff.phone) payload.append('phone', newStaff.phone)
      if (newStaff.role) payload.append('role', newStaff.role)
      if (newStaff.address) payload.append('address', newStaff.address)
      if (newStaffFile) payload.append('photo', newStaffFile)
      await managerApi.createStaff(payload)
      setShowAddStaffModal(false)
      setNewStaff({ fullName: '', email: '', phone: '', password: '', dateOfBirth: '', role: '', address: '' })
      setNewStaffPhoto(null)
      setNewStaffFile(null)
      await fetchStaff()
    } catch (err) {
      alert(err.response?.data?.message ?? 'Failed to create staff.')
    } finally { setSaving(false) }
  }
  const handleSaveNewStaff = () => {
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
      if (editStaff.address) payload.append('address', editStaff.address)
      if (editStaffFile) payload.append('photo', editStaffFile)
      await managerApi.updateStaff(selectedStaff.id, payload)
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

  return (
    <motion.div className="mgs-staff-page" initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.4 }}>
      <div className="mgs-staff-toolbar">
        <div className="mgs-toolbar-left">
          <div className="mgs-filter-group">
            {filters.map((filter) => (
              <button key={filter} className={`mgs-filter-tab ${activeFilter === filter ? 'active' : ''}`} onClick={() => setActiveFilter(filter)}>{filter}</button>
            ))}
          </div>
        </div>
        <div className="mgs-toolbar-right">
          <div className="mgs-sort-dropdown-wrapper">
            <button className="mgs-sort-btn" onClick={() => setShowSortDropdown(!showSortDropdown)}>
              <SlidersHorizontal size={16} /><span>Sort</span>
            </button>
            {showSortDropdown && (
              <div className="mgs-dropdown-menu">
                <button className={`mgs-dropdown-item ${sortField === 'name' ? 'active' : ''}`} onClick={() => handleSort('name')}>Name {sortField === 'name' && (sortDirection === 'asc' ? '↑' : '↓')}</button>
                <button className={`mgs-dropdown-item ${sortField === 'role' ? 'active' : ''}`} onClick={() => handleSort('role')}>Role {sortField === 'role' && (sortDirection === 'asc' ? '↑' : '↓')}</button>
                <button className={`mgs-dropdown-item ${sortField === 'status' ? 'active' : ''}`} onClick={() => handleSort('status')}>Status {sortField === 'status' && (sortDirection === 'asc' ? '↑' : '↓')}</button>
                <button className={`mgs-dropdown-item ${sortField === 'branch' ? 'active' : ''}`} onClick={() => handleSort('branch')}>Branch {sortField === 'branch' && (sortDirection === 'asc' ? '↑' : '↓')}</button>
              </div>
            )}
          </div>
          <div className="mgs-view-toggle-group">
            <button className={`mgs-view-toggle-btn ${viewMode === 'list' ? 'active' : ''}`} onClick={() => setViewMode('list')}><List size={18} /></button>
            <button className={`mgs-view-toggle-btn ${viewMode === 'grid' ? 'active' : ''}`} onClick={() => setViewMode('grid')}><Grid3X3 size={18} /></button>
          </div>
          <button className="mgs-add-staff-btn" onClick={() => setShowAddStaffModal(true)}><Plus size={18} /><span>Add Staff</span></button>
        </div>
      </div>

      {viewMode === 'list' ? (
        <div className="mgs-staff-table">
          <table>
            <thead>
              <tr><th>Staff</th><th>Role</th><th>Phone number</th><th>Branch</th><th>Status</th><th>Actions</th></tr>
            </thead>
            <tbody>
              {filteredStaff.map((staff) => (
                <tr key={staff.id}>
                  <td>
                    <div className="mgs-staff-cell">
                      <div className="mgs-staff-avatar">
                        {staff.avatar_url
                          ? <img src={staff.avatar_url} alt={`Profile picture of ${staff.name}`} style={{ width: '100%', height: '100%', borderRadius: '50%', objectFit: 'cover' }} />
                          : getInitials(staff.name)
                        }
                      </div>
                      <div className="mgs-staff-info"><span className="mgs-staff-name">{staff.name}</span><span className="mgs-staff-email">{staff.email}</span></div>
                    </div>
                  </td>
                  <td>{staff.role}</td>
                  <td>{staff.phone}</td>
                  <td>{staff.branch}</td>
                  <td><span className={`mgs-status-badge ${staff.status === 'Active' ? 'active' : 'on-leave'}`}>{staff.status}</span></td>
                  <td>
                    <div className="mgs-action-buttons">
                      <button className="mgs-action-icon-btn" title="View" onClick={() => handleViewStaff(staff)}><Eye size={16} /></button>
                      <button className="mgs-action-icon-btn" title="Edit" onClick={() => handleEditStaff(staff)}><Pencil size={16} /></button>
                      <button className="mgs-action-icon-btn delete" title="Delete" onClick={() => handleDeleteStaff(staff)}><Trash2 size={16} /></button>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      ) : (
        <div className="mgs-staff-grid">
          {filteredStaff.map((staff) => (
            <div key={staff.id} className="mgs-staff-card">
              <div className="mgs-card-header">
                <div className="mgs-staff-avatar large">
                  {staff.avatar_url
                    ? <img src={staff.avatar_url} alt={`Profile picture of ${staff.name}`} style={{ width: '100%', height: '100%', borderRadius: '50%', objectFit: 'cover' }} />
                    : staff.name.charAt(0)
                  }
                </div>
                <div className="mgs-staff-info"><span className="mgs-staff-name">{staff.name}</span><span className="mgs-staff-role">{staff.role}</span></div>
                <button className="mgs-action-btn" onClick={() => handleEditStaff(staff)}><MoreVertical size={18} /></button>
              </div>
              <div className="mgs-card-body">
                <div className="mgs-card-row"><Mail size={14} /><span>{staff.email}</span></div>
                <div className="mgs-card-row"><Phone size={14} /><span>{staff.phone}</span></div>
              </div>
              <div className="mgs-card-footer">
                <span className="mgs-branch-name">{staff.branch}</span>
                <span className={`mgs-status-badge ${staff.status === 'Active' ? 'active' : 'on-leave'}`}>{staff.status}</span>
              </div>
            </div>
          ))}
        </div>
      )}

      {showAddStaffModal && (
        <div className="mgs-modal-overlay" onClick={() => setShowAddStaffModal(false)}>
          <div className="mgs-modal-container mgs-add-staff-modal" onClick={(e) => e.stopPropagation()}>
            <div className="mgs-modal-header-simple"><h2>Add New Staff</h2><button className="mgs-close-modal-btn" onClick={() => setShowAddStaffModal(false)}><X size={20} /></button></div>
            <div className="mgs-modal-body-scroll">
              <div className="mgs-photo-upload-section">
                <span className="mgs-photo-label">Staff Photo</span>
                <div className="mgs-photo-upload-row">
                  <div className="mgs-photo-placeholder-circle" style={newStaffPhoto ? { overflow: 'hidden' } : {}}>
                    {newStaffPhoto ? <img src={newStaffPhoto} alt="Preview" style={{ width: '100%', height: '100%', objectFit: 'cover', borderRadius: '50%' }} /> : <Image size={28} />}
                  </div>
                  <div className="mgs-photo-upload-content">
                    <input type="file" ref={newStaffFileRef} accept="image/png,image/jpeg,image/gif" style={{ display: 'none' }} onChange={(e) => { if (e.target.files[0]) { setNewStaffPhoto(URL.createObjectURL(e.target.files[0])); setNewStaffFile(e.target.files[0]) } }} />
                    <div className="mgs-photo-actions"><button className="mgs-upload-btn" onClick={() => newStaffFileRef.current?.click()}><Upload size={16} /><span>Upload</span></button><button className="mgs-camera-btn" onClick={() => setShowWebcam('new')}><Camera size={16} /><span>Open Camera</span></button></div>
                    <span className="mgs-photo-hint">Min 400×400px, JPG or PNG format.</span>
                  </div>
                </div>
              </div>
              <div className="mgs-staff-form-fields">
                <div className="mgs-form-row">
                  <div className="mgs-form-group"><label>Full Name</label><input type="text" placeholder="John Doe" value={newStaff.fullName} onChange={(e) => setNewStaff({...newStaff, fullName: e.target.value})} /></div>
                  <div className="mgs-form-group"><label>Email Address</label><input type="email" placeholder="john.doe@email.com" value={newStaff.email} onChange={(e) => setNewStaff({...newStaff, email: e.target.value})} /></div>
                </div>
                <div className="mgs-form-row">
                  <div className="mgs-form-group"><label>Phone Number</label><input type="tel" placeholder="+1 (555) 000-0000" value={newStaff.phone} onChange={(e) => setNewStaff({...newStaff, phone: e.target.value})} /></div>
                  <div className="mgs-form-group"><label>Password</label><div className="password-input-wrapper"><input type={showPassword ? 'text' : 'password'} placeholder="Min 8 characters" value={newStaff.password} onChange={(e) => setNewStaff({...newStaff, password: e.target.value})} /><button type="button" className="password-toggle-btn" onClick={() => setShowPassword(!showPassword)}>{showPassword ? <EyeOff size={18} /> : <Eye size={18} />}</button></div></div>
                </div>
                <div className="mgs-form-row">
                  <div className="mgs-form-group">
                    <label>Role</label>
                    <select value={newStaff.role} onChange={(e) => setNewStaff({...newStaff, role: e.target.value})}>
                      <option value="">Select a role</option>
                      <option value="staff">Staff</option>
                      <option value="trainer">Trainer</option>
                    </select>
                  </div>
                </div>
                <div className="mgs-form-group mgs-form-group-full"><label>Address</label><input type="text" placeholder="Street Address, City, State, ZIP" value={newStaff.address} onChange={(e) => setNewStaff({...newStaff, address: e.target.value})} /></div>
              </div>
            </div>
            <div className="mgs-modal-footer"><button className="mgs-cancel-btn" onClick={() => setShowAddStaffModal(false)}>Close</button><button className="mgs-submit-btn" onClick={handleSaveNewStaff} disabled={saving}>{saving ? 'Saving...' : 'Save Details'}</button></div>
          </div>
        </div>
      )}

      {showViewStaffModal && selectedStaff && (
        <div className="mgs-modal-overlay" onClick={() => setShowViewStaffModal(false)}>
          <div className="mgs-modal-container mgs-view-staff-modal" onClick={(e) => e.stopPropagation()}>
            <div className="mgs-modal-header-simple"><h2>Staff Details</h2><button className="mgs-close-modal-btn" onClick={() => setShowViewStaffModal(false)}><X size={20} /></button></div>
            <div className="mgs-modal-body-scroll">
              <div className="mgs-staff-profile-header">
                <div className="mgs-staff-profile-avatar-wrapper">
                  <div className="mgs-staff-profile-avatar">
                    {selectedStaff.avatar_url
                      ? <img src={selectedStaff.avatar_url} alt={`Profile picture of ${selectedStaff.name}`} style={{ width: '100%', height: '100%', borderRadius: '50%', objectFit: 'cover' }} />
                      : selectedStaff.name.split(' ').map(n => n[0]).join('')
                    }
                  </div>
                  <span className="mgs-status-dot active"></span>
                </div>
                <div className="mgs-staff-profile-info">
                  <h3>{selectedStaff.name}</h3>
                  <div className="mgs-staff-profile-meta">
                    <span className="mgs-staff-role-badge"><Briefcase size={12} />{selectedStaff.role}</span>
                    <span className="mgs-staff-branch-badge"><MapPin size={12} />{selectedStaff.branch || 'N/A'} Branch</span>
                  </div>
                </div>
                <div className="mgs-staff-profile-actions">
                  <button className="mgs-edit-profile-btn" onClick={() => { setShowViewStaffModal(false); handleEditStaff(selectedStaff) }}><Pencil size={14} /><span>Edit Profile</span></button>
                  <button className="mgs-deactivate-btn" onClick={() => { setShowViewStaffModal(false); handleDeleteStaff(selectedStaff) }}><X size={14} /><span>Deactivate</span></button>
                </div>
              </div>
              <div className="mgs-view-staff-two-col">
                <div className="mgs-view-staff-left">
                  <div className="mgs-staff-details-section">
                    <div className="mgs-section-header-view"><div className="mgs-section-icon-circle-blue"><User size={16} /></div><div><h4>Personal Information</h4><p className="mgs-section-subtitle">Basic info for identification and communication.</p></div></div>
                    <div className="mgs-details-grid">
                      <div className="mgs-detail-item"><span className="mgs-detail-label">Full Name</span><span className="mgs-detail-value">{selectedStaff.name}</span></div>
                      <div className="mgs-detail-item"><span className="mgs-detail-label">Email Address</span><span className="mgs-detail-value">{selectedStaff.email}</span></div>
                      <div className="mgs-detail-item"><span className="mgs-detail-label">Phone Number</span><span className="mgs-detail-value">{selectedStaff.phone}</span></div>
                      <div className="mgs-detail-item"><span className="mgs-detail-label">Hire Date</span><span className="mgs-detail-value">N/A</span></div>
                    </div>
                  </div>
                  <div className="mgs-staff-details-section">
                    <div className="mgs-section-header-view"><div className="mgs-section-icon-circle-blue"><Briefcase size={16} /></div><div><h4>Employment Status</h4><p className="mgs-section-subtitle">Shows current employment status.</p></div></div>
                    <div className="mgs-employment-card">
                      <div className="mgs-employment-item"><span className="mgs-employment-label">ROLE</span><span className="mgs-employment-value">{selectedStaff.role}</span></div>
                      <div className="mgs-employment-item"><span className="mgs-employment-label">EMPLOYEE ID</span><span className="mgs-employment-value mgs-employee-id">#{`GF-${String(selectedStaff.id).padStart(4, '0')}`}</span></div>
                    </div>
                  </div>
                </div>
                <div className="mgs-view-staff-right">
                  <div className="mgs-access-permissions-view">
                    <div className="mgs-access-header"><span className="mgs-access-title">ACCESS & PERMISSIONS</span><button className="mgs-access-edit-btn" onClick={() => { setShowViewStaffModal(false); handleEditStaff(selectedStaff) }}>EDIT</button></div>
                    <div className="mgs-access-tags">
                      <span className="mgs-access-tag"><Users size={14} /> Manage members</span>
                      <span className="mgs-access-tag"><FileText size={14} /> Edit Plans</span>
                      <span className="mgs-access-tag"><BarChart3 size={14} /> View Reports</span>
                      <span className="mgs-access-tag"><Clock size={14} /> Attendance</span>
                    </div>
                  </div>
                  <div className="mgs-recent-activity-view">
                    <span className="mgs-recent-activity-title">RECENT ACTIVITY</span>
                    <div className="mgs-activity-list">
                      <div className="mgs-activity-item"><div className="mgs-activity-icon blue"><Activity size={14} /></div><div className="mgs-activity-content"><span className="mgs-activity-text">Added new member</span><span className="mgs-activity-meta">John Doe • 2 hours ago</span></div></div>
                      <div className="mgs-activity-item"><div className="mgs-activity-icon green"><CheckCircle size={14} /></div><div className="mgs-activity-content"><span className="mgs-activity-text">Processed payment</span><span className="mgs-activity-meta">Subscription Renewal • 5 hours ago</span></div></div>
                      <div className="mgs-activity-item"><div className="mgs-activity-icon gray"><Clock size={14} /></div><div className="mgs-activity-content"><span className="mgs-activity-text">Updated schedule</span><span className="mgs-activity-meta">Downtown Branch • Yesterday</span></div></div>
                    </div>
                  </div>
                </div>
              </div>
              <div className="mgs-staff-details-section">
                <div className="mgs-section-header-view"><div className="mgs-section-icon-circle-blue"><Calendar size={16} /></div><div><h4>Attendance History</h4><p className="mgs-section-subtitle">Record of staff check-ins, check-outs, and work activity.</p></div></div>
                <div className="mgs-attendance-history-table">
                  <table>
                    <thead><tr><th>Date of Check-ins</th><th>Time In</th><th>Time Out</th><th>Duration</th></tr></thead>
                    <tbody>
                      <tr><td>Feb 13, 2026</td><td><span className="mgs-time-in">6:30 AM</span></td><td><span className="mgs-time-out">8:15 AM</span></td><td>1 hr 45 mins</td></tr>
                      <tr><td>Feb 12, 2026</td><td><span className="mgs-time-in">9:10 AM</span></td><td><span className="mgs-time-out">9:10 AM</span></td><td>3 hrs 30 mins</td></tr>
                      <tr><td>Feb 11, 2026</td><td><span className="mgs-time-in">1:25 PM</span></td><td><span className="mgs-time-out">1:25 PM</span></td><td>2 hrs 40 mins</td></tr>
                    </tbody>
                  </table>
                </div>
              </div>
            </div>
            <div className="mgs-modal-footer-center"><button className="mgs-close-btn-outline" onClick={() => setShowViewStaffModal(false)}>Close</button></div>
          </div>
        </div>
      )}

      {showEditStaffModal && selectedStaff && (
        <div className="mgs-modal-overlay" onClick={() => setShowEditStaffModal(false)}>
          <div className="mgs-modal-container mgs-edit-staff-modal" onClick={(e) => e.stopPropagation()}>
            <div className="mgs-modal-header-simple"><h2>Edit Staff Details</h2><button className="mgs-close-modal-btn" onClick={() => setShowEditStaffModal(false)}><X size={20} /></button></div>
            <div className="mgs-modal-body-scroll">
              <div className="mgs-photo-upload-section">
                <span className="mgs-photo-label">Staff Photo</span>
                <div className="mgs-photo-upload-row">
                  <div className="mgs-photo-placeholder-circle has-image" style={editStaffPhoto ? { overflow: 'hidden' } : {}}>
                    {editStaffPhoto ? <img src={editStaffPhoto} alt="Preview" style={{ width: '100%', height: '100%', objectFit: 'cover', borderRadius: '50%' }} /> : selectedStaff.avatar_url ? <img src={selectedStaff.avatar_url} alt={`Profile picture of ${selectedStaff.name}`} style={{ width: '100%', height: '100%', objectFit: 'cover', borderRadius: '50%' }} /> : selectedStaff.name.charAt(0)}
                  </div>
                  <div className="mgs-photo-upload-content">
                    <input type="file" ref={editStaffFileRef} accept="image/png,image/jpeg,image/gif" style={{ display: 'none' }} onChange={(e) => { if (e.target.files[0]) { setEditStaffPhoto(URL.createObjectURL(e.target.files[0])); setEditStaffFile(e.target.files[0]) } }} />
                    <div className="mgs-photo-actions"><button className="mgs-upload-btn" onClick={() => editStaffFileRef.current?.click()}><Upload size={16} /><span>Upload</span></button><button className="mgs-camera-btn" onClick={() => setShowWebcam('edit')}><Camera size={16} /><span>Open Camera</span></button></div>
                    <span className="mgs-photo-hint">Min 400×400px, JPG or PNG format.</span>
                  </div>
                </div>
              </div>
              <div className="mgs-staff-form-fields">
                <div className="mgs-form-row">
                  <div className="mgs-form-group"><label>Full Name</label><input type="text" value={editStaff.fullName} onChange={(e) => setEditStaff({...editStaff, fullName: e.target.value})} /></div>
                  <div className="mgs-form-group"><label>Email Address</label><input type="email" value={editStaff.email} onChange={(e) => setEditStaff({...editStaff, email: e.target.value})} /></div>
                </div>
                <div className="mgs-form-row">
                  <div className="mgs-form-group"><label>Phone Number</label><input type="tel" value={editStaff.phone} onChange={(e) => setEditStaff({...editStaff, phone: e.target.value})} /></div>
                  <div className="mgs-form-group"><label>Date Of Birth</label><input type="date" value={editStaff.dateOfBirth} onChange={(e) => setEditStaff({...editStaff, dateOfBirth: e.target.value})} /></div>
                </div>
                <div className="mgs-form-row">
                  <div className="mgs-form-group">
                    <label>Role</label>
                    <select value={editStaff.role} onChange={(e) => setEditStaff({...editStaff, role: e.target.value})}>
                      <option value="staff">Staff</option>
                      <option value="trainer">Trainer</option>
                    </select>
                  </div>
                </div>
                <div className="mgs-form-group mgs-form-group-full"><label>Address</label><input type="text" placeholder="Street Address, City, State, ZIP" value={editStaff.address} onChange={(e) => setEditStaff({...editStaff, address: e.target.value})} /></div>
              </div>
            </div>
            <div className="mgs-modal-footer"><button className="mgs-cancel-btn" onClick={() => setShowEditStaffModal(false)}>Cancel</button><button className="mgs-submit-btn" onClick={handleSaveEditStaff} disabled={saving}>{saving ? 'Saving...' : 'Update Details'}</button></div>
          </div>
        </div>
      )}

      {showDeleteModal && selectedStaff && (
        <div className="mgs-modal-overlay" onClick={() => setShowDeleteModal(false)}>
          <div className="mgs-modal-container mgs-delete-modal" onClick={(e) => e.stopPropagation()}>
            <div className="mgs-delete-modal-content">
              <div className="mgs-delete-icon"><Trash2 size={24} /></div>
              <h3>Delete Staff Member</h3>
              <p>Are you sure you want to delete <strong>{selectedStaff.name}</strong>? This action cannot be undone.</p>
              <div className="mgs-delete-modal-actions">
                <button className="mgs-cancel-btn" onClick={() => setShowDeleteModal(false)}>Cancel</button>
                <button className="mgs-delete-confirm-btn" onClick={confirmDelete}>Delete</button>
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

export default ManagerStaff
