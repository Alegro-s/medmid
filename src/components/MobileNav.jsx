import { Link, useLocation } from 'react-router-dom'
import { useRole } from '../lib/RoleContext'
import { canManageDepartmentReports } from '../lib/roles'
import { IconDashboard, IconStaff, IconReports, IconSettings } from './icons'

const baseItems = [
  { path: '/', label: 'Главная', Icon: IconDashboard },
  { path: '/staff', label: 'Коллеги', Icon: IconStaff },
]

export default function MobileNav() {
  const location = useLocation()
  const { role } = useRole()

  const items = [
    ...baseItems,
    ...(canManageDepartmentReports(role)
      ? [{ path: '/reports', label: 'Отчёты', Icon: IconReports }]
      : []),
    { path: '/settings', label: 'Настройки', Icon: IconSettings },
  ]

  return (
    <nav className="mobile-bottom-nav" aria-label="Мобильная навигация">
      {items.map(({ path, label, Icon }) => {
        const active = location.pathname === path
        return (
          <Link
            key={path}
            to={path}
            className={`mobile-nav-item ${active ? 'mobile-nav-active' : ''}`}
          >
            <span className="mobile-nav-icon">
              <Icon size={20} />
            </span>
            <span className="mobile-nav-label">{label}</span>
          </Link>
        )
      })}
    </nav>
  )
}
