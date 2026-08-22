import { useState, useEffect, useCallback } from 'react'
import { ChevronDown, Download, SlidersHorizontal, Plus, ArrowUpRight, Users, Calendar, LogOut, X, FileText, FileSpreadsheet } from 'lucide-react'
import { motion } from 'framer-motion'
import AddGuestModal from '../../shared/components/AddGuestModal'
import { useAuth } from '../../context/AuthContext'
import staffApi from '../../api/staffApi'
import './StaffAttendance.css'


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

function StaffAttendance() {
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
    if (sortField === 'name') { valA = a.name.toLowerCase(); valB = b.name.toLowerCase() }
    else if (sortField === 'type') { valA = a.type; valB = b.type }
    else { valA = a.date; valB = b.date }
    if (valA < valB) return sortDir === 'asc' ? -1 : 1
    if (valA > valB) return sortDir === 'asc' ? 1 : -1
    return 0
  })

  return (
    <motion.div 
      className="attendance-page"
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.4 }}
    >
      <div className="attendance-kpis">
        <div className="kpi-card">
          <div className="kpi-header">
            <div className="kpi-icon blue">
              <ArrowUpRight size={18} />
            </div>
            <span className="kpi-change positive"><ArrowUpRight size={12} /> +8%</span>
          </div>
          <span className="kpi-label">Total Check-Ins</span>
          <span className="kpi-value">{displayStats.totalCheckins}</span>
        </div>
        <div className="kpi-card">
          <div className="kpi-header">
            <div className="kpi-icon blue">
              <Users size={18} />
            </div>
            <span className="kpi-badge">Currently In</span>
          </div>
          <span className="kpi-label">Active Members</span>
          <span className="kpi-value">{displayStats.activeMembers}</span>
        </div>
        <div className="kpi-card">
          <div className="kpi-header">
            <div className="kpi-icon blue">
              <Users size={18} />
            </div>
            <span className="kpi-badge">Currently In</span>
          </div>
          <span className="kpi-label">Expiring (7 days)</span>
          <span className="kpi-value">5</span>
        </div>
        <div className="kpi-card">
          <div className="kpi-header">
            <div className="kpi-icon blue">
              <Calendar size={18} />
            </div>
            <span className="kpi-badge">Currently In</span>
          </div>
          <span className="kpi-label">Recently Expired</span>
          <span className="kpi-value">3</span>
        </div>
      </div>

      <div className="attendance-toolbar">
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
                {[{ label: 'Name', value: 'name' }, { label: 'Date', value: 'date' }, { label: 'Type', value: 'type' }].map(opt => (
                  <button key={opt.value} className={`sort-dropdown-item ${sortField === opt.value ? 'active' : ''}`} onClick={() => handleSort(opt.value)}>
                    {opt.label} {sortField === opt.value ? (sortDir === 'asc' ? '↑' : '↓') : ''}
                  </button>
                ))}
              </div>
            )}
          </div>
          <div className="date-picker">
            <Calendar size={16} />
            <input type="date" className="date-picker-input" value={filterDate} onChange={e => setFilterDate(e.target.value)} />
            {filterDate && <button className="date-clear-btn" onClick={() => setFilterDate('')}>×</button>}
          </div>
          <button className="export-btn" onClick={() => setShowExportModal(true)}>
            <Download size={18} />
            <span>Export</span>
          </button>
          <button className="add-guest-btn" onClick={() => setShowGuestModal(true)}>
            <Plus size={18} />
            <span>Add Guest</span>
          </button>
        </div>
      </div>

      <div className="attendance-table">
        <table>
          <thead>
            <tr>
              <th>Person</th>
              <th>Type</th>
              <th>Plan Expiration</th>
              <th>Date</th>
              <th>Time in</th>
              <th>Time out</th>
              <th></th>
            </tr>
          </thead>
          <tbody>
            {filteredRecords.map((record) => (
              <tr key={record.id}>
                <td>
                  <div className="person-cell">
                    <div className="person-avatar">{record.name.charAt(0)}</div>
                    <div className="person-info">
                      <span className="person-name">{record.name}</span>
                      <span className="person-email">{record.email}</span>
                    </div>
                  </div>
                </td>
                <td>
                  <span className={`type-badge ${record.type.toLowerCase()}`}>{record.type}</span>
                </td>
                <td>{record.planExpiration ?? '-'}</td>
                <td>{record.date}</td>
                <td><span className="time-in">{record.timeIn}</span></td>
                <td><span className="time-out">{record.timeOut}</span></td>
                <td>
                  {!record.rawCheckOut && (
                    <button className="checkout-btn" onClick={() => handleCheckout(record)} title="Time Out">
                      <LogOut size={14} />
                      <span>Time Out</span>
                    </button>
                  )}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      <AddGuestModal isOpen={showGuestModal} onClose={() => setShowGuestModal(false)} />

      {showExportModal && (
        <div className="modal-overlay" onClick={() => setShowExportModal(false)}>
          <div className="export-modal" onClick={(e) => e.stopPropagation()}>
            <div className="export-modal-header">
              <h3>Export Attendance</h3>
              <button className="close-modal-btn" onClick={() => setShowExportModal(false)}><X size={18} /></button>
            </div>
            <div className="export-modal-body">
              <button className="export-option-btn" onClick={() => {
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
              <button className="export-option-btn" onClick={() => {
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

export default StaffAttendance
