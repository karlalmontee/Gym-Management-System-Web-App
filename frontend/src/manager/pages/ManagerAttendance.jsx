import { useState, useEffect, useCallback } from 'react'
import { ArrowUpRight, Users, Calendar, Clock, SlidersHorizontal, Plus, LogOut, Download, X, FileText, FileSpreadsheet } from 'lucide-react'
import { motion } from 'framer-motion'
import AddGuestModal from '../../shared/components/AddGuestModal'
import { useAuth } from '../../context/AuthContext'
import staffApi from '../../api/staffApi'
import './ManagerAttendance.css'

function formatTime(dt) {
  if (!dt) return '-'
  const d = new Date(dt)
  return isNaN(d) ? dt : d.toLocaleTimeString('en-US', { hour: '2-digit', minute: '2-digit', hour12: true })
}

function formatDate(dt) {
  if (!dt) return '-'
  const d = new Date(dt)
  return isNaN(d) ? dt : d.toLocaleDateString('en-US', { month: 'short', day: '2-digit', year: 'numeric' })
}

function normalizeRecord(r) {
  const roleMap = { staff: 'Staff', member: 'Member', manager: 'Manager' }
  return {
    id: r.id,
    name: r.user?.name ?? '-',
    email: r.user?.email ?? '-',
    type: roleMap[r.user?.role] ?? 'Member',
    planExpiration: r.plan_expiration ?? r.user?.plan_expiration ?? '-',
    branch: r.branch?.name ?? '-',
    date: formatDate(r.check_in_time),
    timeIn: formatTime(r.check_in_time),
    timeOut: formatTime(r.check_out_time),
    rawCheckOut: r.check_out_time,
  }
}

