import { X } from 'lucide-react'
import './LegalModal.css'

const TERMS_CONTENT = `
1. Acceptance of Terms
By accessing and using GymFlow, you agree to be bound by these Terms and Conditions. If you do not agree, please do not use our services.

2. Account Registration
You must provide accurate and complete information when creating an account. You are responsible for maintaining the confidentiality of your login credentials.

3. Membership Plans
All membership plans are subject to the pricing and terms displayed at the time of purchase. GymFlow reserves the right to modify plan details with prior notice.

4. Code of Conduct
Members are expected to follow gym rules, respect staff and other members, and use equipment responsibly. Violations may result in membership suspension or termination.

5. Payment Terms
Membership fees are billed according to the selected plan cycle. Late payments may result in temporary suspension of access until the balance is settled.

6. Cancellation & Refunds
Members may cancel their membership at any time. Refunds are subject to the cancellation policy applicable to the selected plan.

7. Limitation of Liability
GymFlow is not liable for any injuries sustained during gym activities. Members participate in all activities at their own risk.

8. Modifications
GymFlow reserves the right to update these Terms and Conditions at any time. Continued use of the platform constitutes acceptance of the updated terms.
`

const PRIVACY_CONTENT = `
1. Information We Collect
We collect personal information such as your name, email address, phone number, and payment details when you register or use our services.

2. How We Use Your Information
Your information is used to manage your membership, process payments, communicate updates, and improve our services.

3. Data Protection
We implement industry-standard security measures to protect your personal data from unauthorized access, alteration, or disclosure.

4. Information Sharing
We do not sell or share your personal information with third parties, except as required by law or to provide our services (e.g., payment processors).

5. Cookies & Tracking
Our platform may use cookies and similar technologies to enhance user experience and analyze usage patterns.

6. Your Rights
You have the right to access, update, or delete your personal information at any time by contacting our support team or through your account settings.

7. Data Retention
We retain your personal data for as long as your account is active or as needed to provide services and comply with legal obligations.

8. Changes to Privacy Policy
We may update this Privacy Policy periodically. We will notify you of significant changes through the platform or via email.

9. Contact Us
For questions regarding this Privacy Policy, please contact us at support@gymflow.com.
`

function LegalModal({ isOpen, onClose, type = 'terms' }) {
  if (!isOpen) return null

  const title = type === 'terms' ? 'Terms & Conditions' : 'Privacy Policy'
  const content = type === 'terms' ? TERMS_CONTENT : PRIVACY_CONTENT

  return (
    <div className="legal-modal-overlay" onClick={onClose}>
      <div className="legal-modal" onClick={(e) => e.stopPropagation()}>
        <div className="legal-modal-header">
          <h2>{title}</h2>
          <button className="legal-modal-close" onClick={onClose}>
            <X size={20} />
          </button>
        </div>
        <div className="legal-modal-body">
          {content.trim().split('\n\n').map((paragraph, i) => (
            <p key={i} style={paragraph.match(/^\d+\./) ? { fontWeight: 600, marginTop: '16px' } : {}}>
              {paragraph}
            </p>
          ))}
        </div>
        <div className="legal-modal-footer">
          <button className="legal-modal-accept-btn" onClick={onClose}>
            I Understand
          </button>
        </div>
      </div>
    </div>
  )
}

export default LegalModal
