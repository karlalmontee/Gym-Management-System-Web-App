import { useState } from 'react'
import { ChevronDown, Calendar, TrendingUp, DollarSign } from 'lucide-react'
import { motion } from 'framer-motion'
import { useApiData } from '../../hooks/useApiData'
import adminApi from '../../api/adminApi'
import './AdminReports.css'

const EMPTY_REPORT = { total_revenue: 0, monthly_revenue: 0, today_attendance: 0, monthly_attendance: 0, transactions: [] }

function AdminReports() {
  const [activeTab, setActiveTab] = useState('Sales Analytics')
  const { data: report, loading } = useApiData(adminApi.getReports, EMPTY_REPORT)
  const [dateRange, setDateRange] = useState('Last 30 days')
  const [showDateDropdown, setShowDateDropdown] = useState(false)
  const dateOptions = ['Last 5 days', 'Last 10 days', 'Last 30 days']
  const totalRevenue = report?.total_revenue ?? report?.sales_stats?.gross_revenue ?? 0
  const monthlyRevenue = report?.monthly_revenue ?? report?.sales_stats?.monthly_revenue ?? 0
  const transactionsList = report?.transactions ?? []
  const transactionsCount = transactionsList.length
  const todayAttendance = report?.today_attendance ?? 0
  const monthlyAttendance = report?.monthly_attendance ?? 0

  const formatCurrency = (amount) => `₱${Number(amount).toLocaleString('en-PH', { minimumFractionDigits: 0 })}`

  return (
    <motion.div
      className="admin-reports-page"
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.4 }}
    >
      {/* Header */}
      <div className="admin-reports-header">
        <div>
          <h1>Reports</h1>
          <p>View analytics and reports</p>
        </div>
      </div>

      {/* Tabs */}
      <div className="admin-reports-tabs">
        <button
          className={`admin-report-tab ${activeTab === 'Sales Analytics' ? 'active' : ''}`}
          onClick={() => setActiveTab('Sales Analytics')}
        >
          Sales Analytics
        </button>
        <button
          className={`admin-report-tab ${activeTab === 'Finance Control' ? 'active' : ''}`}
          onClick={() => setActiveTab('Finance Control')}
        >
          Finance Control
        </button>
      </div>

      {/* Sales Analytics Tab */}
      {activeTab === 'Sales Analytics' && (
        <div className="admin-reports-content">
          {/* Date Filter */}
          <div className="admin-reports-toolbar">
            <div className="admin-reports-toolbar-right">
              <div className="admin-reports-date-dropdown" style={{ position: 'relative', cursor: 'pointer' }} onClick={() => setShowDateDropdown(!showDateDropdown)}>
                <Calendar size={16} />
                <span>{dateRange}</span>
                <ChevronDown size={16} />
                {showDateDropdown && (
                  <div className="admin-reports-date-options">
                    {dateOptions.map(opt => (
                      <div
                        key={opt}
                        className={`admin-reports-date-option ${dateRange === opt ? 'active' : ''}`}
                        onClick={(e) => { e.stopPropagation(); setDateRange(opt); setShowDateDropdown(false) }}
                      >
                        {opt}
                      </div>
                    ))}
                  </div>
                )}
              </div>
            </div>
          </div>

          {/* KPI Cards */}
          <div className="admin-reports-kpis">
            <div className="admin-reports-kpi-card">
              <span className="admin-reports-kpi-label">Total Revenue</span>
              <span className="admin-reports-kpi-value">{formatCurrency(totalRevenue)}</span>
              {totalRevenue > 0 && (
                <span className="admin-reports-kpi-trend positive">
                  <TrendingUp size={12} /> Active
                </span>
              )}
            </div>
            <div className="admin-reports-kpi-card">
              <span className="admin-reports-kpi-label">Transactions</span>
              <span className="admin-reports-kpi-value">{transactionsCount}</span>
              {transactionsCount > 0 && (
                <span className="admin-reports-kpi-trend positive">
                  <TrendingUp size={12} /> {transactionsCount} total
                </span>
              )}
            </div>
            <div className="admin-reports-kpi-card">
              <span className="admin-reports-kpi-label">Monthly Attendance</span>
              <span className="admin-reports-kpi-value">{monthlyAttendance}</span>
              {todayAttendance > 0 && (
                <span className="admin-reports-kpi-trend positive">
                  <TrendingUp size={12} /> {todayAttendance} today
                </span>
              )}
            </div>
          </div>

          {/* Attendance Report */}
          <div className="admin-reports-chart-card">
            <div className="admin-reports-chart-header">
              <div>
                <h3>Attendance Report</h3>
                <p>Daily check-ins for the past week</p>
              </div>
            </div>
            <div className="admin-reports-chart-content">
              {todayAttendance > 0 || monthlyAttendance > 0 ? (
                <div className="attendance-summary-row">
                  <div className="attendance-metric">
                    <span className="metric-label">Today</span>
                    <span className="metric-value">{todayAttendance}</span>
                  </div>
                  <div className="attendance-metric">
                    <span className="metric-label">This Month</span>
                    <span className="metric-value">{monthlyAttendance}</span>
                  </div>
                </div>
              ) : (
                <div className="admin-reports-empty-chart">
                  <p className="admin-reports-no-data">No attendance data available</p>
                </div>
              )}
            </div>
          </div>

          {/* Transaction History */}
          <div className="admin-reports-chart-card">
            <div className="admin-reports-chart-header">
              <div>
                <h3>Transaction History</h3>
                <p>Recent payment transactions</p>
              </div>
            </div>
            <div className="admin-reports-chart-content">
              {transactionsList.length > 0 ? (
                <div className="transactions-table-wrapper">
                  <table className="transactions-table">
                    <thead>
                      <tr>
                        <th>DATE</th>
                        <th>MEMBER</th>
                        <th>PLAN</th>
                        <th>METHOD</th>
                        <th>AMOUNT</th>
                        <th>STATUS</th>
                      </tr>
                    </thead>
                    <tbody>
                      {transactionsList.map((t, i) => (
                        <tr key={t.id || i}>
                          <td className="txn-date">{t.date}</td>
                          <td className="txn-customer">{t.customer}</td>
                          <td>{t.product}</td>
                          <td><span className="txn-method">{t.method}</span></td>
                          <td className="txn-amount">{t.profit}</td>
                          <td>
                            <span className={`txn-status ${t.status === 'Completed' ? 'completed' : t.status === 'Pending verification' ? 'pending' : 'other'}`}>
                              {t.status}
                            </span>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              ) : (
                <div className="admin-reports-empty-chart">
                  <p className="admin-reports-no-data">No transactions yet</p>
                </div>
              )}
            </div>
          </div>
        </div>
      )}

      {/* Finance Control Tab */}
      {activeTab === 'Finance Control' && (
        <div className="admin-reports-content">
          {/* KPI Cards */}
          <div className="admin-reports-kpis">
            <div className="admin-reports-kpi-card">
              <span className="admin-reports-kpi-label">Total Revenue</span>
              <span className="admin-reports-kpi-value">{formatCurrency(totalRevenue)}</span>
            </div>
            <div className="admin-reports-kpi-card">
              <span className="admin-reports-kpi-label">Monthly Revenue</span>
              <span className="admin-reports-kpi-value">{formatCurrency(monthlyRevenue)}</span>
            </div>
            <div className="admin-reports-kpi-card">
              <span className="admin-reports-kpi-label">Payment Method</span>
              <span className="admin-reports-kpi-value">Cash</span>
              <span className="admin-reports-kpi-trend positive">
                <DollarSign size={12} /> 100%
              </span>
            </div>
          </div>

          {/* Revenue Summary Table */}
          <div className="admin-reports-chart-card">
            <div className="admin-reports-chart-header">
              <div>
                <h3>Revenue Summary</h3>
                <p>Breakdown of revenue from approved payments</p>
              </div>
            </div>
            <div className="admin-reports-chart-content">
              {transactionsList.length > 0 ? (
                <div className="revenue-summary">
                  <div className="revenue-row">
                    <span>Gross Revenue (All Time)</span>
                    <strong>{formatCurrency(totalRevenue)}</strong>
                  </div>
                  <div className="revenue-row">
                    <span>This Month</span>
                    <strong>{formatCurrency(monthlyRevenue)}</strong>
                  </div>
                  <div className="revenue-row">
                    <span>Completed Transactions</span>
                    <strong>{transactionsList.filter(t => t.status === 'Completed').length}</strong>
                  </div>
                  <div className="revenue-row">
                    <span>Top Plan</span>
                    <strong>{report?.sales_stats?.top_plan_name ?? 'N/A'}</strong>
                  </div>
                </div>
              ) : (
                <div className="admin-reports-empty-chart">
                  <p className="admin-reports-no-data">No revenue data available</p>
                </div>
              )}
            </div>
          </div>
        </div>
      )}
    </motion.div>
  )
}

export default AdminReports
