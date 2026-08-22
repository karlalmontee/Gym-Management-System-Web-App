import { useState, useEffect, useCallback } from 'react'
import { Users, UserCheck, UserX, UserPlus, ChevronDown, TrendingUp, TrendingDown } from 'lucide-react'
import { motion } from 'framer-motion'
import { useNavigate } from 'react-router-dom'
import { AreaChart, Area, BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, PieChart, Pie, Cell } from 'recharts'
import { useApiData } from '../../hooks/useApiData'
import adminApi from '../../api/adminApi'
import './AdminDashboard.css'

const EMPTY_STATS = {
  total_members: 0,
  active_memberships: 0,
  total_revenue: 0,
  monthly_revenue: 0,
  today_attendance: 0,
  recent_members: [],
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

function AdminDashboard() {
  const navigate = useNavigate()
  const { data: stats, loading } = useApiData(adminApi.getDashboard, EMPTY_STATS)

  // Branch filter for Recent Members
  const [branches, setBranches] = useState([])
  const [selectedBranch, setSelectedBranch] = useState('all')
  const [showBranchDropdown, setShowBranchDropdown] = useState(false)

  // Sales Revenue period filter
  const [revenuePeriod, setRevenuePeriod] = useState('Monthly')
  const [showRevenuePeriodDropdown, setShowRevenuePeriodDropdown] = useState(false)

  const fetchBranches = useCallback(async () => {
    try {
      const res = await adminApi.getBranches()
      if (res.success) setBranches(res.data || [])
    } catch { /* ignore */ }
  }, [])

  useEffect(() => { fetchBranches() }, [fetchBranches])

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

  // While loading, render nothing to avoid static data flash
  if (loading) {
    return (
      <motion.div className="dashboard" initial={{ opacity: 0 }} animate={{ opacity: 1 }}>
        <div className="stats-grid">
          {[1,2,3,4].map(i => (
            <div key={i} className="stat-card" style={{ minHeight: 90 }}>
              <div style={{ width: '60%', height: 14, background: '#e5e7eb', borderRadius: 6, margin: '18px auto 8px' }} />
              <div style={{ width: '40%', height: 28, background: '#e5e7eb', borderRadius: 6, margin: '0 auto' }} />
            </div>
          ))}
        </div>
        <div className="charts-row">
          {[1,2].map(i => (
            <div key={i} className="chart-card" style={{ flex: 1, minHeight: 280 }}>
              <div style={{ width: '50%', height: 14, background: '#e5e7eb', borderRadius: 6, margin: '20px 20px 8px' }} />
              <div style={{ width: '30%', height: 10, background: '#f3f4f6', borderRadius: 6, margin: '0 20px 20px' }} />
              <div style={{ height: 200, background: '#f9fafb', margin: '0 20px', borderRadius: 8 }} />
            </div>
          ))}
        </div>
        <div className="charts-row">
          {[1,2].map(i => (
            <div key={i} className="chart-card" style={{ flex: 1, minHeight: 260 }}>
              <div style={{ width: '50%', height: 14, background: '#e5e7eb', borderRadius: 6, margin: '20px 20px 8px' }} />
              <div style={{ height: 180, background: '#f9fafb', margin: '0 20px', borderRadius: 8 }} />
            </div>
          ))}
        </div>
      </motion.div>
    )
  }

  // After load: use live data if server is online, static fallback only if offline
  const totalMembers   = stats?.total_members ?? 0
  const activeMembers  = stats?.active_memberships ?? 0
  const expiredMembers = stats?.expired_memberships ?? Math.max(0, totalMembers - activeMembers)
  const monthlyRevenue = stats?.monthly_revenue ?? 0
  const todayAttendance= stats?.today_attendance ?? 0
  const recentMembersAll = stats?.recent_members ?? []

  // Filter recent members by selected branch
  const recentMembers = selectedBranch === 'all'
    ? recentMembersAll
    : recentMembersAll.filter(m => String(m.branch_id) === String(selectedBranch))

  // Charts: always use API data (empty arrays if no data)
  const memberGrowthData = stats?.member_growth ?? []
  const peakHoursRaw = stats?.peak_hours ?? []
  // Build a full 6AM-9PM timeline with real data, filling zeros for missing hours
  const allHours = ['6AM','7AM','8AM','9AM','10AM','11AM','12PM','1PM','2PM','3PM','4PM','5PM','6PM','7PM','8PM','9PM']
  const peakHoursMap = Object.fromEntries(peakHoursRaw.map(h => [h.hour, h.visitors]))
  const peakHoursData = allHours.map(hour => ({ hour, visitors: peakHoursMap[hour] || 0 }))
  const salesRevenueDataRaw = stats?.revenue_weekly ?? []

  // Sales revenue: Monthly shows per-month aggregation; Weekly shows per-week breakdown
  const salesRevenueData = revenuePeriod === 'Monthly'
    ? (() => {
        // Aggregate all weekly data into monthly buckets
        const months = {}
        const now = new Date()
        for (let i = 5; i >= 0; i--) {
          const d = new Date(now.getFullYear(), now.getMonth() - i, 1)
          const key = d.toLocaleString('en-US', { month: 'short' })
          months[key] = 0
        }
        // Sum weekly revenue into current month
        const currentMonth = now.toLocaleString('en-US', { month: 'short' })
        salesRevenueDataRaw.forEach(w => { months[currentMonth] = (months[currentMonth] || 0) + (w.revenue || 0) })
        return Object.entries(months).map(([month, revenue]) => ({ week: month, revenue }))
      })()
    : salesRevenueDataRaw

  const retentionData = [
    { name: 'Active', value: activeMembers },
    { name: 'Inactive', value: Math.max(0, totalMembers - activeMembers) },
  ]
  const retentionPct = totalMembers > 0 ? Math.round((activeMembers / totalMembers) * 100) : 0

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
            <h3 className="stat-value">{expiredMembers}</h3>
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
                  <linearGradient id="memberGradient" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%" stopColor="#3b82f6" stopOpacity={0.3}/>
                    <stop offset="95%" stopColor="#3b82f6" stopOpacity={0}/>
                  </linearGradient>
                </defs>
                <CartesianGrid strokeDasharray="3 3" stroke={gridColor} vertical={false} />
                <XAxis dataKey="month" stroke={axisColor} fontSize={12} axisLine={false} tickLine={false} />
                <YAxis stroke={axisColor} fontSize={12} axisLine={false} tickLine={false} />
                <Tooltip contentStyle={tooltipStyle} />
                <Area type="monotone" dataKey="members" stroke="#3b82f6" strokeWidth={2} fill="url(#memberGradient)" />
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
        <div className="chart-card peak-hours">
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

        <div className="chart-card sales-revenue">
          <div className="chart-header">
            <div>
              <h3>Sales Revenue</h3>
              <p>Revenue performance for the past 30 days</p>
            </div>
            <div className="chart-filter" style={{ position: 'relative', cursor: 'pointer' }} onClick={() => setShowRevenuePeriodDropdown(!showRevenuePeriodDropdown)}>
              <span>{revenuePeriod}</span>
              <ChevronDown size={16} />
              {showRevenuePeriodDropdown && (
                <div className="chart-filter-dropdown">
                  {['Monthly', 'Weekly'].map(opt => (
                    <div key={opt} className={`chart-filter-option ${revenuePeriod === opt ? 'active' : ''}`} onClick={(e) => { e.stopPropagation(); setRevenuePeriod(opt); setShowRevenuePeriodDropdown(false) }}>
                      {opt}
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>
          <div className="chart-content">
            <div className="revenue-total">
              <span className="revenue-label">Total</span>
              <span className="revenue-amount">₱{monthlyRevenue.toLocaleString()}</span>
            </div>
            <ResponsiveContainer width="100%" height={180}>
              <BarChart data={salesRevenueData} barSize={40}>
                <CartesianGrid strokeDasharray="3 3" stroke={gridColor} vertical={false} />
                <XAxis dataKey="week" stroke={axisColor} fontSize={11} axisLine={false} tickLine={false} />
                <YAxis stroke={axisColor} fontSize={11} axisLine={false} tickLine={false} tickFormatter={(v) => v >= 1000 ? `₱${(v / 1000).toFixed(0)}k` : `₱${v}`} />
                <Tooltip contentStyle={tooltipStyle} formatter={(value) => `₱${value.toLocaleString()}`} />
                <Bar dataKey="revenue" fill="#3b82f6" radius={[4, 4, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>
      </div>

      <div className="recent-members-card">
        <div className="recent-members-header">
          <div>
            <h3>Recent Members</h3>
            <p>Latest member registrations</p>
          </div>
          <div className="recent-members-actions">
            <div className="branch-filter" style={{ position: 'relative', cursor: 'pointer' }} onClick={() => setShowBranchDropdown(!showBranchDropdown)}>
              <span>{selectedBranch === 'all' ? 'All Branches' : branches.find(b => String(b.id) === String(selectedBranch))?.name || 'All Branches'}</span>
              <ChevronDown size={16} />
              {showBranchDropdown && (
                <div className="branch-filter-dropdown">
                  <div className={`branch-filter-option ${selectedBranch === 'all' ? 'active' : ''}`} onClick={(e) => { e.stopPropagation(); setSelectedBranch('all'); setShowBranchDropdown(false) }}>
                    All Branches
                  </div>
                  {branches.map(b => (
                    <div key={b.id} className={`branch-filter-option ${String(selectedBranch) === String(b.id) ? 'active' : ''}`} onClick={(e) => { e.stopPropagation(); setSelectedBranch(String(b.id)); setShowBranchDropdown(false) }}>
                      {b.name}
                    </div>
                  ))}
                </div>
              )}
            </div>
            <button className="view-all-btn" onClick={() => navigate('/admin/members')}>View All Members</button>
          </div>
        </div>
        <div className="recent-members-list">
          {recentMembers.map((member) => {
            const membership = member.active_membership ?? member.activeMembership
            const planName = membership?.plan?.name ?? member.plan ?? 'No Plan'
            const memberStatus = membership ? 'Active' : (member.status ?? 'No Plan')
            return (
              <div key={member.id} className="recent-member-row">
                <div className="member-info">
                  <div className="member-avatar">{getInitials(member.name)}</div>
                  <div className="member-details">
                    <span className="member-name">{member.name}</span>
                    <span className="member-plan">{planName}</span>
                  </div>
                </div>
                <div className="member-status-info">
                  <span className={`status-badge ${memberStatus.toLowerCase()}`}>{memberStatus}</span>
                  <div className="member-date">{formatDate(member.created_at ?? member.date)}</div>
                </div>
              </div>
            )
          })}
        </div>
      </div>
    </motion.div>
  )
}

export default AdminDashboard
