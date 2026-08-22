import { useState, useEffect } from 'react'
import { Calendar, TrendingUp, Zap, Users, Clock } from 'lucide-react'
import { motion } from 'framer-motion'
import { BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, PieChart, Pie, Cell } from 'recharts'
import Toast from '../../shared/components/Toast'
import { useApiData } from '../../hooks/useApiData'
import memberApi from '../../api/memberApi'
import './MemberDashboard.css'

const EMPTY_DASHBOARD = {
  membership: null,
  total_visits: 0,
  this_month_visits: 0,
  recent_attendance: [],
  weekly_attendance: [],
  gym_traffic: [],
}

function getDurationMins(checkIn, checkOut) {
  if (!checkIn || !checkOut) return null
  const diff = (new Date(checkOut) - new Date(checkIn)) / 60000
  return isNaN(diff) ? null : Math.round(diff)
}

function formatDate(dateStr) {
  if (!dateStr) return ''
  const d = new Date(dateStr)
  return isNaN(d) ? dateStr : d.toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' })
}

function getDayName(dateStr) {
  if (!dateStr) return ''
  const d = new Date(dateStr)
  return isNaN(d) ? '' : d.toLocaleDateString('en-US', { weekday: 'long' })
}

function MemberDashboard() {
  const [attendanceView, setAttendanceView] = useState('Weekly')
  const [isTimedIn, setIsTimedIn] = useState(false)
  const [toast, setToast] = useState({ isVisible: false, type: '', title: '', time: '' })

  const { data: dashData, refetch: refetchDashboard } = useApiData(memberApi.getDashboard, EMPTY_DASHBOARD)

  // Check for active session (timed in but not timed out) from dashboard data
  useEffect(() => {
    const recentAttendance = dashData?.recent_attendance ?? []
    const hasActiveSession = recentAttendance.some(
      (record) => record.check_in_time && !record.check_out_time
    )
    setIsTimedIn(hasActiveSession)
  }, [dashData])

  // Dark mode detection for dynamic chart colors
  const [isDark, setIsDark] = useState(() => document.body.classList.contains('dark-mode'))
  useEffect(() => {
    const observer = new MutationObserver(() => {
      setIsDark(document.body.classList.contains('dark-mode'))
    })
    observer.observe(document.body, { attributes: true, attributeFilter: ['class'] })
    return () => observer.disconnect()
  }, [])

  const gridColor = isDark ? '#2d2f45' : '#f0f0f0'
  const axisColor = isDark ? '#6b7280' : '#9ca3af'
  const tooltipStyle = { backgroundColor: isDark ? '#1a1c2e' : '#fff', border: `1px solid ${isDark ? '#2d2f45' : '#e5e7eb'}`, borderRadius: '8px', color: isDark ? '#e5e7eb' : '#1a1a2e' }
  const inactiveColor = isDark ? '#3d3f55' : '#e5e7eb'

  const membership = dashData?.membership ?? null
  const thisMonthVisits = dashData?.this_month_visits ?? 0
  const recentActivity = dashData?.recent_attendance ?? []

  // Membership plan info
  const planName = membership?.plan?.name ?? 'No Active Plan'
  const startDate = membership?.start_date ? new Date(membership.start_date) : null
  const endDate = membership?.end_date ? new Date(membership.end_date) : null
  const today = new Date()
  const daysRemaining = endDate ? Math.max(0, Math.ceil((endDate - today) / 86400000)) : 7
  const totalDays = (startDate && endDate) ? Math.ceil((endDate - startDate) / 86400000) : 365
  const daysUsed = totalDays - daysRemaining
  const usedPct = totalDays > 0 ? Math.round((daysUsed / totalDays) * 100) : 92
  const membershipData = [
    { name: 'Used', value: usedPct },
    { name: 'Remaining', value: Math.max(0, 100 - usedPct) },
  ]

  const weeklyAttendanceData = dashData?.weekly_attendance ?? []
  const gymTrafficData = dashData?.gym_traffic ?? []

  const formatTime = () => {
    const now = new Date()
    return now.toLocaleTimeString('en-US', {
      hour: '2-digit',
      minute: '2-digit',
      hour12: true
    })
  }

  const handleTimeAction = async () => {
    const time = formatTime()
    try {
      if (isTimedIn) {
        await memberApi.checkout()
        setToast({ isVisible: true, type: 'success', title: 'Time Out Successfully', time })
        setIsTimedIn(false)
      } else {
        await memberApi.checkin()
        setToast({ isVisible: true, type: 'success', title: 'Time In Successfully', time })
        setIsTimedIn(true)
      }
      // Refetch dashboard data to update recent activity table
      if (refetchDashboard) refetchDashboard()
    } catch (err) {
      const msg = err.response?.data?.message || 'Failed to record attendance'
      setToast({ isVisible: true, type: 'error', title: msg, time })
      // If already checked in, sync state to show Time Out button
      if (msg.toLowerCase().includes('already checked in')) {
        setIsTimedIn(true)
      }
    }
    setTimeout(() => {
      setToast(prev => ({ ...prev, isVisible: false }))
    }, 4000)
  }

  const closeToast = () => {
    setToast(prev => ({ ...prev, isVisible: false }))
  }

  const CustomBarTooltip = ({ active, payload, label }) => {
    if (active && payload && payload.length) {
      return (
        <div className="custom-tooltip">
          <p className="tooltip-label">{label}</p>
          {payload.map((entry, index) => (
            <p key={index} style={{ color: entry.color }}>
              {entry.name}: {entry.value}
            </p>
          ))}
        </div>
      )
    }
    return null
  }

  return (
    <motion.div
      className="member-dashboard"
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.4 }}
    >
      {/* Stats Cards */}
      <div className="member-stats-grid">
        <div className="member-stat-card">
          <div className="member-stat-row">
            <div className="member-stat-icon blue">
              <Calendar size={20} />
            </div>
            <span className={`member-stat-badge ${membership ? 'active' : 'warning'}`}>
              {membership ? 'Active Status' : 'No Plan'}
            </span>
          </div>
          <p className="member-stat-label">Days Remaining</p>
          <h3 className="member-stat-value">{membership ? daysRemaining : 0}</h3>
        </div>

        <div className="member-stat-card">
          <div className="member-stat-row">
            <div className="member-stat-icon purple">
              <TrendingUp size={20} />
            </div>
            {thisMonthVisits > 0 && (
              <span className="member-stat-badge success">+{thisMonthVisits} this month</span>
            )}
          </div>
          <p className="member-stat-label">Visits This Month</p>
          <h3 className="member-stat-value">{thisMonthVisits}</h3>
        </div>

        <div className="member-stat-card">
          <div className="member-stat-row">
            <div className="member-stat-icon orange">
              <Zap size={20} />
            </div>
            {recentActivity.length > 0 && (
              <span className="member-stat-badge warning">Keep it up!</span>
            )}
          </div>
          <p className="member-stat-label">Total Visits</p>
          <h3 className="member-stat-value">{dashData?.total_visits ?? 0}</h3>
        </div>

        <div className="member-stat-card">
          <div className="member-stat-row">
            <div className="member-stat-icon teal">
              <Users size={20} />
            </div>
            {recentActivity.length > 0 && (
              <span className="member-stat-badge info">Consistent effort</span>
            )}
          </div>
          <p className="member-stat-label">Avg. Duration</p>
          <h3 className="member-stat-value">
            {(() => {
              const completed = recentActivity.filter(r => r.check_in_time && r.check_out_time)
              if (completed.length === 0) return '0 min'
              const avgMin = Math.round(completed.reduce((sum, r) => {
                return sum + (new Date(r.check_out_time) - new Date(r.check_in_time)) / 60000
              }, 0) / completed.length)
              return `${avgMin} min`
            })()}
          </h3>
        </div>
      </div>

      {/* Attention Banner - only show when membership expires within 3 days */}
      {membership && daysRemaining > 0 && daysRemaining <= 3 && (
        <div className="attention-banner">
          <div className="attention-content">
            <div>
              <strong>ATTENTION: Your membership expires in {daysRemaining} days! Renew now</strong>
              <p>Don&apos;t lose access to your favorite branch.</p>
            </div>
          </div>
          <button className="renew-btn">Renew Membership</button>
        </div>
      )}

      {/* Main Content Grid */}
      <div className="member-content-grid">
        {/* Left Column */}
        <div className="member-left-column">
          {/* Attendance History */}
          <div className="member-chart-card">
            <div className="member-chart-header">
              <div>
                <h3>Attendance History</h3>
                <p>Track your check-ins and session duration</p>
              </div>
              <div className="view-toggle">
                <button
                  className={attendanceView === 'Weekly' ? 'active' : ''}
                  onClick={() => setAttendanceView('Weekly')}
                >
                  Weekly
                </button>
                <button
                  className={attendanceView === 'Monthly' ? 'active' : ''}
                  onClick={() => setAttendanceView('Monthly')}
                >
                  Monthly
                </button>
              </div>
            </div>
            <div className="member-chart-content">
              <ResponsiveContainer width="100%" height={280}>
                <BarChart data={weeklyAttendanceData} barGap={4}>
                  <CartesianGrid strokeDasharray="3 3" stroke={gridColor} vertical={false} />
                  <XAxis dataKey="time" stroke={axisColor} fontSize={12} axisLine={false} tickLine={false} />
                  <YAxis stroke={axisColor} fontSize={12} axisLine={false} tickLine={false} />
                  <Tooltip content={<CustomBarTooltip />} contentStyle={tooltipStyle} />
                  <Bar dataKey="timeIn" name="Time in" fill="#3b82f6" radius={[4, 4, 0, 0]} barSize={30} />
                  <Bar dataKey="timeOut" name="Time out" fill="#60a5fa" radius={[4, 4, 0, 0]} barSize={30} />
                </BarChart>
              </ResponsiveContainer>
            </div>
          </div>

          {/* Gym Traffic */}
          <div className="member-chart-card">
            <div className="member-chart-header">
              <div>
                <h3>Gym Traffic</h3>
                <p>Typical visitor activity throughout the day</p>
              </div>
            </div>
            <div className="member-chart-content">
              <ResponsiveContainer width="100%" height={200}>
                <BarChart data={gymTrafficData} barSize={24}>
                  <CartesianGrid strokeDasharray="3 3" stroke={gridColor} vertical={false} />
                  <XAxis dataKey="time" stroke={axisColor} fontSize={11} axisLine={false} tickLine={false} />
                  <YAxis stroke={axisColor} fontSize={11} axisLine={false} tickLine={false} />
                  <Tooltip contentStyle={tooltipStyle} />
                  <Bar dataKey="visitors" fill="#3b82f6" radius={[4, 4, 0, 0]} />
                </BarChart>
              </ResponsiveContainer>
            </div>
          </div>
        </div>

        {/* Right Column */}
        <div className="member-right-column">
          {/* Quick Action Card */}
          <div className="quick-action-card">
            <span className="quick-action-label">Quick Action</span>
            {isTimedIn ? (
              <>
                <h2>Workout in Progress...</h2>
                <div className="workout-timer-bar">
                  <Clock size={16} />
                  <span>Since {formatTime()}</span>
                </div>
                <button className="time-in-action-btn" onClick={handleTimeAction}>
                  Time Out Now
                </button>
              </>
            ) : (
              <>
                <h2>Ready to Workout?</h2>
                <button className="time-in-action-btn" onClick={handleTimeAction}>
                  Time In
                </button>
              </>
            )}
          </div>

          {/* Membership Plan Card */}
          <div className="membership-plan-card">
            <div className="plan-header">
              <span className="current-plan-label">Current Plan: <strong>{planName}</strong></span>
            </div>
            <h3>Membership Plan</h3>
            <p>Compare days used and remaining</p>

            <div className="membership-chart-container">
              <ResponsiveContainer width="100%" height={180}>
                <PieChart>
                  <Pie
                    data={membershipData}
                    cx="50%"
                    cy="50%"
                    innerRadius={60}
                    outerRadius={80}
                    startAngle={90}
                    endAngle={-270}
                    dataKey="value"
                  >
                    <Cell fill="#3b82f6" />
                    <Cell fill={inactiveColor} />
                  </Pie>
                </PieChart>
              </ResponsiveContainer>
              <div className="membership-center">
                <span className="membership-percent">{usedPct}%</span>
                <span className="membership-label">USED</span>
              </div>
            </div>

            <div className="membership-legend">
              <div className="legend-item">
                <span className="legend-dot blue"></span>
                <span className="legend-text">Time Remaining</span>
                <span className="legend-value">{daysRemaining} days</span>
              </div>
              <div className="legend-item">
                <span className="legend-dot gray"></span>
                <span className="legend-text">Time Used</span>
                <span className="legend-value">{daysUsed} days</span>
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Recent Activity - Full Width */}
      <div className="member-activity-card full-width">
        <div className="member-activity-header">
          <div>
            <h3>Recent Activity</h3>
            <p>Your latest gym visits and check-ins</p>
          </div>
          <button className="view-history-btn">View All History</button>
        </div>
        <div className="member-activity-table">
          <div className="activity-table-header">
            <span>DATE</span>
            <span>BRANCH</span>
            <span>DURATION</span>
            <span>STATUS</span>
          </div>
          {recentActivity.map((activity) => {
            const checkIn = activity.check_in_time ?? activity.date
            const checkOut = activity.check_out_time
            const branchName = activity.branch?.name ?? activity.branch ?? 'Unknown'
            const durationMins = getDurationMins(checkIn, checkOut)
            const durationLabel = durationMins ? `${durationMins} mins` : (checkOut ? 'N/A' : 'Active')
            const statusLabel = checkOut ? 'Completed' : 'In Progress'
            return (
              <div key={activity.id} className="activity-table-row">
                <div className="activity-date">
                  <span className="date-main">{formatDate(checkIn)}</span>
                  <span className="date-day">{getDayName(checkIn)}</span>
                </div>
                <span className="activity-branch">{branchName}</span>
                <span className="activity-duration">{durationLabel}</span>
                <span className={`activity-status ${statusLabel.toLowerCase().replace(' ', '-')}`}>
                  {statusLabel}
                </span>
              </div>
            )
          })}
        </div>
      </div>
      <Toast
        isVisible={toast.isVisible}
        type={toast.type}
        title={toast.title}
        time={toast.time}
        onClose={closeToast}
      />
    </motion.div>
  )
}

export default MemberDashboard
