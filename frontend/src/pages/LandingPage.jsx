import { useState, useEffect } from 'react'
import { useNavigate } from 'react-router-dom'
import { motion } from 'framer-motion'
import { ChevronRight } from 'lucide-react'
import './LandingPage.css'

function LandingPage() {
  const navigate = useNavigate()
  const [showPreloader, setShowPreloader] = useState(true)
  const [preloaderExiting, setPreloaderExiting] = useState(false)

  useEffect(() => {
    if (!showPreloader) return
    // Start exit animation after 2.5s (enough time to see the full animation)
    const exitTimer = setTimeout(() => setPreloaderExiting(true), 2500)
    // Fully remove preloader after exit animation completes (0.6s fade)
    const removeTimer = setTimeout(() => {
      setShowPreloader(false)
    }, 3100)
    return () => { clearTimeout(exitTimer); clearTimeout(removeTimer) }
  }, [showPreloader])

  return (
    <div className="landing-page">
      {/* Preloader */}
      {showPreloader && (
        <div className={`landing-preloader ${preloaderExiting ? 'landing-preloader--exit' : ''}`}>
          <div className="landing-preloader__content">
            <div className="landing-preloader__logo-ring">
              <img src="/Images/gymflowlogonew.svg" alt="GymFlow" className="landing-preloader__logo" />
            </div>
            <div className="landing-preloader__text">
              <span className="landing-preloader__brand">GymFlow</span>
              <span className="landing-preloader__tagline">Elevate Your Peak Performance</span>
            </div>
            <div className="landing-preloader__bar">
              <div className="landing-preloader__bar-fill"></div>
            </div>
          </div>
        </div>
      )}
      {/* Navigation */}
      <nav className="landing-nav">
        <div className="landing-nav-inner">
          <div className="landing-logo" onClick={() => navigate('/')}>
            <img src="/Images/gymflowlogonew.svg" alt="GymFlow" className="landing-logo-img" />
            <span className="landing-logo-text">GymFlow</span>
          </div>
          <div className="landing-nav-links">
            <a href="#features">Features</a>
            <a href="#roles">Portals</a>
          </div>
          <div className="landing-nav-actions">
            <button className="landing-btn-outline" onClick={() => navigate('/member/login')}>Sign In</button>
            <button className="landing-btn-primary" onClick={() => navigate('/member/register')}>Get Started</button>
          </div>
        </div>
      </nav>

      {/* Hero Section */}
      <section className="landing-hero">
        <div className="landing-hero-bg-image">
          <img src="/Images/landing-page.jpg" alt="GymFlow Landing" className="landing-hero-img" />
          <div className="landing-hero-overlay"></div>
        </div>
        <motion.div
          className="landing-hero-content"
          initial={{ opacity: 0, y: 30 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.7 }}
        >
          <h1 className="landing-hero-title">
            Elevate Your Gym's<br /><span className="landing-hero-highlight">Peak Performance</span>
          </h1>
          <p className="landing-hero-subtitle">
            Streamline operations, manage members, track attendance, and grow your fitness business with one powerful platform.
          </p>
          <div className="landing-hero-buttons">
            <button className="landing-btn-hero-primary" onClick={() => navigate('/member/register')}>
              Start Free Today <ChevronRight size={18} />
            </button>
            <button className="landing-btn-hero-secondary" onClick={() => navigate('/member/login')}>
              Sign In
            </button>
          </div>
        </motion.div>
      </section>

      {/* Features Section */}
      <section className="landing-features" id="features">
        <motion.div
          className="landing-section-header"
          initial={{ opacity: 0, y: 20 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true }}
          transition={{ duration: 0.5 }}
        >
          <span className="landing-section-badge">Features</span>
          <h2>Everything You Need to Run Your Gym</h2>
          <p>Powerful tools designed for modern fitness businesses</p>
        </motion.div>
        <div className="landing-features-grid">
          {[
            { title: 'Member Management', desc: 'Track memberships, profiles, and engagement all in one place.' },
            { title: 'Attendance Tracking', desc: 'Real-time check-in/check-out with automated time logging.' },
            { title: 'Reports & Analytics', desc: 'Sales analytics, revenue tracking, and operational insights.' },
            { title: 'Plan Management', desc: 'Create and manage membership plans with flexible pricing.' },
            { title: 'Multi-Branch Support', desc: 'Manage multiple gym locations from a single dashboard.' },
            { title: 'Role-Based Access', desc: 'Admin, staff, manager, and member portals with secure access.' },
          ].map((feature, i) => (
            <motion.div
              key={i}
              className="landing-feature-card"
              initial={{ opacity: 0, y: 20 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true }}
              transition={{ duration: 0.4, delay: i * 0.1 }}
            >
              <h3>{feature.title}</h3>
              <p>{feature.desc}</p>
            </motion.div>
          ))}
        </div>
      </section>

      {/* Role Portals Section */}
      <section className="landing-roles" id="roles">
        <motion.div
          className="landing-section-header"
          initial={{ opacity: 0, y: 20 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true }}
          transition={{ duration: 0.5 }}
        >
          <span className="landing-section-badge">Portals</span>
          <h2>Access Your Dashboard</h2>
          <p>Choose your role to get started</p>
        </motion.div>
        <div className="landing-roles-grid">
          {[
            { role: 'Staff', desc: 'Handle daily operations — attendance, member check-ins, and reports.', path: '/staff/login' },
            { role: 'Branch Manager', desc: 'Oversee your branch — staff, members, attendance, and performance.', path: '/manager/login' },
            { role: 'Member', desc: 'View your membership, track attendance, and manage your profile.', path: '/member/login' },
          ].map((item, i) => (
            <motion.div
              key={i}
              className="landing-role-card"
              initial={{ opacity: 0, y: 20 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true }}
              transition={{ duration: 0.4, delay: i * 0.1 }}
              onClick={() => navigate(item.path)}
            >
              <h3>{item.role}</h3>
              <p>{item.desc}</p>
              <span className="landing-role-link">
                Go to {item.role} Portal <ChevronRight size={16} />
              </span>
            </motion.div>
          ))}
        </div>
      </section>

      {/* CTA Section */}
      <section className="landing-cta">
        <motion.div
          className="landing-cta-content"
          initial={{ opacity: 0, y: 20 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true }}
          transition={{ duration: 0.5 }}
        >
          <h2>Ready to Transform Your Gym?</h2>
          <p>Join thousands of fitness businesses already using GymFlow to streamline their operations.</p>
          <div className="landing-cta-buttons">
            <button className="landing-btn-cta-primary" onClick={() => navigate('/member/register')}>
              Create Free Account <ChevronRight size={18} />
            </button>
            <button className="landing-btn-cta-secondary" onClick={() => navigate('/member/login')}>
              Sign In
            </button>
          </div>
        </motion.div>
      </section>

      {/* Footer */}
      <footer className="landing-footer">
        <div className="landing-footer-inner">
          <div className="landing-footer-brand">
            <div className="landing-logo">
              <img src="/Images/gymflowlogonew.svg" alt="GymFlow" className="landing-logo-img" />
              <span className="landing-logo-text">GymFlow</span>
            </div>
            <p>Modern gym management platform built for fitness businesses of all sizes.</p>
          </div>
          <div className="landing-footer-links">
            <div className="landing-footer-col">
              <h4>Portals</h4>
              <a onClick={() => navigate('/staff/login')}>Staff</a>
              <a onClick={() => navigate('/manager/login')}>Manager</a>
              <a onClick={() => navigate('/member/login')}>Member</a>
            </div>
            <div className="landing-footer-col">
              <h4>Features</h4>
              <a href="#features">Member Management</a>
              <a href="#features">Attendance</a>
              <a href="#features">Reports</a>
              <a href="#features">Multi-Branch</a>
            </div>
          </div>
        </div>
        <div className="landing-footer-bottom">
          <p>&copy; 2026 GymFlow. All rights reserved.</p>
        </div>
      </footer>
    </div>
  )
}

export default LandingPage