function ManagerAttendance() {
  const { token } = useAuth()
  const [records, setRecords] = useState(null)
  const [pageLoading, setPageLoading] = useState(true)
  const [stats, setStats] = useState(null)
  const [activeFilter, setActiveFilter] = useState('All')
  const [showGuestModal, setShowGuestModal] = useState(false)
  const [sortField, setSortField] = useState('date')
  const [sortDir, setSortDir] = useState('desc')
  const [showSortMenu, setShowSortMenu] = useState(false)
  const [filterDate, setFilterDate] = useState('')
  const [showExportModal, setShowExportModal] = useState(false)

  const filters = ['All', 'Members', 'Staffs']

  const fetchAttendance = useCallback(async () => {
    if (!token) { setRecords([]); setStats({ totalCheckins: 0, activeMembers: 0 }); setPageLoading(false); return }
    try {
      const res = await staffApi.getAttendance({ per_page: 50 })
      if (res.success) {
        const d = res.data
        if (d.stats) setStats({ totalCheckins: d.stats.total_checkins ?? 0, activeMembers: d.stats.active_now ?? 0 })
        const raw = d.records?.data ?? d.data ?? d
        setRecords((Array.isArray(raw) ? raw : []).map(normalizeRecord))
      } else { setRecords([]) }
    } catch { setRecords([]) }
    finally { setPageLoading(false) }
  }, [token])

  useEffect(() => { fetchAttendance() }, [fetchAttendance])

  const handleCheckout = async (record) => {
    if (record.rawCheckOut) return
    try {
      await staffApi.checkoutAttendance(record.id)
      await fetchAttendance()
    } catch (err) {
      alert(err.response?.data?.message ?? 'Failed to check out.')
    }
  }

  const handleSort = (field) => {
    if (sortField === field) { setSortDir(prev => prev === 'asc' ? 'desc' : 'asc') }
    else { setSortField(field); setSortDir('asc') }
    setShowSortMenu(false)
  }

  const displayStats = stats ?? { totalCheckins: 0, activeMembers: 0 }
  const recordsList = records ?? []
  let filteredRecords = activeFilter === 'All'
    ? recordsList
    : activeFilter === 'Members'
    ? recordsList.filter(r => r.type === 'Member')
    : recordsList.filter(r => r.type === 'Staff')

  if (filterDate) {
    const fd = new Date(filterDate).toLocaleDateString('en-US', { month: 'short', day: '2-digit', year: 'numeric' })
    filteredRecords = filteredRecords.filter(r => r.date === fd)
  }

  filteredRecords = [...filteredRecords].sort((a, b) => {
    let valA, valB
    if (sortField === 'name') { valA = (a.name || '').toLowerCase(); valB = (b.name || '').toLowerCase() }
    else if (sortField === 'type') { valA = a.type || ''; valB = b.type || '' }
    else { valA = a.date || ''; valB = b.date || '' }
    if (valA < valB) return sortDir === 'asc' ? -1 : 1
    if (valA > valB) return sortDir === 'asc' ? 1 : -1
    return 0
  })

  return (
    <motion.div 
      className="mgr-attendance-page"
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.4 }}
    >
      {/* KPI Cards */}
      <div className="mgr-att-kpis">
        <div className="mgr-att-kpi-card">
          <div className="mgr-att-kpi-header">
            <div className="mgr-att-kpi-icon blue">
              <ArrowUpRight size={18} />
            </div>
            <span className="mgr-att-kpi-change positive"><ArrowUpRight size={12} /> +8%</span>
          </div>
          <span className="mgr-att-kpi-label">Total Check-Ins</span>
          <span className="mgr-att-kpi-value">{displayStats.totalCheckins}</span>
        </div>
        <div className="mgr-att-kpi-card">
          <div className="mgr-att-kpi-header">
            <div className="mgr-att-kpi-icon blue">
              <Users size={18} />
            </div>
            <span className="mgr-att-kpi-badge">Currently In</span>
          </div>
          <span className="mgr-att-kpi-label">Active Members</span>
          <span className="mgr-att-kpi-value">{displayStats.activeMembers}</span>
        </div>
        <div className="mgr-att-kpi-card">
          <div className="mgr-att-kpi-header">
            <div className="mgr-att-kpi-icon blue">
              <Users size={18} />
            </div>
          </div>
          <span className="mgr-att-kpi-label">Expiring (7 days)</span>
          <span className="mgr-att-kpi-value">0</span>
        </div>
        <div className="mgr-att-kpi-card">
          <div className="mgr-att-kpi-header">
            <div className="mgr-att-kpi-icon blue">
              <Calendar size={18} />
            </div>
          </div>
          <span className="mgr-att-kpi-label">Recently Expired</span>
          <span className="mgr-att-kpi-value">0</span>
        </div>
      </div>

      {/* Toolbar */}
      <div className="mgr-att-toolbar">
        <div className="mgr-att-toolbar-left">
          <div className="mgr-att-filter-tabs">
            {filters.map((filter) => (
              <button
                key={filter}
                className={`mgr-att-filter-tab ${activeFilter === filter ? 'active' : ''}`}
                onClick={() => setActiveFilter(filter)}
              >
                {filter}
              </button>
            ))}
          </div>
        </div>
        <div className="mgr-att-toolbar-right">
          <div style={{ position: 'relative' }}>
            <button className="mgr-att-sort-btn" onClick={() => setShowSortMenu(!showSortMenu)}>
              <SlidersHorizontal size={16} />
              <span>Sort</span>
            </button>
            {showSortMenu && (
              <div className="sort-dropdown">
                {[{ label: 'Name', value: 'name' }, { label: 'Date', value: 'date' }, { label: 'Type', value: 'type' }].map(opt => (
                  <button key={opt.value} className={`sort-dropdown-item ${sortField === opt.value ? 'active' : ''}`} onClick={() => handleSort(opt.value)}>
                    {opt.label} {sortField === opt.value ? (sortDir === 'asc' ? '↑' : '↓') : ''}
                  </button>
                ))}
              </div>
            )}
          </div>
          <div className="mgr-att-date-picker">
            <Calendar size={16} />
            <input type="date" className="date-picker-input" value={filterDate} onChange={e => setFilterDate(e.target.value)} />
            {filterDate && <button className="date-clear-btn" onClick={() => setFilterDate('')}>×</button>}
          </div>
          <button className="mgr-att-export-btn" onClick={() => setShowExportModal(true)}>
            <Download size={18} />
            <span>Export</span>
          </button>
          <button className="mgr-att-add-guest-btn" onClick={() => setShowGuestModal(true)}>
            <Plus size={18} />
            <span>Add Guest</span>
          </button>
        </div>
      </div>

      {/* Attendance Table */}
      <div className="mgr-att-table">
        <table>
          <thead>
            <tr>
              <th>Person</th>
              <th>Type</th>
              <th>Plan Expiration</th>
              <th>Date</th>
              <th>Time In</th>
              <th>Time Out</th>
              <th></th>
            </tr>
          </thead>
          <tbody>
            {filteredRecords.length === 0 ? (
              <tr>
                <td colSpan="7">
                  <div className="mgr-att-empty-table">
                    <p className="mgr-att-no-data">No attendance records found</p>
                  </div>
                </td>
              </tr>
            ) : (
              filteredRecords.map((record) => (
                <tr key={record.id}>
                  <td>
                    <div className="mgr-att-person-cell">
                      <div className="mgr-att-person-avatar">{record.name.charAt(0)}</div>
                      <div className="mgr-att-person-info">
                        <span className="mgr-att-person-name">{record.name}</span>
                        <span className="mgr-att-person-email">{record.email}</span>
                      </div>
                    </div>
                  </td>
                  <td>
                    <span className={`mgr-att-type-badge ${record.type.toLowerCase()}`}>{record.type}</span>
                  </td>
                  <td>{record.planExpiration ?? '-'}</td>
                  <td>{record.date}</td>
                  <td><span className="mgr-att-time-in"><Clock size={14} /> {record.timeIn}</span></td>
                  <td><span className="mgr-att-time-out"><Clock size={14} /> {record.timeOut || '--'}</span></td>
                  <td>
                    {!record.rawCheckOut && (
                      <button className="mgr-att-checkout-btn" onClick={() => handleCheckout(record)} title="Time Out">
                        <LogOut size={14} />
                        <span>Time Out</span>
                      </button>
                    )}
                  </td>
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>

      <AddGuestModal isOpen={showGuestModal} onClose={() => setShowGuestModal(false)} />

      {showExportModal && (
        <div className="mgr-att-modal-overlay" onClick={() => setShowExportModal(false)}>
          <div className="mgr-att-export-modal" onClick={(e) => e.stopPropagation()}>
            <div className="mgr-att-export-header">
              <h3>Export Attendance</h3>
              <button className="mgr-att-close-export-btn" onClick={() => setShowExportModal(false)}><X size={18} /></button>
            </div>
            <div className="mgr-att-export-body">
              <button className="mgr-att-export-option" onClick={() => {
                const headers = ['Name','Type','Branch','Date','Time In','Time Out']
                const rows = filteredRecords.map(r => [r.name, r.type, r.branch, r.date, r.timeIn, r.timeOut])
                const csv = [headers, ...rows].map(r => r.join(',')).join('\n')
                const blob = new Blob([csv], { type: 'text/csv' })
                const url = URL.createObjectURL(blob)
                const a = document.createElement('a'); a.href = url; a.download = 'attendance.csv'; a.click()
                URL.revokeObjectURL(url)
                setShowExportModal(false)
              }}>
                <FileSpreadsheet size={20} />
                <span>CSV</span>
              </button>
              <button className="mgr-att-export-option" onClick={() => {
                const printWin = window.open('', '_blank')
                const rows = filteredRecords.map(r => `<tr><td>${r.name}</td><td>${r.type}</td><td>${r.branch}</td><td>${r.date}</td><td>${r.timeIn}</td><td>${r.timeOut}</td></tr>`).join('')
                printWin.document.write(`<html><head><title>Attendance</title><style>table{width:100%;border-collapse:collapse}th,td{border:1px solid #ddd;padding:8px;text-align:left;font-size:12px}th{background:#f3f4f6;font-weight:600}</style></head><body><h2>Attendance Report</h2><table><thead><tr><th>Name</th><th>Type</th><th>Branch</th><th>Date</th><th>Time In</th><th>Time Out</th></tr></thead><tbody>${rows}</tbody></table></body></html>`)
                printWin.document.close()
                printWin.print()
                setShowExportModal(false)
              }}>
                <FileText size={20} />
                <span>PDF</span>
              </button>
            </div>
          </div>
        </div>
      )}
    </motion.div>
  )
}

export default ManagerAttendance
