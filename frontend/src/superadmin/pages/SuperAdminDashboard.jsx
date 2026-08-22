import { useState, useEffect } from 'react'
import { Building2, Activity, DollarSign, Plus, Eye, BarChart3, FileText, Users, ChevronDown, Calendar } from 'lucide-react'
import { motion } from 'framer-motion'
import { useNavigate } from 'react-router-dom'
import { AreaChart, Area, LineChart, Line, BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer } from 'recharts'
import { useAuth } from '../../context/AuthContext'
import { useApiData } from '../../hooks/useApiData'
import superadminApi from '../../api/superadminApi'
import './SuperAdminDashboard.css'

const EMPTY_STATS = {
  total_companies: 0,
  active_companies: 0,
  new_companies: 0,
  total_revenue: 0,
  total_members: 0,
  company_growth: [],
  revenue_overview: [],
  top_companies: [],
  recent_activity: [],
}

function SuperAdminDashboard() {
  const navigate = useNavigate()
  const { user } = useAuth()
  const { data: stats, loading } = useApiData(superadminApi.getDashboard, EMPTY_STATS)

  // Dark mode detection for chart colors
  const [isDark, setIsDark] = useState(() => document.body.classList.contains('dark-mode'))
  const currentYear = new Date().getFullYear()
  const [selectedYear, setSelectedYear] = useState(currentYear)
  const [showYearDropdown, setShowYearDropdown] = useState(false)
  const yearOptions = Array.from({ length: currentYear - 2019 }, (_, i) => currentYear - i)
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

  if (loading) {
    return (
      <motion.div className="sa-dashboard" initial={{ opacity: 0 }} animate={{ opacity: 1 }}>
        <div className="sa-welcome-section">
          <div style={{ width: '60%', height: 28, background: '#e5e7eb', borderRadius: 6, marginBottom: 8 }} />
          <div style={{ width: '40%', height: 14, background: '#f3f4f6', borderRadius: 6 }} />
        </div>
        <div className="sa-stats-grid">
          {[1,2,3,4].map(i => (
            <div key={i} className="sa-stat-card" style={{ minHeight: 90 }}>
              <div style={{ width: '60%', height: 14, background: '#e5e7eb', borderRadius: 6, margin: '18px auto 8px' }} />
              <div style={{ width: '40%', height: 28, background: '#e5e7eb', borderRadius: 6, margin: '0 auto' }} />
            </div>
          ))}
        </div>
      </motion.div>
    )
  }

  const totalCompanies = stats?.total_companies ?? 0
  const activeCompanies = stats?.active_companies ?? 0
  const newCompanies = stats?.new_companies ?? 0
  const totalRevenue = stats?.total_revenue ?? 0
  const totalMembers = stats?.total_members ?? 0
  const companyGrowthRaw = stats?.company_growth ?? []
  const revenueOverviewRaw = stats?.revenue_overview ?? []
  const topCompanies = stats?.top_companies ?? []
  const recentActivity = stats?.recent_activity ?? []

  // Filter chart data by selected year
  const companyGrowth = companyGrowthRaw.filter(d => {
    if (!d.month) return false
    return d.month.includes(String(selectedYear))
  })
  const revenueOverview = revenueOverviewRaw.filter(d => {
    if (!d.month) return false
    return d.month.includes(String(selectedYear))
  })

  // Calculate mTrack total earnings across all companies
  const currentMonthRevenue = revenueOverview.length > 0 
    ? revenueOverview[revenueOverview.length - 1]?.revenue || 0
    : 0
  const previousMonthRevenue = revenueOverview.length > 1
    ? revenueOverview[revenueOverview.length - 2]?.revenue || 0
    : 0
  const revenueGrowth = previousMonthRevenue > 0
    ? ((currentMonthRevenue - previousMonthRevenue) / previousMonthRevenue * 100).toFixed(1)
    : '0'
  
  // Calculate average revenue per company
  const avgRevenuePerCompany = activeCompanies > 0
    ? totalRevenue / activeCompanies
    : 0

  // Calculate total payments (approved payments count)
  const totalPayments = topCompanies.reduce((sum, company) => sum + (company.members || 0), 0)

  const displayName = user?.name || ''

  return (
    <motion.div 
      className="sa-dashboard"
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.4 }}
    >
      {/* Welcome Section */}
      <div className="sa-welcome-section">
        <h2 className="sa-welcome-title">Welcome back, {displayName}!</h2>
        <p className="sa-welcome-subtitle">Here's an overview of your platform's key insights</p>
      </div>

      {/* Stats Cards */}
      <div className="sa-stats-grid">
        <div className="sa-stat-card">
          <div className="sa-stat-icon blue">
            <Building2 size={22} />
          </div>
          <div className="sa-stat-content">
            <p className="sa-stat-label">Total Companies</p>
            <h3 className="sa-stat-value">{totalCompanies}</h3>
          </div>
        </div>

        <div className="sa-stat-card">
          <div className="sa-stat-icon green">
            <Activity size={22} />
          </div>
          <div className="sa-stat-content">
            <p className="sa-stat-label">Active Companies</p>
            <h3 className="sa-stat-value">{activeCompanies}</h3>
          </div>
        </div>

        <div className="sa-stat-card">
          <div className="sa-stat-icon purple">
            <Building2 size={22} />
          </div>
          <div className="sa-stat-content">
            <p className="sa-stat-label">New Companies</p>
            <h3 className="sa-stat-value">{newCompanies}</h3>
          </div>
        </div>

        <div className="sa-stat-card">
          <div className="sa-stat-icon orange">
            <DollarSign size={22} />
          </div>
          <div className="sa-stat-content">
            <p className="sa-stat-label">Total Revenue</p>
            <h3 className="sa-stat-value">₱{totalRevenue.toLocaleString('en-PH', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}</h3>
            <div className={`sa-stat-change ${parseFloat(revenueGrowth) >= 0 ? 'positive' : 'negative'}`}>
              {parseFloat(revenueGrowth) >= 0 ? '↑' : '↓'} {Math.abs(revenueGrowth)}% from last month
            </div>
          </div>
        </div>
      </div>

      {/* Quick Links */}
      <div className="sa-quick-links-section">
        <h3 className="sa-section-title">Quick Links</h3>
        <p className="sa-section-subtitle">Access key actions and sections quickly</p>
        <div className="sa-quick-links-grid">
          <button className="sa-quick-link-card" onClick={() => navigate('/superadmin/companies')}>
            <Plus size={20} />
            <span>Add Company</span>
          </button>
          <button className="sa-quick-link-card" onClick={() => navigate('/superadmin/companies')}>
            <Eye size={20} />
            <span>View Companies</span>
          </button>
          <button className="sa-quick-link-card" onClick={() => navigate('/superadmin/revenue')}>
            <BarChart3 size={20} />
            <span>View Revenue</span>
          </button>
          <button className="sa-quick-link-card" onClick={() => navigate('/superadmin/reports')}>
            <FileText size={20} />
            <span>View Reports</span>
          </button>
        </div>
      </div>

      {/* Main Analytics */}
      <div className="sa-analytics-section">
        <div className="sa-analytics-header">
          <div>
            <h3 className="sa-section-title">Main Analytics</h3>
            <p className="sa-section-subtitle">Overview of company growth and revenue trends</p>
          </div>
          <div className="sa-year-filter" onClick={() => setShowYearDropdown(!showYearDropdown)}>
            <Calendar size={15} />
            <span>{selectedYear}</span>
            <ChevronDown size={15} />
            {showYearDropdown && (
              <div className="sa-year-dropdown-menu">
                {yearOptions.map(y => (
                  <button
                    key={y}
                    className={y === selectedYear ? 'active' : ''}
                    onClick={(e) => { e.stopPropagation(); setSelectedYear(y); setShowYearDropdown(false) }}
                  >
                    {y}
                  </button>
                ))}
              </div>
            )}
          </div>
        </div>
        <div className="sa-charts-row">
          {/* Company Growth — Premium Line Chart */}
          <div className="sa-chart-card">
            <div className="sa-chart-header">
              <div>
                <h4>Company Growth</h4>
                <p>Monthly growth of registered companies</p>
              </div>
            </div>
            <div className="sa-chart-metrics">
              <span className="sa-chart-metric-badge">
                +{newCompanies} {newCompanies === 1 ? 'company' : 'companies'} this month
              </span>
              {companyGrowth.length >= 2 && (() => {
                const prev = companyGrowth[companyGrowth.length - 2]?.companies || 0
                const curr = companyGrowth[companyGrowth.length - 1]?.companies || 0
                const pct = prev > 0 ? Math.round(((curr - prev) / prev) * 100) : (curr > 0 ? 100 : 0)
                return (
                  <span className={`sa-chart-metric-change ${pct >= 0 ? 'positive' : 'negative'}`}>
                    {pct >= 0 ? '↑' : '↓'} {Math.abs(pct)}% from previous month
                  </span>
                )
              })()}
            </div>
            <div className="sa-chart-content">
              <ResponsiveContainer width="100%" height={220}>
                <AreaChart data={companyGrowth} margin={{ top: 8, right: 8, left: -10, bottom: 0 }}>
                  <defs>
                    <linearGradient id="saCompanyGrad" x1="0" y1="0" x2="0" y2="1">
                      <stop offset="0%" stopColor="#3b82f6" stopOpacity={0.12}/>
                      <stop offset="100%" stopColor="#3b82f6" stopOpacity={0.01}/>
                    </linearGradient>
                  </defs>
                  <CartesianGrid strokeDasharray="3 3" stroke={gridColor} vertical={false} />
                  <XAxis dataKey="month" stroke={axisColor} fontSize={11} axisLine={false} tickLine={false} tickFormatter={(v) => v ? v.split(' ')[0] : ''} />
                  <YAxis stroke={axisColor} fontSize={11} axisLine={false} tickLine={false} allowDecimals={false} width={35} />
                  <Tooltip
                    contentStyle={{ ...tooltipStyle, padding: '10px 14px', fontSize: '13px' }}
                    labelFormatter={(v) => v}
                    formatter={(value) => [value, 'Total Companies']}
                    cursor={{ stroke: '#3b82f6', strokeWidth: 1, strokeDasharray: '4 4' }}
                  />
                  <Area type="linear" dataKey="companies" stroke="#3b82f6" strokeWidth={2} fill="url(#saCompanyGrad)" dot={{ r: 3.5, fill: '#3b82f6', strokeWidth: 2, stroke: '#fff' }} activeDot={{ r: 5.5, fill: '#3b82f6', strokeWidth: 2, stroke: '#fff' }} />
                </AreaChart>
              </ResponsiveContainer>
            </div>
          </div>

          {/* Revenue Trend — Premium Gradient Area Chart */}
          <div className="sa-chart-card">
            <div className="sa-chart-header">
              <div>
                <h4>Revenue Trend</h4>
                <p>Monthly total revenue across all companies</p>
              </div>
            </div>
            <div className="sa-chart-metrics">
              <span className="sa-chart-metric-badge">
                ₱{totalRevenue >= 1000000 ? `${(totalRevenue / 1000000).toFixed(1)}M` : totalRevenue >= 1000 ? `${(totalRevenue / 1000).toFixed(0)}K` : totalRevenue.toLocaleString('en-PH', { minimumFractionDigits: 2 })} total revenue
              </span>
              <span className={`sa-chart-metric-change ${parseFloat(revenueGrowth) >= 0 ? 'positive' : 'negative'}`}>
                {parseFloat(revenueGrowth) >= 0 ? '↑' : '↓'} {Math.abs(parseFloat(revenueGrowth))}% from previous month
              </span>
            </div>
            <div className="sa-chart-content">
              <ResponsiveContainer width="100%" height={220}>
                <AreaChart data={revenueOverview} margin={{ top: 8, right: 8, left: -10, bottom: 0 }}>
                  <defs>
                    <linearGradient id="saRevenueGrad" x1="0" y1="0" x2="0" y2="1">
                      <stop offset="0%" stopColor="#2563eb" stopOpacity={0.28}/>
                      <stop offset="40%" stopColor="#3b82f6" stopOpacity={0.12}/>
                      <stop offset="100%" stopColor="#60a5fa" stopOpacity={0.02}/>
                    </linearGradient>
                  </defs>
                  <CartesianGrid strokeDasharray="3 3" stroke={gridColor} vertical={false} />
                  <XAxis dataKey="month" stroke={axisColor} fontSize={11} axisLine={false} tickLine={false} tickFormatter={(v) => v ? v.split(' ')[0] : ''} />
                  <YAxis stroke={axisColor} fontSize={11} axisLine={false} tickLine={false} width={50} tickFormatter={(v) => {
                    if (v >= 1000000) return `₱${(v / 1000000).toFixed(0)}M`
                    if (v >= 1000) return `₱${(v / 1000).toFixed(0)}K`
                    return `₱${v}`
                  }} />
                  <Tooltip
                    contentStyle={{ ...tooltipStyle, padding: '10px 14px', fontSize: '13px' }}
                    labelFormatter={(v) => v}
                    formatter={(value) => [`₱${Number(value).toLocaleString('en-PH', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`, 'Revenue']}
                    cursor={{ stroke: '#2563eb', strokeWidth: 1, strokeDasharray: '4 4' }}
                  />
                  <Area type="monotone" dataKey="revenue" stroke="#2563eb" strokeWidth={2.5} fill="url(#saRevenueGrad)" dot={{ r: 3.5, fill: '#2563eb', strokeWidth: 2, stroke: '#fff' }} activeDot={{ r: 5.5, fill: '#2563eb', strokeWidth: 2, stroke: '#fff' }} />
                </AreaChart>
              </ResponsiveContainer>
            </div>
          </div>
        </div>
      </div>

      {/* Performance Section */}
      <div className="sa-performance-section">
        <h3 className="sa-section-title">Performance Section</h3>
        <p className="sa-section-subtitle">Highlights top-performing companies and recent activity</p>

        {/* Top Companies Table */}
        <div className="sa-top-companies-card">
          <div className="sa-card-header">
            <h4>Top Companies</h4>
            <p>Best-performing companies based on revenue</p>
          </div>
          <div className="sa-table-wrapper">
            <table className="sa-table">
              <thead>
                <tr>
                  <th>Company</th>
                  <th>Location</th>
                  <th>Revenue</th>
                  <th>Members</th>
                  <th>Growth</th>
                  <th>Status</th>
                </tr>
              </thead>
              <tbody>
                {topCompanies.map((company) => (
                  <tr key={company.id}>
                    <td>
                      <div className="sa-company-cell">
                        <div className="sa-company-avatar">
                          {company.name?.charAt(0) ?? '?'}
                        </div>
                        <span>{company.name ?? '—'}</span>
                      </div>
                    </td>
                    <td>{company.location ?? '—'}</td>
                    <td>₱{(company.revenue ?? 0).toLocaleString('en-PH', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}</td>
                    <td>{company.members ?? 0}</td>
                    <td className="sa-growth-cell">
                      <span className={`sa-growth ${String(company.growth ?? '').startsWith('+') ? 'positive' : 'negative'}`}>
                        {company.growth ?? '—'}
                      </span>
                    </td>
                    <td>
                      <span className={`sa-status-badge ${(company.status ?? '').toLowerCase()}`}>
                        {company.status ?? '—'}
                      </span>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>

        {/* Recent Activity */}
        <div className="sa-recent-activity-card">
          <div className="sa-card-header">
            <h4>Recent Activity</h4>
            <p>Latest system actions and updates across all companies</p>
          </div>
          <div className="sa-activity-list">
            {recentActivity.map((activity) => (
              <div key={activity.id} className="sa-activity-item">
                <div className="sa-activity-dot"></div>
                <span className="sa-activity-message">{activity.message}</span>
                <span className="sa-activity-time">{activity.time}</span>
                <span className="sa-activity-date">{activity.date}</span>
              </div>
            ))}
          </div>
        </div>
      </div>
    </motion.div>
  )
}

export default SuperAdminDashboard
