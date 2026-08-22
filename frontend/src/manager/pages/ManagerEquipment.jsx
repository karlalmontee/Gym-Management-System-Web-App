import { motion } from 'framer-motion'
import './ManagerEquipment.css'

function ManagerEquipment() {
  return (
    <motion.div 
      className="mgr-equipment-page"
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.4 }}
    >
      <div className="mgr-equipment-empty">
        <p className="mgr-equipment-no-data">Equipment section coming soon</p>
      </div>
    </motion.div>
  )
}

export default ManagerEquipment
