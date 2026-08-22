import { useState } from 'react'

/**
 * Philippine phone number input with fixed +63 prefix.
 * Accepts: 9XXXXXXXXX (10 digits starting with 9)
 * Stores normalized: +639XXXXXXXXX
 */
function PhoneInput({ value, onChange, id, error }) {
  // Extract the local part from various formats
  const getLocalPart = (val) => {
    if (!val) return ''
    const cleaned = val.replace(/[\s\-\(\)]/g, '')
    if (cleaned.startsWith('+63')) return cleaned.slice(3)
    if (cleaned.startsWith('63')) return cleaned.slice(2)
    if (cleaned.startsWith('0')) return cleaned.slice(1)
    return cleaned
  }

  const [localNumber, setLocalNumber] = useState(getLocalPart(value))

  const handleChange = (e) => {
    // Only allow digits, max 10 chars
    let val = e.target.value.replace(/\D/g, '').slice(0, 10)
    setLocalNumber(val)
    // Normalize to +63 format for parent
    if (val.length > 0) {
      onChange('+63' + val)
    } else {
      onChange('')
    }
  }

  return (
    <div className="phone-input-wrapper">
      <div className="phone-input-container" style={{
        display: 'flex',
        alignItems: 'center',
        border: `1px solid ${error ? '#dc2626' : '#e5e7eb'}`,
        borderRadius: '8px',
        overflow: 'hidden',
        transition: 'border-color 0.2s',
      }}>
        <span style={{
          padding: '12px 12px',
          background: '#f9fafb',
          borderRight: '1px solid #e5e7eb',
          fontSize: '14px',
          fontWeight: 500,
          color: '#374151',
          whiteSpace: 'nowrap',
          userSelect: 'none',
        }}>+63</span>
        <input
          type="tel"
          id={id}
          placeholder="9XX XXX XXXX"
          value={localNumber}
          onChange={handleChange}
          style={{
            flex: 1,
            padding: '12px 16px',
            border: 'none',
            outline: 'none',
            fontSize: '14px',
            background: 'transparent',
          }}
        />
      </div>
      {error && (
        <p style={{ color: '#dc2626', fontSize: '12px', marginTop: '4px' }}>{error}</p>
      )}
    </div>
  )
}

/**
 * Validates a PH mobile number. Accepts:
 * - +639XXXXXXXXX
 * - 09XXXXXXXXX
 * - 9XXXXXXXXX
 * Returns { valid: boolean, normalized: string, error: string }
 */
export function validatePHPhone(value) {
  if (!value || value.trim() === '') {
    return { valid: true, normalized: '', error: '' } // Optional field
  }

  const cleaned = value.replace(/[\s\-\(\)]/g, '')
  let normalized = ''

  if (/^\+639\d{9}$/.test(cleaned)) {
    normalized = cleaned
  } else if (/^09\d{9}$/.test(cleaned)) {
    normalized = '+63' + cleaned.slice(1)
  } else if (/^9\d{9}$/.test(cleaned)) {
    normalized = '+63' + cleaned
  } else if (/^639\d{9}$/.test(cleaned)) {
    normalized = '+' + cleaned
  } else {
    return {
      valid: false,
      normalized: '',
      error: 'Please enter a valid PH mobile number (e.g., 9171234567).'
    }
  }

  return { valid: true, normalized, error: '' }
}

export default PhoneInput
