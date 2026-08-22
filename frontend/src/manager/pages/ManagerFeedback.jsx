import { motion } from 'framer-motion'
import './ManagerFeedback.css'

function ManagerFeedback() {
  return (
    <motion.div 
      className="mgr-feedback-page"
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.4 }}
    >
      <div className="mgr-feedback-empty">
        <p className="mgr-feedback-no-data">Feedback section coming soon</p>
      </div>
    </motion.div>
  )
}

export default ManagerFeedback
