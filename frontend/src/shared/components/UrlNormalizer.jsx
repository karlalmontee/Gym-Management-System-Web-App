import { useEffect } from 'react'
import { useLocation, useNavigate } from 'react-router-dom'

function UrlNormalizer() {
  const location = useLocation()
  const navigate = useNavigate()

  useEffect(() => {
    const lower = location.pathname.toLowerCase()
    if (location.pathname !== lower) {
      navigate(lower + location.search + location.hash, { replace: true })
    }
  }, [location.pathname, location.search, location.hash, navigate])

  return null
}

export default UrlNormalizer
