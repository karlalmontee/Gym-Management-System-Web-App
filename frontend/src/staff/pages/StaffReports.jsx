import { useState } from 'react'
import { ChevronDown, Calendar, TrendingUp, DollarSign } from 'lucide-react'
import { motion } from 'framer-motion'
import { useApiData } from '../../hooks/useApiData'
import staffApi from '../../api/staffApi'
import './StaffReports.css'

const EMPTY_REPORT = { total_revenue: 0, monthly_revenue: 0, today_attendance: 0, monthly_attendance: 0, transactions: [] }

function StaffReports() {
  const { data: report } = useApiData(staffApi.getReports, EMPTY_REPORT)
  const [dateRange, setDateRange] = useState('Last 30 days')
  const [showDateDropdown, setShowDateDropdown] = useState(false)
  const dateOptions = ['Last 5 days', 'Last 10 days', 'Last 30 days']
  const todayAttendance = report?.today_attendance ?? 0
  const monthlyAttendance = report?.monthly_attendance ?? 0

  return (
    <motion.div 
      className="staff-reports-page"
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.4 }}
    >
      {/* Tabs — Staff only sees Attendance Reports */}
      <div className="staff-reports-tabs">
        <button className="staff-report-tab active">
          Attendance Reports
        </button>
      </div>

      <div className="staff-reports-content">
        {/* Date Filter */}
        <div className="staff-reports-toolbar">
          <div className="staff-reports-toolbar-right">
            <div className="staff-reports-date-dropdown" style={{ position: 'relative', cursor: 'pointer' }} onClick={() => setShowDateDropdown(!showDateDropdown)}>
              <Calendar size={16} />
              <span>{dateRange}</span>
              <ChevronDown size={16} />
              {showDateDropdown && (
                <div className="staff-reports-date-options">
                  {dateOptions.map(opt => (
                    <div
                      key={opt}
                      className={`staff-reports-date-option ${dateRange === opt ? 'active' : ''}`}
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

        {/* KPI Cards — Attendance only, no revenue */}
        <div className="staff-reports-kpis">
          <div className="staff-reports-kpi-card">
            <span className="staff-reports-kpi-label">Today's Attendance</span>
            <span className="staff-reports-kpi-value">{todayAttendance}</span>
            {todayAttendance > 0 && (
              <span className="staff-reports-kpi-trend positive">
                <TrendingUp size={12} /> Active
              </span>
            )}
          </div>
          <div className="staff-reports-kpi-card">
            <span className="staff-reports-kpi-label">Monthly Attendance</span>
            <span className="staff-reports-kpi-value">{monthlyAttendance}</span>
            {todayAttendance > 0 && (
              <span className="staff-reports-kpi-trend positive">
                <TrendingUp size={12} /> {todayAttendance} today
              </span>
            )}
          </div>
        </div>

        {/* Attendance Report */}
        <div className="staff-reports-chart-card">
          <div className="staff-reports-chart-header">
            <div>
              <h3>Attendance Report</h3>
              <p>Daily check-ins for the past week</p>
            </div>
          </div>
          <div className="staff-reports-chart-content">
            {todayAttendance > 0 || monthlyAttendance > 0 ? (
              <div className="staff-reports-attendance-summary">
                <div className="staff-reports-attendance-metric">
                  <span className="staff-reports-metric-label">Today</span>
                  <span className="staff-reports-metric-value">{todayAttendance}</span>
                </div>
                <div className="staff-reports-attendance-metric">
                  <span className="staff-reports-metric-label">This Month</span>
                  <span className="staff-reports-metric-value">{monthlyAttendance}</span>
                </div>
              </div>
            ) : (
              <div className="staff-reports-empty-chart">
                <p className="staff-reports-no-data">No attendance data available</p>
              </div>
            )}
          </div>
        </div>
      </div>
    </motion.div>
  )
}

export default StaffReports
