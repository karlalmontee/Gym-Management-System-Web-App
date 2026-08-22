import { useState, useEffect, Fragment } from 'react'
import { createPortal } from 'react-dom'
import { motion, AnimatePresence } from 'framer-motion'
import { Search, Plus, Grid3X3, List, Eye, Pencil, Trash2, X, Building2, CheckCircle, AlertTriangle, Mail, Phone, MapPin, Globe, DollarSign, Calendar, Shield, Users, ChevronDown } from 'lucide-react'
import superadminApi from '../../api/superadminApi'
import './SuperAdminCompanies.css'

const formatRevenue = (value) => {
  if (value == null || value === '') return null
  const num = Number(value)
  if (isNaN(num)) return value // fallback to raw string if not a number
  return `₱${num.toLocaleString('en-PH', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`
}

function SuperAdminCompanies() {
  const [searchTerm, setSearchTerm] = useState('')
  const [viewMode, setViewMode] = useState('list')
  const [showAddModal, setShowAddModal] = useState(false)
  const [saving, setSaving] = useState(false)
  const [newCompany, setNewCompany] = useState({
    name: '', email: '', address: '', phone: '', revenue: '', total_members: '', website: ''
  })
  const [formErrors, setFormErrors] = useState({})
  const [companies, setCompanies] = useState([])
  const [toast, setToast] = useState({ show: false, message: '' })
  const [deleteConfirm, setDeleteConfirm] = useState({ show: false, company: null })
  const [deleting, setDeleting] = useState(false)

  // View & Edit modal state
  const [showViewModal, setShowViewModal] = useState(false)
  const [showEditModal, setShowEditModal] = useState(false)
  const [selectedCompany, setSelectedCompany] = useState(null)
  const [editCompany, setEditCompany] = useState({ name: '', email: '', address: '', phone: '', revenue: '', total_members: '', website: '' })
  const [editFormErrors, setEditFormErrors] = useState({})
  const [editSaving, setEditSaving] = useState(false)

  // Fetch companies on load
  useEffect(() => {
    fetchCompanies()
  }, [])

  const fetchCompanies = async () => {
    try {
      const res = await superadminApi.getCompanies()
      if (res.success) setCompanies(res.data)
    } catch (err) {
      console.error('Failed to fetch companies:', err)
    }
  }

  const filteredCompanies = companies.filter(company =>
    (company.name || '').toLowerCase().includes(searchTerm.toLowerCase()) ||
    (company.location || '').toLowerCase().includes(searchTerm.toLowerCase()) ||
    (company.email || '').toLowerCase().includes(searchTerm.toLowerCase())
  )

  const [expandedGroups, setExpandedGroups] = useState({})

  const toggleExpand = (groupId) => {
    setExpandedGroups(prev => ({ ...prev, [groupId]: !prev[groupId] }))
  }

  const groupedCompaniesMap = filteredCompanies.reduce((acc, curr) => {
    const name = curr.name || 'Unknown'
    if (!acc[name]) {
      acc[name] = { 
        isGroup: true,
        name: name,
        id: 'group-' + name,
        branches: [],
        revenue: 0,
        total_members: 0,
        email: curr.email,
        phone: curr.phone,
        status: curr.status,
        created_by: curr.created_by
      }
    }
    const parseNumber = (val) => {
      if (!val) return 0;
      const cleaned = String(val).replace(/[^0-9.-]+/g, '');
      const num = Number(cleaned);
      return isNaN(num) ? 0 : num;
    };
    acc[name].branches.push(curr)
    acc[name].revenue += parseNumber(curr.revenue)
    acc[name].total_members += parseNumber(curr.total_members)
    return acc
  }, {})

  const groupedCompanies = Object.values(groupedCompaniesMap)

  const showToast = (message) => {
    setToast({ show: true, message })
    setTimeout(() => setToast({ show: false, message: '' }), 3500)
  }

  const handleSaveCompany = async () => {
    const errors = {}
    if (!newCompany.name.trim()) errors.name = 'Company name is required'
    if (!newCompany.email.trim()) errors.email = 'Email is required'
    if (Object.keys(errors).length > 0) { setFormErrors(errors); return }
    setFormErrors({})
    setSaving(true)
    try {
      const payload = {
        name: newCompany.name,
        location: newCompany.address,
        phone: newCompany.phone,
        email: newCompany.email,
        revenue: newCompany.revenue,
        total_members: newCompany.total_members ? parseInt(newCompany.total_members, 10) : null,
        website: newCompany.website,
        status: 'active',
      }
      const res = await superadminApi.createCompany(payload)
      if (res.success) {
        setShowAddModal(false)
        setNewCompany({ name: '', email: '', address: '', phone: '', revenue: '', total_members: '', website: '' })
        showToast('Company added successfully! Other super admins have been notified.')
        fetchCompanies()
      }
    } catch (err) {
      console.error('Failed to create company:', err)
      const apiErrors = err?.response?.data?.errors
      if (apiErrors) {
        const mapped = {}
        Object.keys(apiErrors).forEach(k => { mapped[k] = apiErrors[k][0] })
        setFormErrors(mapped)
      }
    } finally {
      setSaving(false)
    }
  }

  const handleDeleteCompany = async () => {
    if (!deleteConfirm.company) return
    setDeleting(true)
    try {
      const res = await superadminApi.deleteCompany(deleteConfirm.company.id)
      if (res.success) {
        setDeleteConfirm({ show: false, company: null })
        showToast('Company deleted successfully.')
        fetchCompanies()
      }
    } catch (err) {
      console.error('Failed to delete company:', err)
    } finally {
      setDeleting(false)
    }
  }

  // View company
  const handleViewCompany = (company) => {
    setSelectedCompany(company)
    setShowViewModal(true)
  }

  // Edit company
  const handleEditCompany = (company) => {
    setSelectedCompany(company)
    setEditCompany({
      name: company.name || '',
      email: company.email || '',
      address: company.location || '',
      phone: company.phone || '',
      revenue: company.revenue || '',
      total_members: company.total_members != null ? String(company.total_members) : '',
      website: company.website || '',
    })
    setEditFormErrors({})
    setShowEditModal(true)
  }

  const handleSaveEditCompany = async () => {
    if (!selectedCompany) return
    const errors = {}
    if (!editCompany.name.trim()) errors.name = 'Company name is required'
    if (!editCompany.email.trim()) errors.email = 'Email is required'
    if (Object.keys(errors).length > 0) { setEditFormErrors(errors); return }
    setEditFormErrors({})
    setEditSaving(true)
    try {
      const payload = {
        name: editCompany.name,
        location: editCompany.address,
        phone: editCompany.phone,
        email: editCompany.email,
        revenue: editCompany.revenue,
        total_members: editCompany.total_members ? parseInt(editCompany.total_members, 10) : null,
        website: editCompany.website,
      }
      const res = await superadminApi.updateCompany(selectedCompany.id, payload)
      if (res.success) {
        setShowEditModal(false)
        setSelectedCompany(null)
        showToast('Company updated successfully.')
        fetchCompanies()
      }
    } catch (err) {
      console.error('Failed to update company:', err)
      const apiErrors = err?.response?.data?.errors
      if (apiErrors) {
        const mapped = {}
        Object.keys(apiErrors).forEach(k => { mapped[k] = apiErrors[k][0] })
        setEditFormErrors(mapped)
      }
    } finally {
      setEditSaving(false)
    }
  }

  return (
    <motion.div 
      initial={{ opacity: 0, y: 20 }} 
      animate={{ opacity: 1, y: 0 }} 
      transition={{ duration: 0.4 }} 
      className="sa-companies-page"
    >
      {/* Controls Section */}
      <div className="sa-companies-toolbar">
        <div className="sa-toolbar-left">
          <div className="sa-search-container">
            <Search className="sa-search-icon" size={20} />
            <input
              type="text"
              placeholder="Search companies..."
              className="sa-search-input"
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
            />
          </div>
        </div>
        <div className="sa-toolbar-right">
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
          <button className="sa-add-company-btn" onClick={() => setShowAddModal(true)}>
            <Plus size={20} />
            Add Company
          </button>
        </div>
      </div>

      {/* Companies List View */}
      {viewMode === 'list' ? (
        <div className="sa-companies-table-container">
          <table className="sa-companies-table">
            <thead>
              <tr>
                <th>COMPANY</th>
                <th>LOCATION</th>
                <th>EMAIL</th>
                <th>PHONE</th>
                <th>REVENUE</th>
                <th>MEMBERS</th>
                <th>STATUS</th>
                <th>CREATED BY</th>
                <th>ACTIONS</th>
              </tr>
            </thead>
            <tbody>
              {groupedCompanies.length === 0 ? (
                <tr>
                  <td colSpan="9" style={{ textAlign: 'center', padding: '40px 20px', color: '#9ca3af' }}>
                    No companies found. Click "Add Company" to create one.
                  </td>
                </tr>
              ) : (
                groupedCompanies.map((group) => (
                  <Fragment key={group.id}>
                    <tr style={{ background: 'var(--sa-bg-hover, #f8fafc)', fontWeight: '500' }}>
                      <td className="sa-company-name">
                        <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                          <button 
                            onClick={() => toggleExpand(group.id)} 
                            style={{ background: 'none', border: 'none', cursor: 'pointer', padding: 0, color: 'inherit', display: 'flex', alignItems: 'center' }}
                          >
                            <ChevronDown size={16} style={{ transform: expandedGroups[group.id] ? 'rotate(180deg)' : 'none', transition: 'transform 0.2s' }} />
                          </button>
                          {group.name}
                        </div>
                      </td>
                      <td className="sa-company-location">{group.branches.length} {group.branches.length === 1 ? 'Location' : 'Locations'}</td>
                      <td className="sa-company-email" title={group.email || ''}>{group.email || '-'}</td>
                      <td className="sa-company-phone">{group.phone || '-'}</td>
                      <td className="sa-company-revenue">{formatRevenue(group.revenue) || '-'}</td>
                      <td className="sa-company-members">{group.total_members != null ? group.total_members.toLocaleString() : '-'}</td>
                      <td>
                        <span className={`sa-status-badge ${(group.status || 'active').toLowerCase()}`}>
                          {group.status || 'Active'}
                        </span>
                      </td>
                      <td className="sa-company-created-by">{group.created_by || '-'}</td>
                      <td>
                        <div className="action-buttons">
                          <button className="action-icon-btn" title="View" onClick={() => handleViewCompany(group.branches[0])}>
                            <Eye size={16} />
                          </button>
                          <button className="action-icon-btn" title="Edit" onClick={() => handleEditCompany(group.branches[0])}>
                            <Pencil size={16} />
                          </button>
                          <button className="action-icon-btn delete" title="Delete" onClick={() => setDeleteConfirm({ show: true, company: group.branches[0] })}>
                            <Trash2 size={16} />
                          </button>
                        </div>
                      </td>
                    </tr>
                    {expandedGroups[group.id] && group.branches.map((company) => (
                      <tr key={company.id}>
                        <td className="sa-company-name" style={{ paddingLeft: '32px', fontSize: '0.9em', color: '#6b7280' }}>Branch</td>
                        <td className="sa-company-location" title={company.location || ''}>{company.location || '-'}</td>
                        <td className="sa-company-email" title={company.email || ''}>{company.email || '-'}</td>
                        <td className="sa-company-phone">{company.phone || '-'}</td>
                        <td className="sa-company-revenue">{formatRevenue(company.revenue) || '-'}</td>
                        <td className="sa-company-members">{company.total_members != null ? company.total_members.toLocaleString() : '-'}</td>
                        <td>
                          <span className={`sa-status-badge ${(company.status || 'active').toLowerCase()}`}>
                            {company.status || 'Active'}
                          </span>
                        </td>
                        <td className="sa-company-created-by">{company.created_by || '-'}</td>
                        <td>
                          <div className="action-buttons">
                            <button className="action-icon-btn" title="View" onClick={() => handleViewCompany(company)}>
                              <Eye size={16} />
                            </button>
                            <button className="action-icon-btn" title="Edit" onClick={() => handleEditCompany(company)}>
                              <Pencil size={16} />
                            </button>
                            <button className="action-icon-btn delete" title="Delete" onClick={() => setDeleteConfirm({ show: true, company })}>
                              <Trash2 size={16} />
                            </button>
                          </div>
                        </td>
                      </tr>
                    ))}
                  </Fragment>
                ))
              )}
            </tbody>
          </table>
        </div>
      ) : (
        /* Grid View */
        <div className="sa-companies-grid">
          {groupedCompanies.length === 0 ? (
            <div className="sa-grid-empty">
              <p>No companies found. Click "Add Company" to create one.</p>
            </div>
          ) : (
            groupedCompanies.map((group) => (
              <div key={group.id} className="sa-company-card">
                <div className="sa-card-header">
                  <div className="sa-card-icon">
                    <Building2 size={20} />
                  </div>
                  <div className="sa-card-info">
                    <span className="sa-card-name">{group.name}</span>
                    <span className={`sa-status-badge ${(group.status || 'active').toLowerCase()}`}>
                      {group.branches.length} {group.branches.length === 1 ? 'Location' : 'Locations'}
                    </span>
                  </div>
                  <div className="action-buttons">
                    <button className="action-icon-btn" title="View" onClick={() => handleViewCompany(group.branches[0])}>
                      <Eye size={16} />
                    </button>
                    <button className="action-icon-btn" title="Edit" onClick={() => handleEditCompany(group.branches[0])}>
                      <Pencil size={16} />
                    </button>
                    <button className="action-icon-btn delete" title="Delete" onClick={() => setDeleteConfirm({ show: true, company: group.branches[0] })}>
                      <Trash2 size={16} />
                    </button>
                    <button className="action-icon-btn" title="Expand Branches" onClick={() => toggleExpand(group.id)}>
                      <ChevronDown size={16} style={{ transform: expandedGroups[group.id] ? 'rotate(180deg)' : 'none', transition: 'transform 0.2s' }} />
                    </button>
                  </div>
                </div>
                <div className="sa-card-body">
                  <div className="sa-card-row">
                    <MapPin size={14} />
                    <span>{group.branches.length} Locations</span>
                  </div>
                  <div className="sa-card-row">
                    <Mail size={14} />
                    <span>{group.email || 'No email'}</span>
                  </div>
                  <div className="sa-card-row">
                    <Phone size={14} />
                    <span>{group.phone || 'No phone'}</span>
                  </div>
                  <div className="sa-card-row">
                    <DollarSign size={14} />
                    <span>{formatRevenue(group.revenue) || 'No revenue'}</span>
                  </div>
                  <div className="sa-card-row">
                    <Users size={14} />
                    <span>{group.total_members != null ? `${group.total_members.toLocaleString()} members` : 'No members'}</span>
                  </div>
                </div>
                <div className="sa-card-footer">
                  <span className="sa-card-created-by">Created by: {group.created_by || '-'}</span>
                </div>
                
                {/* Render branches inside the card if expanded */}
                {expandedGroups[group.id] && (
                  <div style={{ padding: '0 15px 15px', borderTop: '1px solid var(--sa-border-color, #e5e7eb)', background: 'var(--sa-bg-secondary, #f9fafb)', borderBottomLeftRadius: '12px', borderBottomRightRadius: '12px' }}>
                    <h5 style={{ margin: '10px 0', fontSize: '0.85rem', color: 'var(--sa-text-muted, #6b7280)' }}>Branches</h5>
                    <div style={{ display: 'flex', flexDirection: 'column', gap: '8px' }}>
                      {group.branches.map((company) => (
                        <div key={company.id} style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', background: 'var(--sa-bg-primary, #fff)', padding: '8px', borderRadius: '6px', border: '1px solid var(--sa-border-color, #e5e7eb)' }}>
                          <div style={{ fontSize: '0.85rem' }}>
                            <div style={{ fontWeight: 500, color: 'var(--sa-text-primary, #374151)' }}>{company.location || 'Main'}</div>
                            <div style={{ color: 'var(--sa-text-muted, #6b7280)', fontSize: '0.75rem' }}>{formatRevenue(company.revenue)} | {company.total_members || 0} members</div>
                          </div>
                          <div className="action-buttons">
                            <button className="action-icon-btn" title="View" onClick={() => handleViewCompany(company)}>
                              <Eye size={14} />
                            </button>
                            <button className="action-icon-btn" title="Edit" onClick={() => handleEditCompany(company)}>
                              <Pencil size={14} />
                            </button>
                            <button className="action-icon-btn delete" title="Delete" onClick={() => setDeleteConfirm({ show: true, company })}>
                              <Trash2 size={14} />
                            </button>
                          </div>
                        </div>
                      ))}
                    </div>
                  </div>
                )}
              </div>
            ))
          )}
        </div>
      )}

      {/* Add Company Modal */}
      {showAddModal && createPortal(
        <div className="modal-overlay" onClick={() => setShowAddModal(false)}>
          <div className="modal-container add-modal" onClick={(e) => e.stopPropagation()}>
            <div className="modal-header-simple">
              <h2>Add Company</h2>
              <button className="close-modal-btn" onClick={() => setShowAddModal(false)}>
                <X size={20} />
              </button>
            </div>

            <div className="modal-body-scroll">
              <datalist id="existing-companies">
                {groupedCompanies.map(c => <option key={c.name} value={c.name} />)}
              </datalist>

              <div className="form-section-member">
                <div className="section-header-member">
                  <div className="section-icon-circle">
                    <Building2 size={18} />
                  </div>
                  <div>
                    <h3>Company Details</h3>
                    <p>Enter the company name and location to register a new company</p>
                  </div>
                </div>

                <div className="form-row-custom">
                  <div className="form-column">
                    <div className="form-group">
                      <label>Company Name</label>
                      <input 
                        type="text" 
                        list="existing-companies"
                        placeholder="Enter company name"
                        value={newCompany.name}
                        onChange={(e) => { const val = e.target.value; setNewCompany(prev => ({...prev, name: val})); setFormErrors(prev => ({...prev, name: ''})) }}
                        style={formErrors.name ? { borderColor: '#dc2626' } : {}}
                        autoComplete="off"
                      />
                      {formErrors.name && <span style={{ fontSize: 12, color: '#dc2626', marginTop: 4, display: 'block' }}>{formErrors.name}</span>}
                    </div>

                    <div className="form-group">
                      <label>Contact Number</label>
                      <input 
                        type="tel" 
                        placeholder="Enter contact number"
                        value={newCompany.phone}
                        onChange={(e) => { const val = e.target.value; setNewCompany(prev => ({...prev, phone: val})) }}
                        autoComplete="off"
                      />
                    </div>

                    <div className="form-group">
                      <label>Revenue</label>
                      <input 
                        type="text" 
                        placeholder="Enter revenue"
                        value={newCompany.revenue}
                        onChange={(e) => { const val = e.target.value; setNewCompany(prev => ({...prev, revenue: val})) }}
                        autoComplete="off"
                      />
                    </div>
                  </div>

                  <div className="form-column">
                    <div className="form-group">
                      <label>Email Address</label>
                      <input 
                        type="email" 
                        placeholder="Enter email address"
                        value={newCompany.email}
                        onChange={(e) => { const val = e.target.value; setNewCompany(prev => ({...prev, email: val})); setFormErrors(prev => ({...prev, email: ''})) }}
                        style={formErrors.email ? { borderColor: '#dc2626' } : {}}
                        autoComplete="off"
                      />
                      {formErrors.email && <span style={{ fontSize: 12, color: '#dc2626', marginTop: 4, display: 'block' }}>{formErrors.email}</span>}
                    </div>

                    <div className="form-group">
                      <label>Branch Name (Location)</label>
                      <input 
                        type="text" 
                        placeholder="Enter branch name or location"
                        value={newCompany.address}
                        onChange={(e) => { const val = e.target.value; setNewCompany(prev => ({...prev, address: val})) }}
                        autoComplete="off"
                      />
                    </div>

                    <div className="form-group">
                      <label>Total Members</label>
                      <input 
                        type="number" 
                        placeholder="Enter total members"
                        value={newCompany.total_members}
                        onChange={(e) => { const val = e.target.value; setNewCompany(prev => ({...prev, total_members: val})) }}
                        autoComplete="off"
                        min="0"
                      />
                    </div>
                  </div>
                </div>

                <div className="form-row-full">
                  <div className="form-group">
                    <label>Website URL</label>
                    <input 
                      type="url" 
                      placeholder="Enter website URL"
                      value={newCompany.website}
                      onChange={(e) => { const val = e.target.value; setNewCompany(prev => ({...prev, website: val})) }}
                      autoComplete="off"
                    />
                  </div>
                </div>
              </div>
            </div>

            <div className="modal-footer">
              <button className="cancel-btn" onClick={() => setShowAddModal(false)}>Close</button>
              <button className="submit-btn" onClick={handleSaveCompany} disabled={saving}>{saving ? 'Saving...' : 'Save Details'}</button>
            </div>
          </div>
        </div>
      , document.body)}

      {/* View Company Modal */}
      {showViewModal && selectedCompany && createPortal(
        <div className="modal-overlay" onClick={() => setShowViewModal(false)}>
          <div className="modal-container view-staff-modal" onClick={(e) => e.stopPropagation()}>
            <div className="modal-header-simple">
              <h2>Company Details</h2>
              <button className="close-modal-btn" onClick={() => setShowViewModal(false)}>
                <X size={20} />
              </button>
            </div>

            <div className="modal-body-scroll">
              <div className="staff-profile-header">
                <div className="staff-profile-avatar-wrapper">
                  <div className="sa-view-company-icon">
                    <Building2 size={28} />
                  </div>
                </div>
                <div className="staff-profile-info">
                  <h3>{selectedCompany.name}</h3>
                  <div className="staff-profile-meta">
                    <span className={`sa-status-badge ${(selectedCompany.status || 'active').toLowerCase()}`}>
                      {selectedCompany.status || 'Active'}
                    </span>
                  </div>
                </div>
                <div className="staff-profile-actions">
                  <button className="edit-profile-btn" onClick={() => { setShowViewModal(false); handleEditCompany(selectedCompany); }}>
                    <Pencil size={14} />
                    <span>Edit Company</span>
                  </button>
                  <button className="deactivate-btn" onClick={() => { setShowViewModal(false); setDeleteConfirm({ show: true, company: selectedCompany }); }}>
                    <Trash2 size={14} />
                    <span>Delete</span>
                  </button>
                </div>
              </div>

              <div className="view-staff-two-col">
                <div className="view-staff-left">
                  <div className="staff-details-section">
                    <div className="section-header-view">
                      <div className="section-icon-circle-blue">
                        <Building2 size={16} />
                      </div>
                      <div>
                        <h4>Company Information</h4>
                        <p className="section-subtitle">Core details about this company.</p>
                      </div>
                    </div>
                    <div className="details-grid">
                      <div className="detail-item">
                        <span className="detail-label">Company Name</span>
                        <span className="detail-value">{selectedCompany.name}</span>
                      </div>
                      <div className="detail-item">
                        <span className="detail-label">Email Address</span>
                        <span className="detail-value">{selectedCompany.email || 'Not provided'}</span>
                      </div>
                      <div className="detail-item">
                        <span className="detail-label">Phone Number</span>
                        <span className="detail-value">{selectedCompany.phone || 'Not provided'}</span>
                      </div>
                      <div className="detail-item">
                        <span className="detail-label">Location</span>
                        <span className="detail-value">{selectedCompany.location || 'Not provided'}</span>
                      </div>
                      <div className="detail-item">
                        <span className="detail-label">Revenue</span>
                        <span className="detail-value">{formatRevenue(selectedCompany.revenue) || 'Not provided'}</span>
                      </div>
                      <div className="detail-item">
                        <span className="detail-label">Total Members</span>
                        <span className="detail-value">{selectedCompany.total_members != null ? selectedCompany.total_members.toLocaleString() : 'Not provided'}</span>
                      </div>
                      <div className="detail-item">
                        <span className="detail-label">Website</span>
                        <span className="detail-value">{selectedCompany.website || 'Not provided'}</span>
                      </div>
                    </div>
                  </div>

                  <div className="staff-details-section">
                    <div className="section-header-view">
                      <div className="section-icon-circle-blue">
                        <Shield size={16} />
                      </div>
                      <div>
                        <h4>Administration</h4>
                        <p className="section-subtitle">Administrative and status details.</p>
                      </div>
                    </div>
                    <div className="employment-card">
                      <div className="employment-item">
                        <span className="employment-label">STATUS</span>
                        <span className="employment-value">{selectedCompany.status || 'Active'}</span>
                      </div>
                      <div className="employment-item">
                        <span className="employment-label">CREATED BY</span>
                        <span className="employment-value">{selectedCompany.created_by || 'N/A'}</span>
                      </div>
                      <div className="employment-item">
                        <span className="employment-label">COMPANY ID</span>
                        <span className="employment-value employee-id">#{selectedCompany.id ? `CO-${String(selectedCompany.id).padStart(4, '0')}` : 'N/A'}</span>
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

      {/* Edit Company Modal */}
      {showEditModal && selectedCompany && createPortal(
        <div className="modal-overlay" onClick={() => setShowEditModal(false)}>
          <div className="modal-container edit-modal" onClick={(e) => e.stopPropagation()}>
            <div className="modal-header-simple">
              <h2>Edit Company</h2>
              <button className="close-modal-btn" onClick={() => setShowEditModal(false)}>
                <X size={20} />
              </button>
            </div>

            <div className="modal-body-scroll">
              <datalist id="existing-companies">
                {groupedCompanies.map(c => <option key={c.name} value={c.name} />)}
              </datalist>
              <div className="form-section-member">
                <div className="section-header-member">
                  <div className="section-icon-circle">
                    <Building2 size={18} />
                  </div>
                  <div>
                    <h3>Company Details</h3>
                    <p>Update the information for this company</p>
                  </div>
                </div>

                <div className="form-row-custom">
                  <div className="form-column">
                    <div className="form-group">
                      <label>Company Name</label>
                      <input 
                        type="text" 
                        list="existing-companies"
                        placeholder="Enter company name"
                        value={editCompany.name}
                        onChange={(e) => { const val = e.target.value; setEditCompany(prev => ({...prev, name: val})); setEditFormErrors(prev => ({...prev, name: ''})) }}
                        style={editFormErrors.name ? { borderColor: '#dc2626' } : {}}
                        autoComplete="off"
                      />
                      {editFormErrors.name && <span style={{ fontSize: 12, color: '#dc2626', marginTop: 4, display: 'block' }}>{editFormErrors.name}</span>}
                    </div>

                    <div className="form-group">
                      <label>Contact Number</label>
                      <input 
                        type="tel" 
                        placeholder="Enter contact number"
                        value={editCompany.phone}
                        onChange={(e) => { const val = e.target.value; setEditCompany(prev => ({...prev, phone: val})) }}
                      />
                    </div>

                    <div className="form-group">
                      <label>Revenue</label>
                      <input 
                        type="text" 
                        placeholder="Enter revenue"
                        value={editCompany.revenue}
                        onChange={(e) => { const val = e.target.value; setEditCompany(prev => ({...prev, revenue: val})) }}
                      />
                    </div>
                  </div>

                  <div className="form-column">
                    <div className="form-group">
                      <label>Email Address</label>
                      <input 
                        type="email" 
                        placeholder="Enter email address"
                        value={editCompany.email}
                        onChange={(e) => { const val = e.target.value; setEditCompany(prev => ({...prev, email: val})); setEditFormErrors(prev => ({...prev, email: ''})) }}
                        style={editFormErrors.email ? { borderColor: '#dc2626' } : {}}
                      />
                      {editFormErrors.email && <span style={{ fontSize: 12, color: '#dc2626', marginTop: 4, display: 'block' }}>{editFormErrors.email}</span>}
                    </div>

                    <div className="form-group">
                      <label>Branch Name (Location)</label>
                      <input 
                        type="text" 
                        placeholder="Enter branch name or location"
                        value={editCompany.address}
                        onChange={(e) => { const val = e.target.value; setEditCompany(prev => ({...prev, address: val})) }}
                      />
                    </div>

                    <div className="form-group">
                      <label>Total Members</label>
                      <input 
                        type="number" 
                        placeholder="Enter total members"
                        value={editCompany.total_members}
                        onChange={(e) => { const val = e.target.value; setEditCompany(prev => ({...prev, total_members: val})) }}
                        min="0"
                      />
                    </div>
                  </div>
                </div>

                <div className="form-row-full">
                  <div className="form-group">
                    <label>Website URL</label>
                    <input 
                      type="url" 
                      placeholder="Enter website URL"
                      value={editCompany.website}
                      onChange={(e) => { const val = e.target.value; setEditCompany(prev => ({...prev, website: val})) }}
                    />
                  </div>
                </div>
              </div>
            </div>

            <div className="modal-footer">
              <button className="cancel-btn" onClick={() => setShowEditModal(false)}>Close</button>
              <button className="submit-btn" onClick={handleSaveEditCompany} disabled={editSaving}>{editSaving ? 'Saving...' : 'Save Changes'}</button>
            </div>
          </div>
        </div>
      , document.body)}

      {/* Delete Confirmation Modal */}
      {deleteConfirm.show && createPortal(
        <div className="modal-overlay" onClick={() => setDeleteConfirm({ show: false, company: null })}>
          <div className="modal-container delete-confirm-modal" onClick={(e) => e.stopPropagation()}>
            <div className="delete-confirm-content">
              <div className="delete-confirm-icon">
                <AlertTriangle size={32} />
              </div>
              <h3>Delete Company</h3>
              <p>Are you sure you want to delete <strong>{deleteConfirm.company?.name}</strong>? This action cannot be undone.</p>
              <div className="delete-confirm-actions">
                <button className="cancel-btn" onClick={() => setDeleteConfirm({ show: false, company: null })}>Cancel</button>
                <button className="delete-btn" onClick={handleDeleteCompany} disabled={deleting}>
                  {deleting ? 'Deleting...' : 'Delete'}
                </button>
              </div>
            </div>
          </div>
        </div>
      , document.body)}

      {/* Success Toast */}
      <AnimatePresence>
        {toast.show && createPortal(
          <motion.div
            className="sa-toast-notification"
            initial={{ opacity: 0, y: 40, x: '-50%' }}
            animate={{ opacity: 1, y: 0, x: '-50%' }}
            exit={{ opacity: 0, y: 40, x: '-50%' }}
            transition={{ duration: 0.35, ease: 'easeOut' }}
          >
            <CheckCircle size={20} className="sa-toast-icon" />
            <span>{toast.message}</span>
          </motion.div>
        , document.body)}
      </AnimatePresence>
    </motion.div>
  )
}

export default SuperAdminCompanies
