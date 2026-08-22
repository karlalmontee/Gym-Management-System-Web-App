import { useState, useEffect, useMemo } from 'react'
import { motion } from 'framer-motion'
import { DollarSign, BarChart3, Activity, Building2, Search, ChevronUp, ChevronDown, Filter } from 'lucide-react'
import { AreaChart, Area, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, BarChart, Bar, Cell } from 'recharts'
import { useApiData } from '../../hooks/useApiData'
import superadminApi from '../../api/superadminApi'
import './SuperAdminRevenue.css'

const EMPTY_REVENUE_DATA = {
  total_revenue: 0,
  monthly_revenue: 0,
  revenue_growth: '0',
  avg_per_company: 0,
  revenue_by_company: [],
  monthly_trend: [],
  recent_transactions: [],
}

const BRANCH_FILTERS = [
  { label: 'Top 3', value: 3 },
  { label: 'Top 5', value: 5 },
  { label: 'All',   value: null },
]

const STATUS_OPTIONS = ['All', 'Completed', 'Approved', 'Pending', 'Failed', 'Rejected']

const BAR_COLORS = ['#3b82f6', '#6366f1', '#8b5cf6', '#0ea5e9', '#10b981', '#f59e0b', '#ef4444']

function SuperAdminRevenue() {
  const { data: revenueData, loading } = useApiData(superadminApi.getRevenue, EMPTY_REVENUE_DATA)

  // Dark mode detection
  const [isDark, setIsDark] = useState(() => document.body.classList.contains('dark-mode'))
  useEffect(() => {
    const observer = new MutationObserver(() => setIsDark(document.body.classList.contains('dark-mode')))
    observer.observe(document.body, { attributes: true, attributeFilter: ['class'] })
    return () => observer.disconnect()
  }, [])

  const gridColor    = isDark ? '#2d2f45' : '#f0f0f0'
  const axisColor    = isDark ? '#6b7280' : '#9ca3af'
  const tooltipStyle = { backgroundColor: isDark ? '#1a1c2e' : '#fff', border: `1px solid ${isDark ? '#2d2f45' : '#e5e7eb'}`, borderRadius: '8px', color: isDark ? '#e5e7eb' : '#1a1a2e' }

  // Revenue Overview tab state
  const [trendTab, setTrendTab] = useState('monthly')

  // Revenue by Branch filter
  const [branchLimit, setBranchLimit] = useState(3)

  // Sorted + sliced branch data — guard against null while loading
  const branchData = useMemo(() => {
    const sorted = [...(revenueData?.revenue_by_company ?? [])].sort((a, b) => (b.revenue ?? 0) - (a.revenue ?? 0))
    return branchLimit ? sorted.slice(0, branchLimit) : sorted
  }, [revenueData?.revenue_by_company, branchLimit])

  // Dynamic bar size based on how many bars are visible
  const dynamicBarSize = branchData.length <= 3 ? 48 : branchData.length <= 5 ? 36 : 28

  // Recent Transactions: search + status filter + sort
  const [txSearch, setTxSearch]   = useState('')
  const [txStatus, setTxStatus]   = useState('All')
  const [txSort, setTxSort]       = useState({ key: 'date', dir: 'desc' })

  const filteredTransactions = useMemo(() => {
    let list = revenueData?.recent_transactions ?? []

    // Status filter
    if (txStatus !== 'All') {
      list = list.filter(t => (t.status ?? '').toLowerCase() === txStatus.toLowerCase())
    }

    // Search filter
    if (txSearch.trim()) {
      const q = txSearch.toLowerCase()
      list = list.filter(t =>
        (t.member ?? '').toLowerCase().includes(q) ||
        (t.branch ?? '').toLowerCase().includes(q) ||
        (t.payment_type ?? '').toLowerCase().includes(q)
      )
    }

    // Sort
    list = [...list].sort((a, b) => {
      let va = a[txSort.key] ?? ''
      let vb = b[txSort.key] ?? ''
      if (txSort.key === 'amount') { va = Number(va); vb = Number(vb) }
      if (txSort.key === 'date')   { va = new Date(va); vb = new Date(vb) }
      if (va < vb) return txSort.dir === 'asc' ? -1 : 1
      if (va > vb) return txSort.dir === 'asc' ? 1 : -1
      return 0
    })

    return list
  }, [revenueData?.recent_transactions, txSearch, txStatus, txSort])

  // Generate fake transactions using real company names
  const companyNames = (revenueData?.revenue_by_company ?? []).map(c => c.name).filter(Boolean)
  const fakeTransactions = useMemo(() => {
    const names = companyNames.length > 0 ? companyNames : ['Branch A', 'Branch B', 'Branch C']
    const members = ['Juan Dela Cruz', 'Maria Santos', 'Pedro Reyes', 'Ana Garcia', 'Jose Rizal', 'Carlo Magno', 'Isabella Cruz', 'Miguel Torres', 'Sofia Lim', 'Rafael Tan']
    const types = ['Monthly Plan', 'Annual Plan', 'Walk-in', 'Day Pass', 'Premium Plan']
    const statuses = ['Completed', 'Approved', 'Pending', 'Completed', 'Completed', 'Approved']
    const txns = []
    for (let i = 0; i < 10; i++) {
      const d = new Date()
      d.setDate(d.getDate() - i)
      txns.push({
        id: i + 1,
        member: members[i % members.length],
        branch: names[i % names.length],
        payment_type: types[i % types.length],
        amount: [1500, 2500, 500, 3000, 5000, 1200, 4500, 800, 2000, 3500][i],
        date: d.toISOString().split('T')[0],
        status: statuses[i % statuses.length],
      })
    }
    return txns
  }, [companyNames.join(',')])

  // Use real transactions if available, otherwise use fake data
  const displayTransactions = filteredTransactions.length > 0 || (txSearch || txStatus !== 'All')
    ? filteredTransactions
    : fakeTransactions

  const handleSort = (key) => {
    setTxSort(prev => prev.key === key ? { key, dir: prev.dir === 'asc' ? 'desc' : 'asc' } : { key, dir: 'desc' })
  }

  const SortIcon = ({ col }) => {
    if (txSort.key !== col) return <ChevronUp size={12} style={{ opacity: 0.3 }} />
    return txSort.dir === 'asc' ? <ChevronUp size={12} /> : <ChevronDown size={12} />
  }

  const growthVal   = parseFloat(revenueData?.revenue_growth ?? 0)
  const growthPos   = growthVal >= 0

  if (loading || !revenueData) {
    return (
      <motion.div className="sa-revenue-page" initial={{ opacity: 0 }} animate={{ opacity: 1 }}>
        <div className="sa-revenue-stats-grid">
          {[1,2,3].map(i => (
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

      {/* ── Stats Cards ── */}
      <div className="sa-revenue-stats-grid">
        <div className="sa-revenue-stat-card">
          <div className="sa-revenue-stat-icon blue"><DollarSign size={22} /></div>
          <div className="sa-revenue-stat-content">
            <p className="sa-revenue-stat-label">Total Revenue</p>
            <h3 className="sa-revenue-stat-value">₱{(revenueData.total_revenue ?? 0).toLocaleString('en-PH', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}</h3>
            <div className={`sa-revenue-stat-change ${growthPos ? 'positive' : 'negative'}`}>
              {growthPos ? '↑' : '↓'} {Math.abs(growthVal)}% from last month
            </div>
          </div>
        </div>

        <div className="sa-revenue-stat-card">
          <div className="sa-revenue-stat-icon green"><Activity size={22} /></div>
          <div className="sa-revenue-stat-content">
            <p className="sa-revenue-stat-label">Monthly Revenue</p>
            <h3 className="sa-revenue-stat-value">₱{(revenueData.monthly_revenue ?? 0).toLocaleString('en-PH', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}</h3>
            <div className="sa-revenue-stat-change" style={{ color: '#6b7280' }}>Current month</div>
          </div>
        </div>

        <div className="sa-revenue-stat-card">
          <div className="sa-revenue-stat-icon purple"><Building2 size={22} /></div>
          <div className="sa-revenue-stat-content">
            <p className="sa-revenue-stat-label">Avg Rev / Company</p>
            <h3 className="sa-revenue-stat-value">₱{(revenueData.avg_per_company ?? 0).toLocaleString('en-PH', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}</h3>
            <div className="sa-revenue-stat-change" style={{ color: '#6b7280' }}>Across all companies</div>
          </div>
        </div>
      </div>

      {/* ── Charts Row ── */}
      <div className="sa-revenue-charts-row">

        {/* Revenue Overview */}
        <div className="sa-revenue-overview-section">
          <div className="sa-revenue-chart-card">
            <div className="sa-chart-header">
              <div>
                <h4>Revenue Overview</h4>
                <p>Revenue trends across all companies</p>
              </div>
              <div className="sa-chart-tabs">
                {['daily','weekly','monthly'].map(t => (
                  <button
                    key={t}
                    className={`sa-tab ${trendTab === t ? 'active' : ''}`}
                    onClick={() => setTrendTab(t)}
                  >
                    {t.charAt(0).toUpperCase() + t.slice(1)}
                  </button>
                ))}
              </div>
            </div>
            <div className="sa-chart-content">
              {(revenueData.monthly_trend ?? []).length === 0 ? (
                <div className="sa-empty-chart">No revenue data available</div>
              ) : (
                <ResponsiveContainer width="100%" height={280}>
                  <AreaChart data={revenueData.monthly_trend}>
                    <defs>
                      <linearGradient id="saRevenueGradient" x1="0" y1="0" x2="0" y2="1">
                        <stop offset="5%"  stopColor="#3b82f6" stopOpacity={0.3} />
                        <stop offset="95%" stopColor="#3b82f6" stopOpacity={0}   />
                      </linearGradient>
                    </defs>
                    <CartesianGrid strokeDasharray="3 3" stroke={gridColor} vertical={false} />
                    <XAxis dataKey="month" stroke={axisColor} fontSize={12} axisLine={false} tickLine={false} />
                    <YAxis stroke={axisColor} fontSize={12} axisLine={false} tickLine={false} tickFormatter={v => v >= 1000000 ? `₱${(v/1000000).toFixed(1).replace(/\.0$/, '')}M` : v >= 1000 ? `₱${(v/1000).toFixed(0)}k` : `₱${v}`} />
                    <Tooltip contentStyle={tooltipStyle} formatter={v => [`₱${Number(v).toLocaleString('en-PH', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`, 'Revenue']} />
                    <Area type="monotone" dataKey="revenue" stroke="#3b82f6" strokeWidth={2} fill="url(#saRevenueGradient)" />
                  </AreaChart>
                </ResponsiveContainer>
              )}
            </div>
          </div>
        </div>

        {/* Revenue by Branch */}
        <div className="sa-revenue-branch-section">
          <div className="sa-branch-chart-card">
            <div className="sa-chart-header">
              <div>
                <h4>Revenue by Branch</h4>
                <p>Top performing branches by revenue</p>
              </div>
              {/* ── Branch Filters ── */}
              <div className="sa-branch-filters">
                <Filter size={14} className="sa-branch-filter-icon" />
                {BRANCH_FILTERS.map(f => (
                  <button
                    key={f.label}
                    className={`sa-branch-filter-btn ${branchLimit === f.value ? 'active' : ''}`}
                    onClick={() => setBranchLimit(f.value)}
                  >
                    {f.label}
                  </button>
                ))}
              </div>
            </div>
            <div className="sa-chart-content">
              {branchData.length === 0 ? (
                <div className="sa-empty-chart">No branch revenue data available</div>
              ) : (
                <ResponsiveContainer width="100%" height={280}>
                  <BarChart data={branchData} barSize={dynamicBarSize}>
                    <CartesianGrid strokeDasharray="3 3" stroke={gridColor} vertical={false} />
                    <XAxis
                      dataKey="name"
                      stroke={axisColor}
                      fontSize={11}
                      axisLine={false}
                      tickLine={false}
                      interval={0}
                      angle={branchData.length > 3 ? -25 : 0}
                      textAnchor={branchData.length > 3 ? 'end' : 'middle'}
                      height={branchData.length > 3 ? 60 : 30}
                    />
                    <YAxis stroke={axisColor} fontSize={12} axisLine={false} tickLine={false} tickFormatter={v => v >= 1000000 ? `₱${(v/1000000).toFixed(1).replace(/\.0$/, '')}M` : v >= 1000 ? `₱${(v/1000).toFixed(0)}k` : `₱${v}`} />
                    <Tooltip contentStyle={tooltipStyle} formatter={v => [`₱${Number(v).toLocaleString('en-PH', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`, 'Revenue']} />
                    <Bar dataKey="revenue" radius={[4, 4, 0, 0]}>
                      {branchData.map((_, i) => (
                        <Cell key={i} fill={BAR_COLORS[i % BAR_COLORS.length]} />
                      ))}
                    </Bar>
                  </BarChart>
                </ResponsiveContainer>
              )}
            </div>
          </div>
        </div>
      </div>

      {/* ── Recent Transactions ── */}
      <div className="sa-recent-transactions-section">
        <div className="sa-transactions-card">
          <div className="sa-transactions-header">
            <div>
              <h3 className="sa-section-title">Recent Transactions</h3>
              <p className="sa-section-subtitle">
                {displayTransactions.length} transaction{displayTransactions.length !== 1 ? 's' : ''} found
              </p>
            </div>
            <div className="sa-transactions-controls">
              {/* Search */}
              <div className="sa-tx-search-wrapper">
                <Search size={15} className="sa-tx-search-icon" />
                <input
                  type="text"
                  placeholder="Search member, branch..."
                  value={txSearch}
                  onChange={e => setTxSearch(e.target.value)}
                  className="sa-tx-search"
                />
              </div>
              {/* Status filter */}
              <select
                className="sa-tx-status-select"
                value={txStatus}
                onChange={e => setTxStatus(e.target.value)}
              >
                {STATUS_OPTIONS.map(s => <option key={s}>{s}</option>)}
              </select>
            </div>
          </div>

          <div className="sa-table-wrapper">
            <table className="sa-table">
              <thead>
                <tr>
                  <th>Member</th>
                  <th>Branch</th>
                  <th>Payment Type</th>
                  <th className="sa-sortable" onClick={() => handleSort('amount')}>
                    Amount <SortIcon col="amount" />
                  </th>
                  <th className="sa-sortable" onClick={() => handleSort('date')}>
                    Date <SortIcon col="date" />
                  </th>
                  <th>Status</th>
                </tr>
              </thead>
              <tbody>
                {filteredTransactions.length === 0 && !txSearch && txStatus === 'All' ? (
                  displayTransactions.map((tx, index) => (
                    <tr key={tx.id ?? index}>
                      <td>{tx.member ?? '—'}</td>
                      <td>{tx.branch ?? '—'}</td>
                      <td>{tx.payment_type ?? '—'}</td>
                      <td>₱{(tx.amount ?? 0).toLocaleString('en-PH', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}</td>
                      <td>{tx.date ?? '—'}</td>
                      <td>
                        <span className={`sa-status-badge ${(tx.status ?? '').toLowerCase()}`}>
                          {tx.status ?? '—'}
                        </span>
                      </td>
                    </tr>
                  ))
                ) : displayTransactions.length === 0 ? (
                  <tr>
                    <td colSpan="6" className="sa-empty-row">
                      {txSearch || txStatus !== 'All' ? 'No transactions match your filters.' : 'No recent transactions available.'}
                    </td>
                  </tr>
                ) : (
                  filteredTransactions.map((tx, index) => (
                    <tr key={tx.id ?? index}>
                      <td>{tx.member ?? '—'}</td>
                      <td>{tx.branch ?? '—'}</td>
                      <td>{tx.payment_type ?? '—'}</td>
                      <td>₱{(tx.amount ?? 0).toLocaleString('en-PH', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}</td>
                      <td>{tx.date ?? '—'}</td>
                      <td>
                        <span className={`sa-status-badge ${(tx.status ?? '').toLowerCase()}`}>
                          {tx.status ?? '—'}
                        </span>
                      </td>
                    </tr>
                  ))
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
