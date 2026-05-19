import { useLocation } from 'react-router-dom'

export default function AnimatedPage({ children }) {
  const location = useLocation()
  return (
    <div key={location.pathname} className="page-enter">
      {children}
    </div>
  )
}
