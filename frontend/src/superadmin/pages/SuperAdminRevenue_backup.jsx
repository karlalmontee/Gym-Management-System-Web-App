import { useState, useEffect } from 'react'
import { motion } from 'framer-motion'
import { DollarSign, TrendingUp, Users, BarChart3, Activity, Building2 } from 'lucide-react'
import { AreaChart, Area, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, BarChart, Bar } from 'recharts'
import { useApiData } from '../../hooks/useApiData'
import superadminApi from '../../api/superadminApi'
import './SuperAdminRevenue.css'

const EMPTY_REVENUE_DATA = {
  total_revenue: 0,
  monthly_revenue: 0,
  revenue_growth: '0%',
  avg_per_company: 0,
  revenue_by_company: [],
  monthly_trend: [],
  total_payments: 0,
}

function SuperAdminRevenue() {
  const { data: revenueData, loading } = useApiData(superadminApi.getRevenue, EMPTY_REVENUE_DATA)

  // Dark mode detection for chart colors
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

  if (loading) {
    return (
      <motion.div className="sa-revenue-page" initial={{ opacity: 0 }} animate={{ opacity: 1 }}>
        <div className="sa-revenue-header">
          <div style={{ width: '60%', height: 28, background: '#e5e7eb', borderRadius: 6, marginBottom: 8 }} />
          <div style={{ width: '40%', height: 14, background: '#f3f4f6', borderRadius: 6 }} />
        </div>
        <div className="sa-revenue-stats-grid">
          {[1,2,3,4].map(i => (
            <div key={i} className="sa-revenue-stat-card" style={{ minHeight: 120 }}>
              <div style={{ width: '60%', height: 14, background: '#e5e7eb', borderRadius: 6, margin: '18px auto 8px' }} />
              <div style={{ width: '40%', height: 28, background: '#e5e7eb', borderRadius: 6, margin: '0 auto' }} />
            </div>
          ))}
        </div>
      </motion.div>
    )
  }

  return (
    <motion.div 
      className="sa-revenue-page"
      initial={{ opacity: 0, y: 20 }} 
      animate={{ opacity: 1, y: 0 }} 
      transition={{ duration: 0.4 }}
    >
      {/* Revenue Header */}
      <div className="sa-revenue-header">
        <h2>Revenue</h2>
      </div>

      {/* Stats Cards */}
      <div className="sa-revenue-stats-grid">
        <div className="sa-revenue-stat-card">
          <div className="sa-revenue-stat-icon blue">
            <DollarSign size={22} />
          </div>
          <div className="sa-revenue-stat-content">
            <p className="sa-revenue-stat-label">Total Revenue</p>
            <h3 className="sa-revenue-stat-value">₱{revenueData.total_revenue.toLocaleString('en-PH', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}</h3>
            <div className={`sa-revenue-stat-change ${parseFloat(revenueData.revenue_growth) >= 0 ? 'positive' : 'negative'}`}>
              {parseFloat(revenueData.revenue_growth) >= 0 ? '↑' : '↓'} {Math.abs(parseFloat(revenueData.revenue_growth))}% from last month
            </div>
          </div>
        </div>

        <div className="sa-revenue-stat-card">
          <div className="sa-revenue-stat-icon green">
            <Activity size={22} />
          </div>
          <div className="sa-revenue-stat-content">
            <p className="sa-revenue-stat-label">Monthly Revenue</p>
            <h3 className="sa-revenue-stat-value">₱{revenueData.monthly_revenue.toLocaleString('en-PH', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}</h3>
            <div className="sa-revenue-stat-change positive">↑ 12% from last month</div>
          </div>
        </div>

        <div className="sa-revenue-stat-card">
          <div className="sa-revenue-stat-icon purple">
            <Building2 size={22} />
          </div>
          <div className="sa-revenue-stat-content">
            <p className="sa-revenue-stat-label">Average Revenue/Company</p>
            <h3 className="sa-revenue-stat-value">₱{revenueData.avg_per_company.toLocaleString('en-PH', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}</h3>
            <div className="sa-revenue-stat-change positive">↑ 17% from last month</div>
          </div>
        </div>

        <div className="sa-revenue-stat-card">
          <div className="sa-revenue-stat-icon orange">
            <BarChart3 size={22} />
          </div>
          <div className="sa-revenue-stat-content">
            <p className="sa-revenue-stat-label">Total Payments</p>
            <h3 className="sa-revenue-stat-value">{revenueData.total_payments}</h3>
            <div className="sa-revenue-stat-change positive">↑ 8% from last month</div>
          </div>
        </div>
      </div>

      {/* Charts Section - Side by Side */}
      <div className="sa-revenue-charts-row">
        {/* Revenue Overview Chart */}
        <div className="sa-revenue-overview-section">
          <div className="sa-revenue-chart-card">
            <div className="sa-chart-header">
              <div>
                <h4>Revenue Overview</h4>
                <p>Monthly revenue across all companies</p>
              </div>
              <div className="sa-chart-tabs">
                <button className="sa-tab">Daily</button>
                <button className="sa-tab">Weekly</button>
                <button className="sa-tab active">Monthly</button>
              </div>
            </div>
            <div className="sa-chart-content">
              <ResponsiveContainer width="100%" height={300}>
                <AreaChart data={revenueData.monthly_trend}>
                  <defs>
                    <linearGradient id="saRevenueGradient" x1="0" y1="0" x2="0" y2="1">
                      <stop offset="5%" stopColor="#3b82f6" stopOpacity={0.3}/>
                      <stop offset="95%" stopColor="#3b82f6" stopOpacity={0}/>
                    </linearGradient>
                  </defs>
                  <CartesianGrid strokeDasharray="3 3" stroke={gridColor} vertical={false} />
                  <XAxis dataKey="month" stroke={axisColor} fontSize={12} axisLine={false} tickLine={false} />
                  <YAxis stroke={axisColor} fontSize={12} axisLine={false} tickLine={false} tickFormatter={(v) => v >= 1000 ? `₱${(v / 1000).toFixed(0)}k` : `₱${v}`} />
                  <Tooltip contentStyle={tooltipStyle} formatter={(value) => `₱${value.toLocaleString('en-PH', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`} />
                  <Area type="monotone" dataKey="revenue" stroke="#3b82f6" strokeWidth={2} fill="url(#saRevenueGradient)" />
                </AreaChart>
              </ResponsiveContainer>
            </div>
          </div>
        </div>

        {/* Revenue by Branch Section */}
        <div className="sa-revenue-branch-section">
          <h3 className="sa-section-title">Revenue by Branch</h3>
          <div className="sa-branch-chart-card">
            <div className="sa-chart-content">
              <ResponsiveContainer width="100%" height={250}>
                <BarChart data={revenueData.revenue_by_company.slice(0, 3)} barSize={60}>
                  <CartesianGrid strokeDasharray="3 3" stroke={gridColor} vertical={false} />
                  <XAxis dataKey="name" stroke={axisColor} fontSize={12} axisLine={false} tickLine={false} />
                  <YAxis stroke={axisColor} fontSize={12} axisLine={false} tickLine={false} tickFormatter={(v) => v >= 1000 ? `₱${(v / 1000).toFixed(0)}k` : `₱${v}`} />
                  <Tooltip contentStyle={tooltipStyle} formatter={(value) => `₱${value.toLocaleString('en-PH', { minimumFractionDigits: 2, maximumFractionDigits: 2 })`} />
                  <Bar dataKey="revenue" fill="#3b82f6" radius={[4, 4, 0, 0]} />
                </BarChart>
              </ResponsiveContainer>
            </div>
            <button className="sa-view-all-btn">View All Branches</button>
          </div>
        </div>
      </div>

      {/* Recent Transactions Section */}
      <div className="sa-recent-transactions-section">
        <h3 className="sa-section-title">Recent Transactions</h3>
        <div className="sa-transactions-card">
          <div className="sa-table-wrapper">
            <table className="sa-table">
              <thead>
                <tr>
                  <th>Member</th>
                  <th>Branch</th>
                  <th>Payment Type</th>
                  <th>Amount</th>
                  <th>Date</th>
                  <th>Status</th>
                </tr>
              </thead>
              <tbody>
                {revenueData.recent_transactions?.slice(0, 5).map((transaction, index) => (
                  <tr key={transaction.id || index}>
                    <td>{transaction.member}</td>
                    <td>{transaction.branch}</td>
                    <td>{transaction.payment_type}</td>
                    <td>₱{transaction.amount.toLocaleString('en-PH', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}</td>
                    <td>{transaction.date}</td>
                    <td>
                      <span className={'sa-status-badge ' + (transaction.status?.toLowerCase() || '')}>
                        {transaction.status}
                      </span>
                    </td>
                  </tr>
                ))}
                {(!revenueData.recent_transactions || revenueData.recent_transactions.length === 0) && (
                  <tr>
                    <td colSpan="6" style={{ textAlign: 'center', padding: '20px', color: '#6b7280' }}>
                      No recent transactions available
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>
        </div>
      </div>
    </motion.div>
  )
}

export default SuperAdminRevenue
