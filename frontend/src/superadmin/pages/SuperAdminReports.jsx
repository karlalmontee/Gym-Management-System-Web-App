import { useState } from 'react'
import { motion } from 'framer-motion'
import { Calendar, ChevronDown, BarChart3, Building2, TrendingUp, DollarSign, Users } from 'lucide-react'
import { useApiData } from '../../hooks/useApiData'
import superadminApi from '../../api/superadminApi'
import './SuperAdminReports.css'

const EMPTY_REPORT = {
  total_companies: 0,
  active_companies: 0,
  total_revenue: 0,
  monthly_revenue: 0,
  total_members: 0,
  chart_data: [],
  top_companies: [],
}

function SuperAdminReports() {
  const [dateRange, setDateRange] = useState('Last 30 days')
  const [reportType, setReportType] = useState('Performance Reports')
  const [showDateDropdown, setShowDateDropdown] = useState(false)
  const [showReportDropdown, setShowReportDropdown] = useState(false)
  const currentYear = new Date().getFullYear()
  const [selectedChartYear, setSelectedChartYear] = useState(currentYear)
  const [showChartYearDropdown, setShowChartYearDropdown] = useState(false)
  const chartYearOptions = Array.from({ length: currentYear - 2019 }, (_, i) => currentYear - i)

  const dateRanges = ['Last 7 days', 'Last 30 days', 'Last 90 days', 'This Year', 'All Time']
  const reportTypes = ['Performance Reports', 'Revenue Reports', 'Membership Reports']

  const { data: report, loading } = useApiData(superadminApi.getReports, EMPTY_REPORT)

  const totalCompanies = report?.total_companies ?? 0
  const activeCompanies = report?.active_companies ?? 0
  const totalRevenue = report?.total_revenue ?? 0
  const monthlyRevenue = report?.monthly_revenue ?? 0
  const totalMembers = report?.total_members ?? 0
  const chartDataRaw = report?.chart_data ?? []
  const topCompanies = report?.top_companies ?? []

  // Filter chart data by selected year
  const chartData = chartDataRaw.filter(d => {
    if (!d.month) return false
    return d.month.includes(String(selectedChartYear))
  })

  const formatCurrency = (amount) => `₱${Number(amount).toLocaleString('en-PH', { minimumFractionDigits: 0 })}`

  // Compute max revenue for chart bar scaling
  const maxRevenue = chartData.length > 0 ? Math.max(...chartData.map(d => d.revenue), 1) : 1

  return (
    <motion.div
      className="sa-reports-page"
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.4 }}
    >
      {/* Toolbar / Filter Bar */}
      <div className="sa-reports-toolbar">
        <div className="sa-reports-filters">
          <div className="sa-reports-dropdown" onClick={() => { setShowDateDropdown(!showDateDropdown); setShowReportDropdown(false) }}>
            <Calendar size={16} />
            <span>{dateRange}</span>
            <ChevronDown size={16} />
            {showDateDropdown && (
              <div className="sa-reports-dropdown-menu">
                {dateRanges.map(d => (
                  <button key={d} className={d === dateRange ? 'active' : ''} onClick={(e) => { e.stopPropagation(); setDateRange(d); setShowDateDropdown(false) }}>
                    {d}
                  </button>
                ))}
              </div>
            )}
          </div>

          <div className="sa-reports-dropdown" onClick={() => { setShowReportDropdown(!showReportDropdown); setShowDateDropdown(false) }}>
            <BarChart3 size={16} />
            <span>{reportType}</span>
            <ChevronDown size={16} />
            {showReportDropdown && (
              <div className="sa-reports-dropdown-menu">
                {reportTypes.map(r => (
                  <button key={r} className={r === reportType ? 'active' : ''} onClick={(e) => { e.stopPropagation(); setReportType(r); setShowReportDropdown(false) }}>
                    {r}
                  </button>
                ))}
              </div>
            )}
          </div>
        </div>
      </div>

      {/* KPI Cards */}
      <div className="sa-reports-kpis">
        <div className="sa-reports-kpi-card">
          <div className="sa-reports-kpi-icon blue"><Building2 size={20} /></div>
          <div className="sa-reports-kpi-info">
            <span className="sa-reports-kpi-label">Total Companies</span>
            <span className="sa-reports-kpi-value">{totalCompanies}</span>
            {activeCompanies > 0 && (
              <span className="sa-reports-kpi-trend positive">
                <TrendingUp size={12} /> {activeCompanies} active
              </span>
            )}
          </div>
        </div>
        <div className="sa-reports-kpi-card">
          <div className="sa-reports-kpi-icon green"><DollarSign size={20} /></div>
          <div className="sa-reports-kpi-info">
            <span className="sa-reports-kpi-label">Total Revenue</span>
            <span className="sa-reports-kpi-value">{formatCurrency(totalRevenue)}</span>
            {monthlyRevenue > 0 && (
              <span className="sa-reports-kpi-trend positive">
                <TrendingUp size={12} /> {formatCurrency(monthlyRevenue)} this month
              </span>
            )}
          </div>
        </div>
        <div className="sa-reports-kpi-card">
          <div className="sa-reports-kpi-icon purple"><Users size={20} /></div>
          <div className="sa-reports-kpi-info">
            <span className="sa-reports-kpi-label">Total Members</span>
            <span className="sa-reports-kpi-value">{totalMembers}</span>
          </div>
        </div>
      </div>

      {/* Company Performance Chart Section */}
      <div className="sa-reports-section">
        <div className="sa-reports-section-header sa-reports-section-header-flex">
          <div>
            <h3>Company Performance</h3>
            <p>Revenue over the last 6 months across all companies.</p>
          </div>
          <div className="sa-reports-year-filter" onClick={() => setShowChartYearDropdown(!showChartYearDropdown)}>
            <Calendar size={15} />
            <span>{selectedChartYear}</span>
            <ChevronDown size={15} />
            {showChartYearDropdown && (
              <div className="sa-reports-year-dropdown-menu">
                {chartYearOptions.map(y => (
                  <button
                    key={y}
                    className={y === selectedChartYear ? 'active' : ''}
                    onClick={(e) => { e.stopPropagation(); setSelectedChartYear(y); setShowChartYearDropdown(false) }}
                  >
                    {y}
                  </button>
                ))}
              </div>
            )}
          </div>
        </div>

        <div className="sa-reports-chart-container">
          {chartData.length === 0 || chartData.every(d => d.revenue === 0) ? (
            <div className="sa-reports-chart-empty">
              <BarChart3 size={48} strokeWidth={1} />
              <p>No performance data available yet.</p>
              <span>Data will appear here once companies start reporting.</span>
            </div>
          ) : (
            <div className="sa-reports-bar-chart">
              {chartData.map((d, i) => (
                <div className="sa-reports-bar-col" key={i}>
                  <div className="sa-reports-bar-value">{formatCurrency(d.revenue)}</div>
                  <div className="sa-reports-bar-track">
                    <motion.div
                      className="sa-reports-bar-fill"
                      initial={{ height: 0 }}
                      animate={{ height: `${Math.max((d.revenue / maxRevenue) * 100, 2)}%` }}
                      transition={{ duration: 0.6, delay: i * 0.08 }}
                    />
                  </div>
                  <div className="sa-reports-bar-label">{d.month}</div>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>

      {/* Top Performing Companies Table */}
      <div className="sa-reports-section">
        <div className="sa-reports-section-header">
          <h3>Top Performing Companies</h3>
          <p>Companies with the strongest overall performance based on revenue and membership.</p>
        </div>

        <div className="sa-reports-table-container">
          <table className="sa-reports-table">
            <thead>
              <tr>
                <th>COMPANY</th>
                <th>LOCATION</th>
                <th>REVENUE</th>
                <th>MEMBERS</th>
                <th>GROWTH</th>
                <th>STATUS</th>
              </tr>
            </thead>
            <tbody>
              {topCompanies.length === 0 ? (
                <tr>
                  <td colSpan="6" className="sa-reports-table-empty">
                    <Building2 size={24} strokeWidth={1.5} />
                    <span>No company data available yet.</span>
                  </td>
                </tr>
              ) : (
                topCompanies.map((company) => (
                  <tr key={company.id}>
                    <td className="sa-reports-company-name">
                      <div className="sa-reports-company-avatar"></div>
                      {company.name}
                    </td>
                    <td>{company.location}</td>
                    <td className="sa-reports-revenue">{formatCurrency(company.revenue)}</td>
                    <td>{company.members}</td>
                    <td className="sa-reports-growth">{company.growth}</td>
                    <td>
                      <span className={`sa-reports-status ${company.status?.toLowerCase()}`}>{company.status}</span>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>
    </motion.div>
  )
}

export default SuperAdminReports
