import { useState, useEffect, useCallback } from 'react'
import { motion, AnimatePresence } from 'framer-motion'
import { CheckCircle, XCircle, Clock, AlertCircle, Search, X, FileText, Image } from 'lucide-react'
import { createPortal } from 'react-dom'
import managerApi from '../../api/managerApi'
import { useAuth } from '../../context/AuthContext'
import '../../admin/pages/AdminPayments.css'

function ManagerPayments() {
    const { token } = useAuth()
    const [payments, setPayments] = useState([])
    const [stats, setStats] = useState({ total: 0, pending_verification: 0, approved: 0, rejected: 0 })
    const [loading, setLoading] = useState(true)
    const [filter, setFilter] = useState('all')
    const [searchTerm, setSearchTerm] = useState('')
    const [viewPayment, setViewPayment] = useState(null)
    const [showRejectModal, setShowRejectModal] = useState(null)
    const [showApproveModal, setShowApproveModal] = useState(null)
    const [rejectNotes, setRejectNotes] = useState('')
    const [processing, setProcessing] = useState(false)
    const [toast, setToast] = useState(null)

    const fetchPayments = useCallback(async () => {
        if (!token) return
        try {
            const params = {}
            if (filter !== 'all') params.status = filter
            if (searchTerm) params.search = searchTerm
            const res = await managerApi.getPayments(params)
            if (res.success) {
                setPayments(res.data.payments?.data ?? res.data.payments ?? [])
                setStats(res.data.stats ?? stats)
            }
        } catch (err) {
            console.error('Failed to fetch payments:', err)
        } finally {
            setLoading(false)
        }
    }, [token, filter, searchTerm])

    useEffect(() => { fetchPayments() }, [fetchPayments])

    const showToast = (type, msg) => {
        setToast({ type, msg })
        setTimeout(() => setToast(null), 4000)
    }

    const isPending = (status) => ['pending_payment', 'pending_verification'].includes(status)

    const handleApprove = async (payment) => {
        setProcessing(true)
        try {
            const res = await managerApi.approvePayment(payment.id)
            if (res.success) {
                showToast('success', `Payment approved! ${payment.user?.name ?? 'Member'}'s membership is now active.`)
                setShowApproveModal(null)
                setViewPayment(null)
                await fetchPayments()
            }
        } catch (err) {
            showToast('error', err.response?.data?.message ?? 'Failed to approve payment.')
        } finally {
            setProcessing(false)
        }
    }

    const handleReject = async () => {
        if (!rejectNotes.trim()) return
        setProcessing(true)
        try {
            const res = await managerApi.rejectPayment(showRejectModal.id, { notes: rejectNotes })
            if (res.success) {
                showToast('success', 'Payment rejected.')
                setShowRejectModal(null)
                setRejectNotes('')
                setViewPayment(null)
                await fetchPayments()
            }
        } catch (err) {
            showToast('error', err.response?.data?.message ?? 'Failed to reject payment.')
        } finally {
            setProcessing(false)
        }
    }

    const getStatusBadge = (status) => {
        const map = {
            pending_payment: { label: 'Pending Payment', icon: Clock, cls: 'warning' },
            pending_verification: { label: 'Pending Review', icon: AlertCircle, cls: 'info' },
            approved: { label: 'Approved', icon: CheckCircle, cls: 'success' },
            rejected: { label: 'Rejected', icon: XCircle, cls: 'danger' },
        }
        const s = map[status] || { label: status, icon: Clock, cls: 'warning' }
        const Icon = s.icon
        return (
            <span className={`admin-payment-badge ${s.cls}`}>
                <Icon size={14} />
                {s.label}
            </span>
        )
    }

    const formatDate = (d) => {
        if (!d) return '-'
        return new Date(d).toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' })
    }

    const formatCurrency = (amount) => `₱${Number(amount).toLocaleString('en-PH', { minimumFractionDigits: 2 })}`

    const getInitials = (name) => name ? name.split(' ').map(n => n[0]).join('').toUpperCase().slice(0, 2) : '??'

    const getUserName = (payment) => payment.user?.name ?? '(Deleted User)'
    const getUserEmail = (payment) => payment.user?.email ?? ''

    const getPayToLabel = (payment) => {
        if (payment.pay_to_role === 'manager') return 'Branch Manager'
        if (payment.pay_to_role === 'staff') return 'Staff'
        return 'Admin'
    }

    const filters = [
        { key: 'all', label: 'All' },
        { key: 'pending_verification', label: 'Pending Review' },
        { key: 'approved', label: 'Approved' },
        { key: 'rejected', label: 'Rejected' },
    ]

    return (
        <motion.div className="admin-payments-page" initial={{ opacity: 0 }} animate={{ opacity: 1 }}>
            {/* Stats Cards */}
            <div className="payment-stats-grid">
                <div className="payment-stat-card">
                    <div className="stat-icon total"><FileText size={20} /></div>
                    <div className="stat-info">
                        <span className="stat-value">{stats.total}</span>
                        <span className="stat-label">Total</span>
                    </div>
                </div>
                <div className="payment-stat-card highlight">
                    <div className="stat-icon pending"><AlertCircle size={20} /></div>
                    <div className="stat-info">
                        <span className="stat-value">{stats.pending_verification}</span>
                        <span className="stat-label">Pending Review</span>
                    </div>
                </div>
                <div className="payment-stat-card">
                    <div className="stat-icon approved"><CheckCircle size={20} /></div>
                    <div className="stat-info">
                        <span className="stat-value">{stats.approved}</span>
                        <span className="stat-label">Approved</span>
                    </div>
                </div>
                <div className="payment-stat-card">
                    <div className="stat-icon rejected"><XCircle size={20} /></div>
                    <div className="stat-info">
                        <span className="stat-value">{stats.rejected}</span>
                        <span className="stat-label">Rejected</span>
                    </div>
                </div>
            </div>

            {/* Toolbar */}
            <div className="payments-toolbar">
                <div className="payments-filters">
                    {filters.map(f => (
                        <button
                            key={f.key}
                            className={`payment-filter-btn ${filter === f.key ? 'active' : ''}`}
                            onClick={() => setFilter(f.key)}
                        >
                            {f.label}
                            {f.key === 'pending_verification' && stats.pending_verification > 0 && (
                                <span className="filter-count">{stats.pending_verification}</span>
                            )}
                        </button>
                    ))}
                </div>
                <div className="payments-search">
                    <Search size={16} />
                    <input
                        type="text"
                        placeholder="Search member..."
                        value={searchTerm}
                        onChange={(e) => setSearchTerm(e.target.value)}
                    />
                </div>
            </div>

            {/* Payments Table */}
            <div className="payments-table-container">
                {loading ? (
                    <div className="payments-loading">Loading payments...</div>
                ) : payments.length === 0 ? (
                    <div className="payments-empty">
                        <FileText size={48} />
                        <p>No payments found for your branch</p>
                    </div>
                ) : (
                    <table className="payments-table">
                        <thead>
                            <tr>
                                <th>MEMBER</th>
                                <th>PLAN</th>
                                <th>AMOUNT</th>
                                <th>RECEIPT</th>
                                <th>ASSIGNED TO</th>
                                <th>DATE</th>
                                <th>STATUS</th>
                            </tr>
                        </thead>
                        <tbody>
                            {payments.map(payment => (
                                <tr
                                    key={payment.id}
                                    onClick={() => setViewPayment(payment)}
                                    className="clickable-row"
                                >
                                    <td>
                                        <div className="member-cell">
                                            <div className="member-avatar-sm">
                                                {payment.user?.avatar_url
                                                    ? <img src={payment.user.avatar_url} alt={payment.user?.name || 'user'} />
                                                    : getInitials(payment.user?.name)
                                                }
                                            </div>
                                            <div className="member-info">
                                                <span className="member-name">{getUserName(payment)}</span>
                                                <span className="member-email">{getUserEmail(payment)}</span>
                                            </div>
                                        </div>
                                    </td>
                                    <td className="plan-cell">{payment.plan?.name ?? '-'}</td>
                                    <td className="amount-cell">{formatCurrency(payment.amount)}</td>
                                    <td>
                                        {payment.receipt_image ? (
                                            <span className="has-receipt-badge">
                                                <Image size={14} /> Uploaded
                                            </span>
                                        ) : (
                                            <span className="no-receipt">No receipt</span>
                                        )}
                                    </td>
                                    <td>
                                        <span className="admin-payment-badge info" style={{ fontSize: '0.72rem' }}>
                                            {getPayToLabel(payment)}
                                            {payment.pay_to_user?.name && ` — ${payment.pay_to_user.name}`}
                                        </span>
                                    </td>
                                    <td className="date-cell">{formatDate(payment.payment_date)}</td>
                                    <td>{getStatusBadge(payment.status)}</td>
                                </tr>
                            ))}
                        </tbody>
                    </table>
                )}
            </div>

            {/* View Payment Modal */}
            {viewPayment && createPortal(
                <div className="modal-overlay" onClick={() => setViewPayment(null)}>
                    <motion.div
                        className="modal-container view-payment-modal"
                        onClick={(e) => e.stopPropagation()}
                        initial={{ opacity: 0, scale: 0.95 }}
                        animate={{ opacity: 1, scale: 1 }}
                    >
                        <div className="modal-header-simple">
                            <h2>Payment Details</h2>
                            <button className="close-modal-btn" onClick={() => setViewPayment(null)}>
                                <X size={20} />
                            </button>
                        </div>

                        <div className="modal-body-scroll">
                            <div className="view-payment-member">
                                <div className="member-avatar-lg">
                                    {viewPayment.user?.avatar_url
                                        ? <img src={viewPayment.user.avatar_url} alt={viewPayment.user?.name || 'user'} />
                                        : getInitials(viewPayment.user?.name)
                                    }
                                </div>
                                <div>
                                    <h3>{getUserName(viewPayment)}</h3>
                                    <p>{getUserEmail(viewPayment)}</p>
                                </div>
                            </div>

                            <div className="view-payment-details">
                                <div className="vpd-row">
                                    <span>Plan</span>
                                    <strong>{viewPayment.plan?.name}</strong>
                                </div>
                                <div className="vpd-row">
                                    <span>Duration</span>
                                    <strong>{viewPayment.plan?.duration_in_days} days</strong>
                                </div>
                                <div className="vpd-row">
                                    <span>Amount</span>
                                    <strong className="amount-highlight">{formatCurrency(viewPayment.amount)}</strong>
                                </div>
                                <div className="vpd-row">
                                    <span>Payment Date</span>
                                    <strong>{formatDate(viewPayment.payment_date)}</strong>
                                </div>
                                <div className="vpd-row">
                                    <span>Assigned To</span>
                                    <strong>
                                        {getPayToLabel(viewPayment)}
                                        {viewPayment.pay_to_user?.name && ` — ${viewPayment.pay_to_user.name}`}
                                    </strong>
                                </div>
                                <div className="vpd-row">
                                    <span>Status</span>
                                    {getStatusBadge(viewPayment.status)}
                                </div>
                                {viewPayment.reviewed_at && (
                                    <div className="vpd-row">
                                        <span>Reviewed</span>
                                        <strong>{formatDate(viewPayment.reviewed_at)} by {viewPayment.reviewer?.name ?? 'Unknown'}</strong>
                                    </div>
                                )}
                                {viewPayment.admin_notes && (
                                    <div className="vpd-row">
                                        <span>Notes</span>
                                        <strong>{viewPayment.admin_notes}</strong>
                                    </div>
                                )}
                            </div>

                            {viewPayment.receipt_image && (
                                <div className="receipt-image-section">
                                    <h4>Receipt Image</h4>
                                    <div className="receipt-image-container">
                                        <img src={viewPayment.receipt_image} alt="Payment receipt" />
                                    </div>
                                </div>
                            )}

                            {!viewPayment.receipt_image && isPending(viewPayment.status) && (
                                <div className="no-receipt-notice">
                                    <AlertCircle size={18} />
                                    <span>No receipt uploaded yet. You can still approve this as a cash payment verified at the counter.</span>
                                </div>
                            )}
                        </div>

                        {isPending(viewPayment.status) && (
                            <div className="modal-footer payment-actions-footer">
                                <button
                                    className="reject-btn"
                                    onClick={() => { setShowRejectModal(viewPayment); setRejectNotes('') }}
                                    disabled={processing}
                                >
                                    <XCircle size={16} /> Reject
                                </button>
                                <button
                                    className="approve-btn"
                                    onClick={() => setShowApproveModal(viewPayment)}
                                    disabled={processing}
                                >
                                    <CheckCircle size={16} /> Approve Payment
                                </button>
                            </div>
                        )}
                    </motion.div>
                </div>,
                document.body
            )}

            {/* Approve Confirmation Modal */}
            {showApproveModal && createPortal(
                <div className="modal-overlay" onClick={() => setShowApproveModal(null)}>
                    <motion.div
                        className="modal-container approve-modal"
                        onClick={(e) => e.stopPropagation()}
                        initial={{ opacity: 0, scale: 0.95 }}
                        animate={{ opacity: 1, scale: 1 }}
                    >
                        <div className="approve-modal-content">
                            <div className="approve-modal-icon">
                                <CheckCircle size={48} />
                            </div>
                            <h2>Approve Payment?</h2>
                            <p className="approve-modal-desc">
                                This will activate <strong>{showApproveModal.user?.name}</strong>&apos;s{' '}
                                <strong>{showApproveModal.plan?.name}</strong> membership for{' '}
                                <strong>{showApproveModal.plan?.duration_in_days} days</strong>.
                                {!showApproveModal.receipt_image && (
                                    <><br /><em style={{ color: '#d97706' }}>Note: No receipt was uploaded (cash verified at counter).</em></>
                                )}
                            </p>
                            <div className="approve-modal-amount">
                                {formatCurrency(showApproveModal.amount)}
                            </div>
                            <div className="approve-modal-actions">
                                <button className="cancel-btn" onClick={() => setShowApproveModal(null)}>
                                    Cancel
                                </button>
                                <button
                                    className="approve-confirm-btn"
                                    onClick={() => handleApprove(showApproveModal)}
                                    disabled={processing}
                                >
                                    <CheckCircle size={16} />
                                    {processing ? 'Approving...' : 'Yes, Approve'}
                                </button>
                            </div>
                        </div>
                    </motion.div>
                </div>,
                document.body
            )}

            {/* Reject Modal */}
            {showRejectModal && createPortal(
                <div className="modal-overlay" onClick={() => setShowRejectModal(null)}>
                    <motion.div
                        className="modal-container reject-modal"
                        onClick={(e) => e.stopPropagation()}
                        initial={{ opacity: 0, scale: 0.95 }}
                        animate={{ opacity: 1, scale: 1 }}
                    >
                        <div className="modal-header-simple">
                            <h2>Reject Payment</h2>
                            <button className="close-modal-btn" onClick={() => setShowRejectModal(null)}>
                                <X size={20} />
                            </button>
                        </div>

                        <div className="modal-body-scroll">
                            <p className="reject-info">
                                Please provide a reason for rejecting <strong>{showRejectModal.user?.name}</strong>&apos;s payment.
                            </p>
                            <div className="form-group">
                                <label>Rejection Reason *</label>
                                <textarea
                                    className="form-textarea"
                                    rows={4}
                                    placeholder="e.g., Receipt is unclear, amount doesn't match, receipt appears invalid..."
                                    value={rejectNotes}
                                    onChange={(e) => setRejectNotes(e.target.value)}
                                />
                            </div>
                        </div>

                        <div className="modal-footer">
                            <button className="cancel-btn" onClick={() => setShowRejectModal(null)}>Cancel</button>
                            <button
                                className="reject-confirm-btn"
                                onClick={handleReject}
                                disabled={!rejectNotes.trim() || processing}
                            >
                                {processing ? 'Rejecting...' : 'Confirm Rejection'}
                            </button>
                        </div>
                    </motion.div>
                </div>,
                document.body
            )}

            {/* Toast */}
            <AnimatePresence>
                {toast && (
                    <motion.div
                        className={`admin-payment-toast ${toast.type}`}
                        initial={{ opacity: 0, y: 50 }}
                        animate={{ opacity: 1, y: 0 }}
                        exit={{ opacity: 0, y: 50 }}
                    >
                        {toast.type === 'success' ? <CheckCircle size={18} /> : <XCircle size={18} />}
                        {toast.msg}
                    </motion.div>
                )}
            </AnimatePresence>
        </motion.div>
    )
}

export default ManagerPayments
