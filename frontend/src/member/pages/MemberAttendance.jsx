import { useState, useEffect } from 'react'
import { Calendar, Clock, MapPin, Filter, ChevronDown, SlidersHorizontal } from 'lucide-react'
import { motion } from 'framer-motion'
import { useAuth } from '../../context/AuthContext'
import memberApi from '../../api/memberApi'
import './MemberAttendance.css'

const EMPTY_RECORDS = []

function getDurationStr(checkIn, checkOut) {
  if (!checkIn || !checkOut) return '-'
  const mins = Math.round((new Date(checkOut) - new Date(checkIn)) / 60000)
  return isNaN(mins) || mins <= 0 ? '-' : `${mins} mins`
}

function MemberAttendance() {
  const { token } = useAuth()
  const [records, setRecords] = useState(null)
  const [pageLoading, setPageLoading] = useState(true)
  const [filterDate, setFilterDate] = useState('')
  const [sortField, setSortField] = useState('date')
  const [sortDir, setSortDir] = useState('desc')
  const [showSortMenu, setShowSortMenu] = useState(false)

  useEffect(() => {
    if (!token) { setRecords(EMPTY_RECORDS); setPageLoading(false); return }
    const fetchData = async () => {
      try {
        const res = await memberApi.getAttendance({ per_page: 50 })
        if (res.success) {
          const raw = res.data.data ?? res.data
          const mapped = (Array.isArray(raw) ? raw : []).map(c => {
            const d = c.check_in_time ? new Date(c.check_in_time) : null
            return {
              id: c.id,
              date: d ? d.toLocaleDateString('en-US', { month: 'short', day: '2-digit', year: 'numeric' }) : '-',
              day: d ? d.toLocaleDateString('en-US', { weekday: 'long' }) : '-',
              timeIn: c.check_in_time ? new Date(c.check_in_time).toLocaleTimeString('en-US', { hour: 'numeric', minute: '2-digit' }) : '-',
              timeOut: c.check_out_time ? new Date(c.check_out_time).toLocaleTimeString('en-US', { hour: 'numeric', minute: '2-digit' }) : '-',
              duration: getDurationStr(c.check_in_time, c.check_out_time),
              branch: c.branch?.name ?? '-',
              status: c.check_out_time ? 'Completed' : 'In Progress',
            }
          })
          setRecords(mapped)
        } else { setRecords(EMPTY_RECORDS) }
      } catch { setRecords(EMPTY_RECORDS) }
      finally { setPageLoading(false) }
    }
    fetchData()
  }, [token])

  const handleSort = (field) => {
    if (sortField === field) { setSortDir(prev => prev === 'asc' ? 'desc' : 'asc') }
    else { setSortField(field); setSortDir('asc') }
    setShowSortMenu(false)
  }

  let attendanceRecords = records ?? []

  if (filterDate) {
    const fd = new Date(filterDate).toLocaleDateString('en-US', { month: 'short', day: '2-digit', year: 'numeric' })
    attendanceRecords = attendanceRecords.filter(r => r.date === fd)
  }

  attendanceRecords = [...attendanceRecords].sort((a, b) => {
    let valA, valB
    if (sortField === 'date') { valA = a.date; valB = b.date }
    else if (sortField === 'branch') { valA = a.branch; valB = b.branch }
    else if (sortField === 'duration') { valA = parseInt(a.duration) || 0; valB = parseInt(b.duration) || 0 }
    else { valA = a.date; valB = b.date }
    if (valA < valB) return sortDir === 'asc' ? -1 : 1
    if (valA > valB) return sortDir === 'asc' ? 1 : -1
    return 0
  })

  const totalVisits = attendanceRecords.length
  const avgMins = attendanceRecords.length > 0
    ? Math.round(attendanceRecords.reduce((s, r) => s + (parseInt(r.duration) || 0), 0) / attendanceRecords.length)
    : 0
  const stats = {
    totalVisits,
    avgDuration: avgMins > 0 ? `${avgMins} min` : '-',
    mostVisitedBranch: attendanceRecords.length > 0 ? (attendanceRecords[0]?.branch || '-') : '-'
  }

  return (
    <motion.div 
      className="member-attendance"
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.4 }}
    >
      {/* Stats Summary */}
      <div className="attendance-stats">
        <div className="attendance-stat-card">
          <div className="stat-icon-wrapper blue">
            <Calendar size={20} />
          </div>
          <div className="stat-info">
            <span className="stat-label">Total Visits</span>
            <span className="stat-value">{stats.totalVisits}</span>
          </div>
        </div>
        <div className="attendance-stat-card">
          <div className="stat-icon-wrapper gray">
            <Clock size={20} />
          </div>
          <div className="stat-info">
            <span className="stat-label">Avg. Workout Duration</span>
            <span className="stat-value">{stats.avgDuration}</span>
          </div>
        </div>
        <div className="attendance-stat-card">
          <div className="stat-icon-wrapper green">
            <MapPin size={20} />
          </div>
          <div className="stat-info">
            <span className="stat-label">Most Visited Branch</span>
            <span className="stat-value">{stats.mostVisitedBranch}</span>
          </div>
        </div>
      </div>

      {/* Attendance Table */}
      <div className="attendance-table-card">
        <div className="attendance-table-header">
          <div>
            <h3>Attendance History</h3>
            <p>Your complete gym visit records</p>
          </div>
          <div className="attendance-filters">
            <div style={{ position: 'relative' }}>
              <button className="filter-dropdown" onClick={() => setShowSortMenu(!showSortMenu)}>
                <SlidersHorizontal size={16} />
                <span>Sort</span>
              </button>
              {showSortMenu && (
                <div className="sort-dropdown">
                  {[{ label: 'Date', value: 'date' }, { label: 'Branch', value: 'branch' }, { label: 'Duration', value: 'duration' }].map(opt => (
                    <button key={opt.value} className={`sort-dropdown-item ${sortField === opt.value ? 'active' : ''}`} onClick={() => handleSort(opt.value)}>
                      {opt.label} {sortField === opt.value ? (sortDir === 'asc' ? '↑' : '↓') : ''}
                    </button>
                  ))}
                </div>
              )}
            </div>
            <div className="filter-dropdown">
              <Calendar size={16} />
              <input type="date" className="date-picker-input" value={filterDate} onChange={e => setFilterDate(e.target.value)} />
              {filterDate && <button className="date-clear-btn" onClick={() => setFilterDate('')}>×</button>}
            </div>
          </div>
        </div>

        <div className="attendance-table">
          <div className="table-header">
            <span>DATE</span>
            <span>TIME IN</span>
            <span>TIME OUT</span>
            <span>DURATION</span>
            <span>BRANCH</span>
            <span>STATUS</span>
          </div>
          {attendanceRecords.map((record) => (
            <div key={record.id} className="table-row">
              <div className="date-cell">
                <span className="date-main">{record.date}</span>
                <span className="date-day">{record.day}</span>
              </div>
              <span className="time-cell">{record.timeIn}</span>
              <span className="time-cell">{record.timeOut}</span>
              <span className="duration-cell">{record.duration}</span>
              <span className="branch-cell">{record.branch}</span>
              <span className={`status-cell ${record.status.toLowerCase()}`}>
                {record.status}
              </span>
            </div>
          ))}
        </div>

        <div className="attendance-pagination">
          <span className="pagination-info">Showing 1-8 of 12 records</span>
          <div className="pagination-buttons">
            <button className="pagination-btn" disabled>Previous</button>
            <button className="pagination-btn active">1</button>
            <button className="pagination-btn">2</button>
            <button className="pagination-btn">Next</button>
          </div>
        </div>
      </div>
    </motion.div>
  )
}

export default MemberAttendance
