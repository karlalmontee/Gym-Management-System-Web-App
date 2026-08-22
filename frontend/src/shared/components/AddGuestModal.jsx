import { useState } from 'react'
import { X, User, MapPin, Clock, Banknote, CreditCard, QrCode, ChevronLeft, Printer, Mail, Lock, Check, AlertCircle, RotateCcw } from 'lucide-react'
import './AddGuestModal.css'

function AddGuestModal({ isOpen, onClose }) {
  const [step, setStep] = useState('form')
  const [fullName, setFullName] = useState('')
  const [phone, setPhone] = useState('')
  const [email, setEmail] = useState('')
  const [branchLocation, setBranchLocation] = useState('Downtown')
  const [visitPurpose, setVisitPurpose] = useState('Daily Pass')
  const [dayPassEnabled, setDayPassEnabled] = useState(true)
  const [selectedPayment, setSelectedPayment] = useState('')

  const getCurrentTime = () => {
    const now = new Date()
    let hours = now.getHours()
    const minutes = now.getMinutes()
    const ampm = hours >= 12 ? 'PM' : 'AM'
    hours = hours % 12
    hours = hours ? hours : 12
    const minuteStr = minutes < 10 ? '0' + minutes : minutes
    return `${hours}:${minuteStr} ${ampm}`
  }

  const handlePayAndCheckIn = () => {
    if (selectedPayment === 'cash') {
      setStep('success')
    } else if (selectedPayment === 'card') {
      setStep('card')
    } else if (selectedPayment === 'scan') {
      setStep('scan')
    }
  }

  const handleCancelPayment = () => {
    setStep('declined')
  }

  const handleCheckInGuest = () => {
    setStep('success')
  }

  const handleTryAnother = () => {
    setStep('form')
  }

  const handleCancelTransaction = () => {
    resetAndClose()
  }

  const resetAndClose = () => {
    setStep('form')
    setFullName('')
    setPhone('')
    setEmail('')
    setBranchLocation('Downtown')
    setVisitPurpose('Daily Pass')
    setDayPassEnabled(true)
    setSelectedPayment('')
    onClose()
  }

  if (!isOpen) return null

  // QR code pattern for visual representation
  const qrPattern = [
    [1,1,1,1,1,1,1,0],
    [1,0,0,0,0,0,1,0],
    [1,0,1,1,1,0,1,0],
    [1,0,1,1,1,0,1,0],
    [1,0,1,1,1,0,1,0],
    [1,0,0,0,0,0,1,0],
    [1,1,1,1,1,1,1,0],
    [0,0,0,0,0,0,0,0],
  ]

  return (
    <div className="guest-modal-overlay" onClick={resetAndClose}>
      <div onClick={(e) => e.stopPropagation()}>

        {/* Step 1: Add Guest Entry Form */}
        {step === 'form' && (
          <div className="guest-modal">
            <div className="guest-modal-header">
              <h2>Add Guest Entry</h2>
              <button className="guest-modal-close" onClick={resetAndClose}>
                <X size={16} />
              </button>
            </div>

            <div className="guest-modal-body">
              {/* Guest Information Section */}
              <div className="gm-section">
                <div className="gm-section-header">
                  <div className="gm-section-icon green">
                    <User size={14} />
                  </div>
                  <div>
                    <p className="gm-section-title">Guest Infomation</p>
                    <p className="gm-section-subtitle">Personal details for identification and visitor tracking.</p>
                  </div>
                </div>

                <div className="gm-field">
                  <label>Full Name</label>
                  <input
                    type="text"
                    placeholder="e.g. John Doe"
                    value={fullName}
                    onChange={(e) => setFullName(e.target.value)}
                  />
                </div>

                <div className="gm-field-row">
                  <div className="gm-field">
                    <label>Phone Number</label>
                    <input
                      type="text"
                      placeholder="+1 (555) 000-0000"
                      value={phone}
                      onChange={(e) => setPhone(e.target.value)}
                    />
                  </div>
                  <div className="gm-field">
                    <label>Email <span className="gm-optional">(Optional)</span></label>
                    <input
                      type="email"
                      placeholder="john.doe@example.com"
                      value={email}
                      onChange={(e) => setEmail(e.target.value)}
                    />
                  </div>
                </div>
              </div>

              {/* Entry Details Section */}
              <div className="gm-section">
                <div className="gm-section-header">
                  <div className="gm-section-icon green">
                    <MapPin size={14} />
                  </div>
                  <div>
                    <p className="gm-section-title">Entry Details</p>
                    <p className="gm-section-subtitle">Specify the branch and purpose for this guest visit.</p>
                  </div>
                </div>

                <div className="gm-field-row">
                  <div className="gm-field">
                    <label>Branch Location</label>
                    <select value={branchLocation} onChange={(e) => setBranchLocation(e.target.value)}>
                      <option value="Downtown">Downtown</option>
                      <option value="Westside">Westside</option>
                      <option value="Eastside">Eastside</option>
                    </select>
                  </div>
                  <div className="gm-field">
                    <label>Visit Purpose</label>
                    <select value={visitPurpose} onChange={(e) => setVisitPurpose(e.target.value)}>
                      <option value="Daily Pass">Daily Pass</option>
                      <option value="Trial">Trial</option>
                      <option value="Guest">Guest</option>
                    </select>
                  </div>
                </div>
              </div>

              {/* Day Pass Toggle */}
              <div className="gm-daypass-row">
                <div className="gm-daypass-left">
                  <label className="gm-daypass-toggle">
                    <input
                      type="checkbox"
                      checked={dayPassEnabled}
                      onChange={(e) => setDayPassEnabled(e.target.checked)}
                    />
                    <span className="gm-daypass-slider"></span>
                  </label>
                  <div className="gm-daypass-text">
                    <h4>Issue Temporary Day Pass</h4>
                    <p>Valid for 24 hours from check-in</p>
                  </div>
                </div>
                <div className="gm-daypass-right">
                  <div className="gm-time-in">
                    <span className="gm-time-in-label">TIME IN</span>
                    <span className="gm-time-in-value">{getCurrentTime()} <span className="gm-time-in-auto">(Auto)</span></span>
                  </div>
                  <button className="gm-adjust-btn">
                    <RotateCcw size={14} />
                    Adjust
                  </button>
                </div>
              </div>

              {/* Pass Fee */}
              <div className="gm-pass-fee">
                <p className="gm-pass-fee-label">PASS FEE</p>
                <span className="gm-pass-fee-amount">₱15.00<span className="gm-pass-fee-currency">PHP</span></span>
              </div>

              {/* Payment Methods */}
              <p className="gm-payment-label">PAYMENT METHODS</p>
              <div className="gm-payment-methods">
                <div
                  className={`gm-payment-card ${selectedPayment === 'cash' ? 'selected' : ''}`}
                  onClick={() => setSelectedPayment('cash')}
                >
                  <div className="gm-payment-card-icon">
                    <Banknote size={24} />
                  </div>
                  <div className="gm-payment-card-title">Pay with Cash</div>
                  <div className="gm-payment-card-desc">Complete the transaction using physical currency at the front desk.</div>
                </div>

                <div
                  className={`gm-payment-card ${selectedPayment === 'card' ? 'selected' : ''}`}
                  onClick={() => setSelectedPayment('card')}
                >
                  <div className="gm-payment-card-icon">
                    <CreditCard size={24} />
                  </div>
                  <div className="gm-payment-card-title">Pay via Card</div>
                  <div className="gm-payment-card-desc">Securely swipe, insert, or tap any major credit or debit card.</div>
                </div>

                <div
                  className={`gm-payment-card ${selectedPayment === 'scan' ? 'selected' : ''}`}
                  onClick={() => setSelectedPayment('scan')}
                >
                  <div className="gm-payment-card-icon">
                    <QrCode size={24} />
                  </div>
                  <div className="gm-payment-card-title">Scan to Pay</div>
                  <div className="gm-payment-card-desc">Scan a QR code to pay instantly via GCash.</div>
                </div>
              </div>
            </div>

            <div className="guest-modal-footer">
              <button className="gm-cancel-btn" onClick={resetAndClose}>Cancel</button>
              <button
                className="gm-pay-btn"
                onClick={handlePayAndCheckIn}
                disabled={!selectedPayment}
              >
                Pay & Check In
              </button>
            </div>
          </div>
        )}

        {/* Step 2a: Pay via Card Modal */}
        {step === 'card' && (
          <div className="payment-process-modal">
            <button className="payment-process-close" onClick={resetAndClose}>
              <X size={14} />
            </button>

            <div className="payment-process-badge">PROCESSING TRANSACTION</div>
            <h3 className="payment-process-title">Daily Pass</h3>
            <p className="payment-process-amount">₱15.00<span className="pp-currency">PHP</span></p>

            <div className="card-illustration">
              <img src="/Images/Card.png" alt="Card Payment" className="card-illustration-img" />
            </div>

            <p className="payment-process-instruction">Please swipe or insert your card</p>
            <p className="payment-process-desc">Ensure your card is facing the correct direction. The terminal will beep once the transaction is authorized.</p>

            <div className="payment-secure-badge">
              <div className="payment-secure-line"></div>
              <span className="payment-secure-text">
                <Lock size={10} />
                SECURE ENCRYPTED
              </span>
              <div className="payment-secure-line"></div>
            </div>

            <div className="payment-process-actions">
              <button className="pp-cancel-btn" onClick={handleCancelPayment}>
                <ChevronLeft size={16} />
                Cancel Payment
              </button>
              <button className="pp-checkin-btn" onClick={handleCheckInGuest}>
                Check In Guest
              </button>
            </div>
          </div>
        )}

        {/* Step 2b: Scan to Pay Modal */}
        {step === 'scan' && (
          <div className="payment-process-modal">
            <button className="payment-process-close" onClick={resetAndClose}>
              <X size={14} />
            </button>

            <div className="payment-process-badge">PROCESSING TRANSACTION</div>
            <h3 className="payment-process-title">Daily Pass</h3>
            <p className="payment-process-amount">₱15.00<span className="pp-currency">PHP</span></p>

            <div className="qr-illustration">
              <img src="/Images/gcash-qr-code.png" alt="GCash QR Code" className="qr-illustration-img" />
            </div>

            <p className="payment-process-instruction">Scan the QR code to pay</p>
            <p className="payment-process-desc">Open your phone's camera or payment app to complete the transaction.</p>

            <div className="payment-secure-badge">
              <div className="payment-secure-line"></div>
              <span className="payment-secure-text">
                <Lock size={10} />
                SECURE ENCRYPTED
              </span>
              <div className="payment-secure-line"></div>
            </div>

            <div className="payment-process-actions">
              <button className="pp-cancel-btn" onClick={handleCancelPayment}>
                <ChevronLeft size={16} />
                Cancel Payment
              </button>
              <button className="pp-checkin-btn" onClick={handleCheckInGuest}>
                Check In Guest
              </button>
            </div>
          </div>
        )}

        {/* Step 3: Transaction Declined */}
        {step === 'declined' && (
          <div className="declined-modal">
            <div className="declined-icon">
              <div className="declined-icon-inner">
                <AlertCircle size={20} />
              </div>
            </div>
            <h3 className="declined-title">Transaction Declined</h3>
            <p className="declined-desc">The bank or digital wallet provider declined the request. Please ensure sufficient funds or try another method.</p>
            <button className="declined-retry-btn" onClick={handleTryAnother}>
              Try Another Method
            </button>
            <button className="declined-cancel-btn" onClick={handleCancelTransaction}>
              Cancel Transaction
            </button>
          </div>
        )}

        {/* Step 4: Payment Successful */}
        {step === 'success' && (
          <div className="success-modal">
            <button className="success-modal-close" onClick={resetAndClose}>
              <X size={14} />
            </button>
            <div className="success-icon">
              <div className="success-icon-inner">
                <Check size={20} />
              </div>
            </div>
            <h3 className="success-title">Payment Successful</h3>
            <p className="success-desc">Your membership has been updated and is now active.</p>
            <div className="success-details">
              <div className="success-detail-row">
                <span className="success-detail-label">Amount Paid</span>
                <span className="success-detail-value">₱15.00</span>
              </div>
              <div className="success-detail-row">
                <span className="success-detail-label">Paid by</span>
                <span className="success-detail-value">
                  {selectedPayment === 'card' ? 'Card' : selectedPayment === 'scan' ? 'GCash' : 'Cash'}
                </span>
              </div>
              <div className="success-detail-row">
                <span className="success-detail-label">Transaction ID</span>
                <span className="success-detail-value blue">#GF-88291</span>
              </div>
            </div>
            <button className="success-print-btn">
              <Printer size={16} />
              Print Receipt
            </button>
            <button className="success-email-btn" onClick={resetAndClose}>
              <Mail size={14} />
              Send Email
            </button>
          </div>
        )}

      </div>
    </div>
  )
}

export default AddGuestModal
