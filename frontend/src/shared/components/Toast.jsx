import { motion, AnimatePresence } from 'framer-motion'
import { CheckCircle, XCircle, X, Clock } from 'lucide-react'
import './Toast.css'

function Toast({ isVisible, type, title, time, onClose }) {
  return (
    <AnimatePresence>
      {isVisible && (
        <motion.div 
          className="toast"
          initial={{ opacity: 0, y: -20, x: 20 }}
          animate={{ opacity: 1, y: 0, x: 0 }}
          exit={{ opacity: 0, y: -20, x: 20 }}
          transition={{ duration: 0.3 }}
        >
          <div className={`toast-icon ${type}`}>
            {type === 'success' ? (
              <CheckCircle size={24} />
            ) : (
              <XCircle size={24} />
            )}
          </div>
          <div className="toast-content">
            <h4 className="toast-title">{title}</h4>
            <div className="toast-time">
              <Clock size={14} />
              <span>{time}</span>
            </div>
          </div>
          <button className="toast-close" onClick={onClose}>
            <X size={18} />
          </button>
        </motion.div>
      )}
    </AnimatePresence>
  )
}

export default Toast
