import { useState, useEffect, useCallback } from 'react'
import { motion, AnimatePresence } from 'framer-motion'
import { CreditCard, Upload, CheckCircle, XCircle, Clock, AlertCircle, Camera, X, FileText, RefreshCw, ArrowUpCircle, Ban } from 'lucide-react'
import { createPortal } from 'react-dom'
import memberApi from '../../api/memberApi'
import { useAuth } from '../../context/AuthContext'
import './MemberMembership.css'

function MemberMembership() {
    const { token } = useAuth()
    const [plans, setPlans] = useState([])
    const [payments, setPayments] = useState([])
    const [activeMembership, setActiveMembership] = useState(null)
    const [loading, setLoading] = useState(true)
    const [showUploadModal, setShowUploadModal] = useState(false)
    const [uploadPayment, setUploadPayment] = useState(null)
    const [receiptFile, setReceiptFile] = useState(null)
    const [receiptPreview, setReceiptPreview] = useState(null)
    const [paymentDate, setPaymentDate] = useState(new Date().toISOString().split('T')[0])
    const [submitting, setSubmitting] = useState(false)
    const [toast, setToast] = useState(null)
    const [showApprovedModal, setShowApprovedModal] = useState(null)
    const [showConfirmPlan, setShowConfirmPlan] = useState(null)
    const [showCancelModal, setShowCancelModal] = useState(null)
    const [payToRole, setPayToRole] = useState('staff')
    const [payToUserId, setPayToUserId] = useState(null)
    const [branchPayees, setBranchPayees] = useState({ staff: [], managers: [] })
    const [loadingPayees, setLoadingPayees] = useState(false)

    const fetchData = useCallback(async () => {
        if (!token) return
        try {
            const plansRes = await memberApi.getAvailablePlans()
            if (plansRes.success) setPlans(plansRes.data)
        } catch (err) {
            console.error('Failed to fetch plans:', err)
        }
        try {
            const paymentsRes = await memberApi.getPayments()
            if (paymentsRes.success) setPayments(paymentsRes.data)
        } catch (err) {
            console.error('Failed to fetch payments:', err)
        }
        try {
            const dashRes = await memberApi.getDashboard()
            if (dashRes.success) setActiveMembership(dashRes.data?.membership ?? null)
        } catch (err) {
            console.error('Failed to fetch membership:', err)
        }
        setLoading(false)
    }, [token])

    useEffect(() => { fetchData() }, [fetchData])

    const showToast = (type, msg) => {
        setToast({ type, msg })
        setTimeout(() => setToast(null), 4000)
    }

    // ── Core Flow: Select Plan → Create Payment → Upload Receipt ──

    const handleSelectPlan = async (plan) => {
        setSubmitting(true)
        try {
            const res = await memberApi.createPayment({ plan_id: plan.id })
            if (res.success) {
                showToast('success', res.message)
                setShowConfirmPlan(null)
                await fetchData()
                // Auto-open upload modal for the new payment
                setUploadPayment(res.data)
                setPayToRole('staff')
                setPayToUserId(null)
                setShowUploadModal(true)
            }
        } catch (err) {
            const msg = err.response?.data?.message ?? 'Failed to create payment request.'
            showToast('error', msg)
            // If there's an existing pending, show it for upload
            if (err.response?.data?.data) {
                setUploadPayment(err.response.data.data)
                setPayToRole('staff')
                setPayToUserId(null)
                setShowUploadModal(true)
            }
            setShowConfirmPlan(null)
        } finally {
            setSubmitting(false)
        }
    }

    const handleCancelPayment = async (payment) => {
        setSubmitting(true)
        try {
            const res = await memberApi.cancelPayment(payment.id)
            if (res.success) {
                showToast('success', res.message)
                setShowCancelModal(null)
                await fetchData()
            }
        } catch (err) {
            showToast('error', err.response?.data?.message ?? 'Failed to cancel payment.')
        } finally {
            setSubmitting(false)
        }
    }

    const handleFileChange = (e) => {
        const file = e.target.files[0]
        if (file) {
            setReceiptFile(file)
            if (file.type.startsWith('image/')) {
                setReceiptPreview(URL.createObjectURL(file))
            } else {
                setReceiptPreview(null)
            }
        }
    }

    const fetchBranchPayees = useCallback(async () => {
        setLoadingPayees(true)
        try {
            const res = await memberApi.getBranchPayees()
            if (res.success) setBranchPayees(res.data)
        } catch (err) {
            console.error('Failed to fetch branch payees:', err)
        } finally {
            setLoadingPayees(false)
        }
    }, [])

    // Always fetch payees when the upload modal opens
    useEffect(() => {
        if (showUploadModal) {
            fetchBranchPayees()
        }
    }, [showUploadModal, fetchBranchPayees])

    const handleUploadReceipt = async () => {
        if (!receiptFile || !uploadPayment) return
        if (!payToUserId) {
            showToast('error', 'Please select who to pay to.')
            return
        }
        setSubmitting(true)
        try {
            const formData = new FormData()
            formData.append('receipt', receiptFile)
            formData.append('payment_date', paymentDate)
            formData.append('pay_to_role', payToRole)
            if (payToUserId) formData.append('pay_to_user_id', payToUserId)
            const res = await memberApi.uploadReceipt(uploadPayment.id, formData)
            if (res.success) {
                showToast('success', res.message)
                setShowUploadModal(false)
                setReceiptFile(null)
                setReceiptPreview(null)
                await fetchData()
            }
        } catch (err) {
            console.error('Upload receipt error:', err.response?.data || err)
            const errors = err.response?.data?.errors
            if (errors) {
                const firstError = Object.values(errors).flat()[0]
                showToast('error', firstError)
            } else {
                showToast('error', err.response?.data?.message ?? 'Failed to upload receipt. Please try again.')
            }
        } finally {
            setSubmitting(false)
        }
    }

    // ── Helpers ──

    const getStatusBadge = (status) => {
        const map = {
            pending_payment: { label: 'Pending Payment', icon: Clock, cls: 'warning' },
            pending_verification: { label: 'Under Review', icon: AlertCircle, cls: 'info' },
            approved: { label: 'Approved', icon: CheckCircle, cls: 'success' },
            rejected: { label: 'Rejected', icon: XCircle, cls: 'danger' },
            cancelled: { label: 'Cancelled', icon: Ban, cls: 'neutral' },
        }
        const s = map[status] || { label: status, icon: Clock, cls: 'warning' }
        const Icon = s.icon
        return (
            <span className={`payment-status-badge ${s.cls}`}>
                <Icon size={14} />
                {s.label}
            </span>
        )
    }

    const formatDate = (d) => {
        if (!d) return ''
        return new Date(d).toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' })
    }

    const formatCurrency = (amount) => `₱${Number(amount).toLocaleString('en-PH', { minimumFractionDigits: 2 })}`

    if (loading) {
        return (
            <div className="membership-page">
                <div className="loading-skeleton-grid">
                    {[1, 2, 3].map(i => <div key={i} className="skeleton-card shimmer" />)}
                </div>
            </div>
        )
    }

    // ── Derived State ──

    // The ONE pending payment (if any) — this blocks all other plan selections
    const activePendingPayment = payments.find(p =>
        p.status === 'pending_payment' || p.status === 'pending_verification'
    )

    const currentPlanId = activeMembership?.plan_id
    const daysRemaining = activeMembership?.end_date
        ? Math.max(0, Math.ceil((new Date(activeMembership.end_date) - new Date()) / 86400000))
        : 0

    // What button should each plan card show?
    const getPlanAction = (plan) => {
        // If this plan has the active pending payment
        if (activePendingPayment?.plan_id === plan.id) {
            return { type: 'active-pending', label: activePendingPayment.status === 'pending_verification' ? 'Under Review' : 'Awaiting Receipt' }
        }
        // If there's a pending payment on a DIFFERENT plan, block this one
        if (activePendingPayment) {
            return { type: 'blocked', label: 'Resolve pending payment first' }
        }
        // Normal states
        if (currentPlanId === plan.id) return { type: 'renew', label: 'Renew Plan' }
        if (activeMembership) return { type: 'upgrade', label: 'Switch Plan' }
        return { type: 'select', label: 'Select Plan' }
    }

    // Payments to show as needing action (receipt upload)
    const pendingReceiptPayments = payments.filter(p => p.status === 'pending_payment' || p.status === 'rejected')

    return (
        <motion.div className="membership-page" initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.4 }}>
            {/* Header */}
            <div className="membership-header">
                <div>
                    <h1>Membership Plans</h1>
                    <p>Choose a plan and start your fitness journey</p>
                </div>
            </div>

            {/* Current Plan Banner */}
            {activeMembership && (
                <div className="current-plan-banner">
                    <div className="cpb-info">
                        <CheckCircle size={20} />
                        <div>
                            <strong>Current Plan: {activeMembership.plan?.name}</strong>
                            <span>{daysRemaining} days remaining • Expires {formatDate(activeMembership.end_date)}</span>
                        </div>
                    </div>
                    <span className="cpb-badge active">Active</span>
                </div>
            )}

            {/* Active Pending Payment Notice */}
            {activePendingPayment && (
                <div className={`pending-payment-notice ${activePendingPayment.status === 'pending_verification' ? 'info' : 'warning'}`}>
                    <div className="ppn-content">
                        {activePendingPayment.status === 'pending_verification' ? (
                            <AlertCircle size={20} />
                        ) : (
                            <Clock size={20} />
                        )}
                        <div className="ppn-text">
                            <strong>
                                {activePendingPayment.status === 'pending_verification'
                                    ? `Your payment for "${activePendingPayment.plan?.name}" is under admin review.`
                                    : `You have a pending payment for "${activePendingPayment.plan?.name}". Upload your receipt to proceed.`
                                }
                            </strong>
                            <span>
                                {activePendingPayment.status === 'pending_verification'
                                    ? 'Once approved, your membership will be activated.'
                                    : 'Pay at the gym counter, then upload your receipt here.'
                                }
                            </span>
                        </div>
                    </div>
                    <div className="ppn-actions">
                        {activePendingPayment.status === 'pending_payment' && (
                            <>
                                <button
                                    className="ppn-upload-btn"
                                    onClick={() => { setUploadPayment(activePendingPayment); setPayToRole('staff'); setPayToUserId(null); fetchBranchPayees(); setShowUploadModal(true) }}
                                >
                                    <Upload size={14} /> Upload Receipt
                                </button>
                                <button
                                    className="ppn-cancel-btn"
                                    onClick={() => setShowCancelModal(activePendingPayment)}
                                >
                                    <X size={14} /> Cancel
                                </button>
                            </>
                        )}
                    </div>
                </div>
            )}

            {/* Plans Grid */}
            <div className="plans-grid">
                {plans.map((plan, idx) => {
                    const action = getPlanAction(plan)
                    const isCurrentPlan = currentPlanId === plan.id
                    const isActivePending = action.type === 'active-pending'
                    return (
                        <motion.div
                            key={plan.id}
                            className={`plan-card ${isActivePending ? 'has-pending' : ''} ${isCurrentPlan ? 'current-plan' : ''} ${action.type === 'blocked' ? 'blocked' : ''}`}
                            initial={{ opacity: 0, y: 20 }}
                            animate={{ opacity: 1, y: 0 }}
                            transition={{ delay: idx * 0.1 }}
                        >
                            {isCurrentPlan && !isActivePending && (
                                <div className="current-plan-ribbon">Current Plan</div>
                            )}
                            {isActivePending && (
                                <div className="pending-plan-ribbon">
                                    {activePendingPayment.status === 'pending_verification' ? 'Under Review' : 'Payment Pending'}
                                </div>
                            )}
                            <div className="plan-card-header">
                                <h3>{plan.name}</h3>
                                <span className="plan-duration">{plan.duration_in_days} days</span>
                            </div>
                            <div className="plan-card-price">
                                <span className="price-amount">{formatCurrency(plan.price)}</span>
                            </div>
                            {plan.description && <p className="plan-card-desc">{plan.description}</p>}
                            <div className="plan-card-features">
                                {(plan.features && plan.features.length > 0
                                    ? plan.features
                                    : ['Full gym access', 'Equipment usage', 'Locker room access']
                                ).map((feat, fi) => (
                                    <div key={fi} className="feature-item"><CheckCircle size={16} /> {feat}</div>
                                ))}
                            </div>

                            {/* Button logic based on state */}
                            {action.type === 'active-pending' ? (
                                <button className="plan-select-btn pending" disabled>
                                    <Clock size={16} /> {action.label}
                                </button>
                            ) : action.type === 'blocked' ? (
                                <button className="plan-select-btn blocked" disabled>
                                    <Ban size={16} /> {action.label}
                                </button>
                            ) : (
                                <button
                                    className={`plan-select-btn ${action.type === 'renew' ? 'renew' : action.type === 'upgrade' ? 'upgrade' : ''}`}
                                    onClick={() => {
                                        if (activeMembership) {
                                            setShowConfirmPlan(plan)
                                        } else {
                                            handleSelectPlan(plan)
                                        }
                                    }}
                                    disabled={submitting}
                                >
                                    {action.type === 'renew' ? <RefreshCw size={16} /> : action.type === 'upgrade' ? <ArrowUpCircle size={16} /> : <CreditCard size={16} />}
                                    {submitting ? 'Processing...' : action.label}
                                </button>
                            )}
                        </motion.div>
                    )
                })}
            </div>

            {/* Payments with action needed (rejected) */}
            {pendingReceiptPayments.filter(p => p.status === 'rejected').length > 0 && (
                <div className="pending-payments-banner danger">
                    <AlertCircle size={20} />
                    <span>You have rejected payment(s) that need a new receipt upload. Check the transaction history below.</span>
                </div>
            )}

            {/* Transaction History */}
            <div className="payment-history-section">
                <h2>Transaction History</h2>
                {payments.length === 0 ? (
                    <div className="empty-payments">
                        <FileText size={48} />
                        <p>No transactions yet. Select a plan above to get started!</p>
                    </div>
                ) : (
                    <div className="payment-history-table">
                        <div className="payment-table-header">
                            <span>PLAN</span>
                            <span>AMOUNT</span>
                            <span>DATE</span>
                            <span>PAID TO</span>
                            <span>STATUS</span>
                            <span>ACTIONS</span>
                        </div>
                        {payments.map(payment => (
                            <div key={payment.id} className="payment-table-row">
                                <span className="payment-plan-name">{payment.plan?.name ?? 'Unknown'}</span>
                                <span className="payment-amount">{formatCurrency(payment.amount)}</span>
                                <span className="payment-date">{formatDate(payment.payment_date)}</span>
                                <span className="payment-paid-to">
                                    {payment.pay_to_role ? (
                                        <span className="paid-to-info">
                                            <span className="paid-to-role">{payment.pay_to_role === 'manager' ? 'Branch Manager' : 'Staff'}</span>
                                            {payment.pay_to_user?.name && <span className="paid-to-name">{payment.pay_to_user.name}</span>}
                                        </span>
                                    ) : (
                                        <span className="paid-to-none">—</span>
                                    )}
                                </span>
                                <span>{getStatusBadge(payment.status)}</span>
                                <span className="payment-actions">
                                    {payment.status === 'pending_payment' && (
                                        <>
                                            <button
                                                className="upload-receipt-btn"
                                                onClick={() => { setUploadPayment(payment); setPayToRole('staff'); setPayToUserId(null); fetchBranchPayees(); setShowUploadModal(true) }}
                                            >
                                                <Upload size={14} /> Upload Receipt
                                            </button>
                                            <button
                                                className="cancel-payment-btn"
                                                onClick={() => setShowCancelModal(payment)}
                                            >
                                                <X size={14} /> Cancel
                                            </button>
                                        </>
                                    )}
                                    {payment.status === 'rejected' && (
                                        <button
                                            className="upload-receipt-btn"
                                            onClick={() => { setUploadPayment(payment); setPayToRole('staff'); setPayToUserId(null); fetchBranchPayees(); setShowUploadModal(true) }}
                                        >
                                            <Upload size={14} /> Re-upload Receipt
                                        </button>
                                    )}
                                    {payment.status === 'approved' && (
                                        <button
                                            className="view-receipt-btn"
                                            onClick={() => setShowApprovedModal(payment)}
                                        >
                                            <CheckCircle size={14} /> View Details
                                        </button>
                                    )}
                                    {payment.status === 'rejected' && payment.admin_notes && (
                                        <span className="rejection-note" title={payment.admin_notes}>
                                            <AlertCircle size={14} /> {payment.admin_notes}
                                        </span>
                                    )}
                                </span>
                            </div>
                        ))}
                    </div>
                )}
            </div>

            {/* ─── MODALS ─── */}

            {/* Confirm Plan Selection (renew/upgrade) */}
            {showConfirmPlan && createPortal(
                <div className="modal-overlay" onClick={() => setShowConfirmPlan(null)}>
                    <motion.div
                        className="modal-container confirm-plan-modal"
                        onClick={(e) => e.stopPropagation()}
                        initial={{ opacity: 0, scale: 0.95 }}
                        animate={{ opacity: 1, scale: 1 }}
                    >
                        <div className="confirm-plan-content">
                            <div className="confirm-plan-icon">
                                {currentPlanId === showConfirmPlan.id
                                    ? <RefreshCw size={48} />
                                    : <ArrowUpCircle size={48} />
                                }
                            </div>
                            <h2>
                                {currentPlanId === showConfirmPlan.id ? 'Renew Your Plan?' : 'Switch Plan?'}
                            </h2>
                            <p className="confirm-plan-desc">
                                {currentPlanId === showConfirmPlan.id ? (
                                    <>You are renewing your <strong>{showConfirmPlan.name}</strong> plan. Your current membership will be replaced with a fresh {showConfirmPlan.duration_in_days}-day period after admin approval.</>
                                ) : (
                                    <>You are switching from <strong>{activeMembership?.plan?.name}</strong> to <strong>{showConfirmPlan.name}</strong>. Your current plan will be replaced after admin approval.</>
                                )}
                            </p>
                            <div className="confirm-plan-price">
                                {formatCurrency(showConfirmPlan.price)}
                                <span className="confirm-plan-duration">for {showConfirmPlan.duration_in_days} days</span>
                            </div>
                            <div className="confirm-plan-steps">
                                <div className="step"><span className="step-num">1</span> Pay at the counter</div>
                                <div className="step"><span className="step-num">2</span> Upload receipt</div>
                                <div className="step"><span className="step-num">3</span> Admin approves</div>
                                <div className="step"><span className="step-num">4</span> Membership activated</div>
                            </div>
                            <div className="confirm-plan-actions">
                                <button className="cancel-btn" onClick={() => setShowConfirmPlan(null)}>Cancel</button>
                                <button
                                    className="submit-btn"
                                    onClick={() => handleSelectPlan(showConfirmPlan)}
                                    disabled={submitting}
                                >
                                    {submitting ? 'Processing...' : 'Confirm & Proceed'}
                                </button>
                            </div>
                        </div>
                    </motion.div>
                </div>,
                document.body
            )}

            {/* Cancel Payment Confirmation */}
            {showCancelModal && createPortal(
                <div className="modal-overlay" onClick={() => setShowCancelModal(null)}>
                    <motion.div
                        className="modal-container cancel-payment-modal"
                        onClick={(e) => e.stopPropagation()}
                        initial={{ opacity: 0, scale: 0.95 }}
                        animate={{ opacity: 1, scale: 1 }}
                    >
                        <div className="cancel-modal-content">
                            <div className="cancel-modal-icon">
                                <Ban size={48} />
                            </div>
                            <h2>Cancel This Payment?</h2>
                            <p className="cancel-modal-desc">
                                This will cancel your pending payment for <strong>{showCancelModal.plan?.name}</strong> ({formatCurrency(showCancelModal.amount)}).
                                You&apos;ll be able to select a different plan afterwards.
                            </p>
                            <div className="cancel-modal-actions">
                                <button className="cancel-btn" onClick={() => setShowCancelModal(null)}>Go Back</button>
                                <button
                                    className="cancel-confirm-btn"
                                    onClick={() => handleCancelPayment(showCancelModal)}
                                    disabled={submitting}
                                >
                                    <Ban size={16} />
                                    {submitting ? 'Cancelling...' : 'Yes, Cancel Payment'}
                                </button>
                            </div>
                        </div>
                    </motion.div>
                </div>,
                document.body
            )}

            {/* Upload Receipt Modal */}
            {showUploadModal && uploadPayment && createPortal(
                <div className="modal-overlay" onClick={() => setShowUploadModal(false)}>
                    <motion.div
                        className="modal-container upload-receipt-modal"
                        onClick={(e) => e.stopPropagation()}
                        initial={{ opacity: 0, scale: 0.95 }}
                        animate={{ opacity: 1, scale: 1 }}
                    >
                        <div className="modal-header-simple">
                            <h2>Upload Payment Receipt</h2>
                            <button className="close-modal-btn" onClick={() => setShowUploadModal(false)}>
                                <X size={20} />
                            </button>
                        </div>

                        <div className="modal-body-scroll">
                            <div className="receipt-plan-info">
                                <div className="receipt-plan-detail">
                                    <span className="label">Plan</span>
                                    <span className="value">{uploadPayment.plan?.name}</span>
                                </div>
                                <div className="receipt-plan-detail">
                                    <span className="label">Amount Due</span>
                                    <span className="value price">{formatCurrency(uploadPayment.amount)}</span>
                                </div>
                            </div>

                            {uploadPayment.status === 'rejected' && uploadPayment.admin_notes && (
                                <div className="rejection-reason-box">
                                    <AlertCircle size={18} />
                                    <div>
                                        <strong>Previous submission rejected:</strong>
                                        <p>{uploadPayment.admin_notes}</p>
                                    </div>
                                </div>
                            )}

                            <div className="upload-instructions">
                                <h4>Instructions:</h4>
                                <ol>
                                    <li>Pay the amount at the gym counter (Cash only)</li>
                                    <li>Take a photo of your receipt</li>
                                    <li>Select who to submit your payment to</li>
                                    <li>Upload the receipt image below</li>
                                    <li>Wait for approval</li>
                                </ol>
                            </div>

                            <div className="form-group">
                                <label>Payment Date</label>
                                <input
                                    type="date"
                                    value={paymentDate}
                                    onChange={(e) => setPaymentDate(e.target.value)}
                                    className="form-input"
                                />
                            </div>

                            <div className="form-group">
                                <label>Pay To</label>
                                <div className="pay-to-role-options">
                                    {['staff', 'manager'].map(role => (
                                        <button
                                            key={role}
                                            type="button"
                                            className={`pay-to-role-btn ${payToRole === role ? 'active' : ''}`}
                                            onClick={() => { setPayToRole(role); setPayToUserId(null) }}
                                        >
                                            {role === 'manager' ? 'Branch Manager' : 'Staff'}
                                        </button>
                                    ))}
                                </div>
                            </div>

                            {payToRole === 'manager' && (
                                <div className="form-group">
                                    <label>Select Branch Manager</label>
                                    {loadingPayees ? (
                                        <div className="payee-loading">Loading branch managers...</div>
                                    ) : branchPayees.managers.length === 0 ? (
                                        <div className="payee-empty">No branch manager found for your branch.</div>
                                    ) : (
                                        <div className="payee-list">
                                            {branchPayees.managers.map(mgr => (
                                                <button
                                                    key={mgr.id}
                                                    type="button"
                                                    className={`payee-option ${payToUserId === mgr.id ? 'selected' : ''}`}
                                                    onClick={() => setPayToUserId(mgr.id)}
                                                >
                                                    <div className="payee-avatar">
                                                        {mgr.avatar_url ? <img src={mgr.avatar_url} alt={mgr.name} /> : mgr.name?.charAt(0)?.toUpperCase()}
                                                    </div>
                                                    <div className="payee-info">
                                                        <span className="payee-name">{mgr.name}</span>
                                                        <span className="payee-email">{mgr.email}</span>
                                                    </div>
                                                    {payToUserId === mgr.id && <CheckCircle size={16} className="payee-check" />}
                                                </button>
                                            ))}
                                        </div>
                                    )}
                                </div>
                            )}

                            {payToRole === 'staff' && (
                                <div className="form-group">
                                    <label>Select Staff Member</label>
                                    {loadingPayees ? (
                                        <div className="payee-loading">Loading staff members...</div>
                                    ) : branchPayees.staff.length === 0 ? (
                                        <div className="payee-empty">No staff found for your branch.</div>
                                    ) : (
                                        <div className="payee-list">
                                            {branchPayees.staff.map(s => (
                                                <button
                                                    key={s.id}
                                                    type="button"
                                                    className={`payee-option ${payToUserId === s.id ? 'selected' : ''}`}
                                                    onClick={() => setPayToUserId(s.id)}
                                                >
                                                    <div className="payee-avatar">
                                                        {s.avatar_url ? <img src={s.avatar_url} alt={s.name} /> : s.name?.charAt(0)?.toUpperCase()}
                                                    </div>
                                                    <div className="payee-info">
                                                        <span className="payee-name">{s.name}</span>
                                                        <span className="payee-email">{s.email}</span>
                                                    </div>
                                                    {payToUserId === s.id && <CheckCircle size={16} className="payee-check" />}
                                                </button>
                                            ))}
                                        </div>
                                    )}
                                </div>
                            )}

                            <div className="form-group">
                                <label>Receipt Image (JPG, PNG or PDF, max 5MB)</label>
                                <div
                                    className={`receipt-dropzone ${receiptFile ? 'has-file' : ''}`}
                                    onClick={() => document.getElementById('receipt-file-input').click()}
                                >
                                    {receiptPreview ? (
                                        <img src={receiptPreview} alt="Receipt preview" className="receipt-preview-img" />
                                    ) : receiptFile ? (
                                        <div className="receipt-file-info">
                                            <FileText size={32} />
                                            <span>{receiptFile.name}</span>
                                        </div>
                                    ) : (
                                        <div className="dropzone-placeholder">
                                            <Camera size={32} />
                                            <p>Click to upload receipt</p>
                                            <span>JPG, PNG or PDF</span>
                                        </div>
                                    )}
                                    <input
                                        id="receipt-file-input"
                                        type="file"
                                        accept="image/jpeg,image/png,application/pdf"
                                        onChange={handleFileChange}
                                        style={{ display: 'none' }}
                                    />
                                </div>
                            </div>
                        </div>

                        <div className="modal-footer">
                            <button className="cancel-btn" onClick={() => setShowUploadModal(false)}>Cancel</button>
                            <button
                                className="submit-btn"
                                onClick={handleUploadReceipt}
                                disabled={!receiptFile || submitting}
                            >
                                {submitting ? 'Uploading...' : 'Submit Receipt'}
                            </button>
                        </div>
                    </motion.div>
                </div>,
                document.body
            )}

            {/* Approved Payment Modal */}
            {showApprovedModal && createPortal(
                <div className="modal-overlay" onClick={() => setShowApprovedModal(null)}>
                    <motion.div
                        className="modal-container approved-receipt-modal"
                        onClick={(e) => e.stopPropagation()}
                        initial={{ opacity: 0, scale: 0.95 }}
                        animate={{ opacity: 1, scale: 1 }}
                    >
                        <div className="approved-receipt-content">
                            <div className="approved-icon-circle">
                                <CheckCircle size={48} />
                            </div>
                            <h2>Payment Approved!</h2>
                            <p className="approved-subtitle">Your membership has been activated</p>

                            <div className="approved-details">
                                <div className="detail-row">
                                    <span>Plan</span>
                                    <strong>{showApprovedModal.plan?.name}</strong>
                                </div>
                                <div className="detail-row">
                                    <span>Amount Paid</span>
                                    <strong>{formatCurrency(showApprovedModal.amount)}</strong>
                                </div>
                                <div className="detail-row">
                                    <span>Payment Date</span>
                                    <strong>{formatDate(showApprovedModal.payment_date)}</strong>
                                </div>
                                <div className="detail-row">
                                    <span>Approved On</span>
                                    <strong>{formatDate(showApprovedModal.reviewed_at)}</strong>
                                </div>
                            </div>

                            {showApprovedModal.receipt_image && (
                                <div className="approved-receipt-image">
                                    <img src={showApprovedModal.receipt_image} alt="Receipt" />
                                </div>
                            )}

                            <button className="close-approved-btn" onClick={() => setShowApprovedModal(null)}>
                                Close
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
                        className={`membership-toast ${toast.type}`}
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

export default MemberMembership
