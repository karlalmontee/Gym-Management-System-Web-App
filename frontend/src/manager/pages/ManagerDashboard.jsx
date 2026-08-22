import { useState, useEffect } from 'react'
import { Users, UserCheck, UserPlus, DollarSign, ChevronDown } from 'lucide-react'
import { motion } from 'framer-motion'
import { useNavigate } from 'react-router-dom'
import { AreaChart, Area, BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer } from 'recharts'
import { useApiData } from '../../hooks/useApiData'
import staffApi from '../../api/staffApi'
import './ManagerDashboard.css'

const EMPTY_STATS = {
  total_members: 0,
  active_memberships: 0,
  today_attendance: 0,
  monthly_revenue: 0,
  new_this_month: 0,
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

function ManagerDashboard() {
  const navigate = useNavigate()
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

  const [revenuePeriod, setRevenuePeriod] = useState('Monthly')
  const [showRevenuePeriodDropdown, setShowRevenuePeriodDropdown] = useState(false)

  if (loading) {
    return (
      <motion.div className="mgr-dashboard" initial={{ opacity: 0 }} animate={{ opacity: 1 }}>
        <div className="mgr-stats-grid">
          {[1, 2, 3, 4].map(i => (
            <div key={i} className="mgr-stat-card" style={{ minHeight: 90 }}>
              <div style={{ width: '60%', height: 14, background: '#e5e7eb', borderRadius: 6, margin: '18px auto 8px' }} />
              <div style={{ width: '40%', height: 28, background: '#e5e7eb', borderRadius: 6, margin: '0 auto' }} />
            </div>
          ))}
        </div>
      </motion.div>
    )
  }

  const totalMembers = stats?.total_members ?? 0
  const activeMembers = stats?.active_memberships ?? 0
  const newThisMonth = stats?.new_this_month ?? 0
  const monthlyRevenue = stats?.monthly_revenue ?? 0
  const recentMembers = stats?.recent_members ?? []
  const memberGrowthData = stats?.member_growth ?? []
  const salesRevenueDataRaw = stats?.revenue_weekly ?? []

  const salesRevenueData = revenuePeriod === 'Monthly'
    ? (() => {
        const months = {}
        const now = new Date()
        for (let i = 5; i >= 0; i--) {
          const d = new Date(now.getFullYear(), now.getMonth() - i, 1)
          const key = d.toLocaleString('en-US', { month: 'short' })
          months[key] = 0
        }
        const currentMonth = now.toLocaleString('en-US', { month: 'short' })
        salesRevenueDataRaw.forEach(w => { months[currentMonth] = (months[currentMonth] || 0) + (w.revenue || 0) })
        return Object.entries(months).map(([month, revenue]) => ({ week: month, revenue }))
      })()
    : salesRevenueDataRaw

  return (
    <motion.div
      className="mgr-dashboard"
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.4 }}
    >
      {/* KPI Cards */}
      <div className="mgr-stats-grid">
        <div className="mgr-stat-card">
          <div className="mgr-stat-icon blue"><Users size={24} /></div>
          <div className="mgr-stat-content">
            <p className="mgr-stat-label">Total Members</p>
            <h3 className="mgr-stat-value">{totalMembers}</h3>
          </div>
        </div>

        <div className="mgr-stat-card">
          <div className="mgr-stat-icon blue"><UserCheck size={24} /></div>
          <div className="mgr-stat-content">
            <p className="mgr-stat-label">Active Members</p>
            <h3 className="mgr-stat-value">{activeMembers}</h3>
          </div>
        </div>

        <div className="mgr-stat-card">
          <div className="mgr-stat-icon green"><UserPlus size={24} /></div>
          <div className="mgr-stat-content">
            <p className="mgr-stat-label">New This Month</p>
            <h3 className="mgr-stat-value">{newThisMonth}</h3>
          </div>
        </div>

        <div className="mgr-stat-card">
          <div className="mgr-stat-icon purple"><DollarSign size={24} /></div>
          <div className="mgr-stat-content">
            <p className="mgr-stat-label">Monthly Revenue</p>
            <h3 className="mgr-stat-value">₱{monthlyRevenue.toLocaleString()}</h3>
          </div>
        </div>
      </div>

      {/* Charts Row */}
      <div className="mgr-charts-row">
        <div className="mgr-chart-card">
          <div className="mgr-chart-header">
            <div>
              <h3>Member Growth</h3>
              <p>Total members over the last 6 months</p>
            </div>
          </div>
          <div className="mgr-chart-content">
            {memberGrowthData.length > 0 ? (
              <ResponsiveContainer width="100%" height={220}>
                <AreaChart data={memberGrowthData}>
                  <defs>
                    <linearGradient id="mgrGrowthGrad" x1="0" y1="0" x2="0" y2="1">
                      <stop offset="5%" stopColor="#3b82f6" stopOpacity={0.3} />
                      <stop offset="95%" stopColor="#3b82f6" stopOpacity={0} />
                    </linearGradient>
                  </defs>
                  <CartesianGrid strokeDasharray="3 3" stroke={gridColor} vertical={false} />
                  <XAxis dataKey="month" stroke={axisColor} fontSize={12} axisLine={false} tickLine={false} />
                  <YAxis stroke={axisColor} fontSize={12} axisLine={false} tickLine={false} />
                  <Tooltip contentStyle={tooltipStyle} />
                  <Area type="monotone" dataKey="members" stroke="#3b82f6" strokeWidth={2} fill="url(#mgrGrowthGrad)" />
                </AreaChart>
              </ResponsiveContainer>
            ) : (
              <div className="mgr-empty-chart"><p className="mgr-no-data-text">No member data yet</p></div>
            )}
          </div>
        </div>

        <div className="mgr-chart-card">
          <div className="mgr-chart-header">
            <div>
              <h3>Sales Revenue</h3>
              <p>Revenue performance for the past 30 days</p>
            </div>
            <div className="mgr-chart-filter" style={{ position: 'relative', cursor: 'pointer' }} onClick={() => setShowRevenuePeriodDropdown(!showRevenuePeriodDropdown)}>
              <span>{revenuePeriod}</span><ChevronDown size={16} />
              {showRevenuePeriodDropdown && (
                <div className="chart-filter-dropdown" style={{ position: 'absolute', top: 'calc(100% + 4px)', right: 0, background: 'white', border: '1px solid #e5e7eb', borderRadius: '8px', boxShadow: '0 4px 16px rgba(0,0,0,0.12)', minWidth: '130px', maxHeight: '240px', overflowY: 'auto', zIndex: 100 }}>
                  {['Monthly', 'Weekly'].map(opt => (
                    <div key={opt} style={{ padding: '10px 14px', fontSize: '13px', color: revenuePeriod === opt ? '#2563eb' : '#374151', background: revenuePeriod === opt ? '#eff6ff' : 'transparent', cursor: 'pointer', fontWeight: revenuePeriod === opt ? 500 : 400 }} onClick={(e) => { e.stopPropagation(); setRevenuePeriod(opt); setShowRevenuePeriodDropdown(false) }}>
                      {opt}
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>
          <div className="mgr-chart-content">
            {salesRevenueData.length > 0 ? (
              <ResponsiveContainer width="100%" height={220}>
                <BarChart data={salesRevenueData} barSize={40}>
                  <CartesianGrid strokeDasharray="3 3" stroke={gridColor} vertical={false} />
                  <XAxis dataKey="week" stroke={axisColor} fontSize={11} axisLine={false} tickLine={false} />
                  <YAxis stroke={axisColor} fontSize={11} axisLine={false} tickLine={false} tickFormatter={(v) => v >= 1000 ? `₱${(v / 1000).toFixed(0)}k` : `₱${v}`} />
                  <Tooltip contentStyle={tooltipStyle} formatter={(value) => `₱${value.toLocaleString()}`} />
                  <Bar dataKey="revenue" fill="#3b82f6" radius={[4, 4, 0, 0]} />
                </BarChart>
              </ResponsiveContainer>
            ) : (
              <div className="mgr-empty-chart"><p className="mgr-no-data-text">No revenue data yet</p></div>
            )}
          </div>
        </div>
      </div>

      {/* Recent Registrations */}
      <div className="mgr-registrations-row">
        <div className="mgr-registrations-card">
          <div className="mgr-registrations-header">
            <div>
              <h3>Recent Registrations</h3>
              <p>Latest member registrations</p>
            </div>
            <button className="mgr-view-all-btn" onClick={() => navigate('/manager/members')}>View All</button>
          </div>
          <div className="mgr-registrations-list">
            {recentMembers.length > 0 ? recentMembers.map((member) => (
              <div key={member.id} className="mgr-member-row">
                <div className="mgr-member-info">
                  <div className="mgr-member-avatar">{getInitials(member.name)}</div>
                  <div className="mgr-member-details">
                    <span className="mgr-member-name">{member.name}</span>
                    <span className="mgr-member-email">{member.active_membership?.plan?.name ?? 'No Plan'}</span>
                  </div>
                </div>
                <span className="mgr-member-date">{formatDate(member.created_at)}</span>
              </div>
            )) : (
              <div className="mgr-empty-list"><p className="mgr-no-data-text">No recent registrations</p></div>
            )}
          </div>
        </div>

        <div className="mgr-registrations-card">
          <div className="mgr-registrations-header">
            <div>
              <h3>Expiring Soon</h3>
              <p>Memberships expiring within 30 days</p>
            </div>
          </div>
          <div className="mgr-registrations-list">
            <div className="mgr-empty-list"><p className="mgr-no-data-text">No expiring memberships</p></div>
          </div>
        </div>
      </div>

    </motion.div>
  )
}

export default ManagerDashboard
