import { useState, useEffect } from 'react'
import { Users, UserCheck, UserX, UserPlus, ChevronDown, TrendingUp, TrendingDown } from 'lucide-react'
import { motion } from 'framer-motion'
import { AreaChart, Area, BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, PieChart, Pie, Cell } from 'recharts'
import { useApiData } from '../../hooks/useApiData'
import staffApi from '../../api/staffApi'
import './StaffDashboard.css'

const EMPTY_STATS = {
  total_members: 0,
  active_memberships: 0,
  today_attendance: 0,
  recent_checkins: [],
  member_growth: [],
  peak_hours: [],
  revenue_weekly: [],
}

function getInitials(name) {
  return name ? name.split(' ').map(n => n[0]).join('').toUpperCase().slice(0, 2) : '??'
}

function formatDate(dateStr) {
  if (!dateStr) return ''
  const d = new Date(dateStr)
  return isNaN(d) ? dateStr : d.toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' })
}

function StaffDashboard() {
  const { data: stats, loading } = useApiData(staffApi.getDashboard, EMPTY_STATS)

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

  if (loading) {
    return (
      <motion.div className="dashboard" initial={{ opacity: 0 }} animate={{ opacity: 1 }}>
        <div className="stats-grid">
          {[1, 2, 3, 4].map(i => (
            <div key={i} className="stat-card" style={{ minHeight: 100 }}>
              <div style={{ width: '60%', height: 14, background: '#e5e7eb', borderRadius: 6, marginBottom: 8 }} />
              <div style={{ width: '40%', height: 24, background: '#f3f4f6', borderRadius: 6 }} />
            </div>
          ))}
        </div>
      </motion.div>
    )
  }

  const totalMembers = stats?.total_members ?? 0
  const activeMembers = stats?.active_memberships ?? 0
  const todayAttendance = stats?.today_attendance ?? 0
  const recentCheckins = stats?.recent_checkins ?? []

  const memberGrowthData = stats?.member_growth ?? []
  const peakHoursRaw = stats?.peak_hours ?? []
  // Build a full 6AM-9PM timeline with real data, filling zeros for missing hours
  const allHours = ['6AM','7AM','8AM','9AM','10AM','11AM','12PM','1PM','2PM','3PM','4PM','5PM','6PM','7PM','8PM','9PM']
  const peakHoursMap = Object.fromEntries(peakHoursRaw.map(h => [h.hour, h.visitors]))
  const peakHoursData = allHours.map(hour => ({ hour, visitors: peakHoursMap[hour] || 0 }))
  const salesRevenueData = stats?.revenue_weekly ?? []
  const monthlyRevenue = stats?.monthly_revenue ?? 0

  const retentionPct = totalMembers > 0 ? Math.round((activeMembers / totalMembers) * 100) : 0
  const retentionData = [
    { name: 'Active', value: activeMembers },
    { name: 'Inactive', value: Math.max(0, totalMembers - activeMembers) },
  ]

  return (
    <motion.div
      className="dashboard"
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.4 }}
    >
      <div className="stats-grid">
        <div className="stat-card">
          <div className="stat-icon blue">
            <Users size={24} />
          </div>
          <div className="stat-content">
            <div className="stat-trend up">
              <TrendingUp size={14} />
              <span>+10%</span>
            </div>
            <p className="stat-label">Total Members</p>
            <h3 className="stat-value">{totalMembers}</h3>
          </div>
        </div>

        <div className="stat-card">
          <div className="stat-icon blue">
            <UserCheck size={24} />
          </div>
          <div className="stat-content">
            <div className="stat-trend up">
              <TrendingUp size={14} />
              <span>+8%</span>
            </div>
            <p className="stat-label">Active Members</p>
            <h3 className="stat-value">{activeMembers}</h3>
          </div>
        </div>

        <div className="stat-card">
          <div className="stat-icon blue">
            <UserX size={24} />
          </div>
          <div className="stat-content">
            <div className="stat-trend down">
              <TrendingDown size={14} />
              <span>-12%</span>
            </div>
            <p className="stat-label">Expired Members</p>
            <h3 className="stat-value">{Math.max(0, totalMembers - activeMembers)}</h3>
          </div>
        </div>

        <div className="stat-card">
          <div className="stat-icon blue">
            <UserPlus size={24} />
          </div>
          <div className="stat-content">
            <div className="stat-trend up">
              <TrendingUp size={14} />
              <span>+18%</span>
            </div>
            <p className="stat-label">Today's Check-ins</p>
            <h3 className="stat-value">{todayAttendance}</h3>
          </div>
        </div>
      </div>

      <div className="charts-row">
        <div className="chart-card member-growth">
          <div className="chart-header">
            <div>
              <h3>Member Growth</h3>
              <p>Total active members over time</p>
            </div>
          </div>
          <div className="chart-content">
            <ResponsiveContainer width="100%" height={220}>
              <AreaChart data={memberGrowthData}>
                <defs>
                  <linearGradient id="memberGradientStaff" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%" stopColor="#3b82f6" stopOpacity={0.3} />
                    <stop offset="95%" stopColor="#3b82f6" stopOpacity={0} />
                  </linearGradient>
                </defs>
                <CartesianGrid strokeDasharray="3 3" stroke={gridColor} vertical={false} />
                <XAxis dataKey="month" stroke={axisColor} fontSize={12} axisLine={false} tickLine={false} />
                <YAxis stroke={axisColor} fontSize={12} axisLine={false} tickLine={false} />
                <Tooltip contentStyle={tooltipStyle} />
                <Area type="monotone" dataKey="members" stroke="#3b82f6" strokeWidth={2} fill="url(#memberGradientStaff)" />
              </AreaChart>
            </ResponsiveContainer>
          </div>
        </div>

        <div className="chart-card membership-overview">
          <div className="chart-header">
            <div>
              <h3>Membership Overview</h3>
              <p>Compares member losses and new sign-ups</p>
            </div>
          </div>
          <div className="chart-content retention-content">
            <div className="retention-chart">
              <ResponsiveContainer width="100%" height={180}>
                <PieChart>
                  <Pie
                    data={retentionData}
                    cx="50%"
                    cy="50%"
                    innerRadius={55}
                    outerRadius={75}
                    startAngle={90}
                    endAngle={-270}
                    dataKey="value"
                  >
                    <Cell fill="#3b82f6" />
                    <Cell fill={inactiveColor} />
                  </Pie>
                </PieChart>
              </ResponsiveContainer>
              <div className="retention-center">
                <span className="retention-value">{retentionPct}%</span>
                <span className="retention-label">Retention</span>
              </div>
            </div>
            <div className="retention-legend">
              <div className="legend-row">
                <span className="legend-dot blue"></span>
                <span className="legend-text">Active Members</span>
                <span className="legend-value">{activeMembers}</span>
              </div>
              <div className="legend-row">
                <span className="legend-dot gray"></span>
                <span className="legend-text">Inactive Members</span>
                <span className="legend-value">{Math.max(0, totalMembers - activeMembers)}</span>
              </div>
            </div>
          </div>
        </div>
      </div>

      <div className="charts-row">
        <div className="chart-card peak-hours" style={{ flex: '1 1 100%' }}>
          <div className="chart-header">
            <div>
              <h3>Peak Hours</h3>
              <p>Member activity throughout the day</p>
            </div>
          </div>
          <div className="chart-content">
            <ResponsiveContainer width="100%" height={200}>
              <BarChart data={peakHoursData} barSize={20}>
                <CartesianGrid strokeDasharray="3 3" stroke={gridColor} vertical={false} />
                <XAxis dataKey="hour" stroke={axisColor} fontSize={11} axisLine={false} tickLine={false} />
                <YAxis stroke={axisColor} fontSize={11} axisLine={false} tickLine={false} />
                <Tooltip contentStyle={tooltipStyle} />
                <Bar dataKey="visitors" fill="#3b82f6" radius={[4, 4, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>
      </div>

      <div className="recent-members-card">
        <div className="recent-members-header">
          <div>
            <h3>Recent Check-ins</h3>
            <p>Latest member check-ins today</p>
          </div>
          <div className="recent-members-actions">
            <button className="view-all-btn">View All Members</button>
          </div>
        </div>
        <div className="recent-members-list">
          {recentCheckins.map((checkin) => {
            const name = checkin.user?.name ?? checkin.name ?? 'Unknown'
            const email = checkin.user?.email ?? checkin.email ?? ''
            const checkInTime = checkin.check_in_time ?? checkin.date ?? ''
            return (
              <div key={checkin.id} className="recent-member-row">
                <div className="member-info">
                  <div className="member-avatar">{getInitials(name)}</div>
                  <div className="member-details">
                    <span className="member-name">{name}</span>
                    <span className="member-plan">{email}</span>
                  </div>
                </div>
                <div className="member-status-info">
                  <span className="status-badge active">Checked In</span>
                  <div className="member-date">{formatDate(checkInTime)}</div>
                </div>
              </div>
            )
          })}
        </div>
      </div>
    </motion.div>
  )
}

export default StaffDashboard
