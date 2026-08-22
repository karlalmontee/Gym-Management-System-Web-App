import { motion, AnimatePresence } from 'framer-motion'
import './LogoutDialog.css'

function LogoutDialog({ isOpen, onConfirm, onCancel }) {
  return (
    <AnimatePresence>
      {isOpen && (
        <>
          <motion.div 
            className="logout-overlay"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onClick={onCancel}
          />
          <motion.div 
            className="logout-dialog"
            initial={{ opacity: 0, scale: 0.95 }}
            animate={{ opacity: 1, scale: 1 }}
            exit={{ opacity: 0, scale: 0.95 }}
            transition={{ duration: 0.2 }}
          >
            <div className="logout-dialog-icon">
              <img src="/Images/gymflowlogonew.svg" alt="GymFlow" />
            </div>
            <h2>Logging out?</h2>
            <p>Make sure your recent changes are saved before you end your session.</p>
            <div className="logout-dialog-actions">
              <button className="logout-confirm-btn" onClick={onConfirm}>
                Log Out
              </button>
              <button className="logout-cancel-btn" onClick={onCancel}>
                Stay logged in
              </button>
            </div>
          </motion.div>
        </>
      )}
    </AnimatePresence>
  )
}

export default LogoutDialog
