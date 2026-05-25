import { Link, useLocation } from 'react-router-dom'
import { useRole } from '../lib/RoleContext'
import {
  ROLE_LABELS,
  canManageDepartmentReports,
  canEditWorkload,
  canViewInstitutionDashboard,
  canConfigureAlerts,
  canViewAdminConsole,
} from '../lib/roles'
import BrandMark from './BrandMark'
import {
  IconDashboard,
  IconStaff,
  IconWorkload,
  IconReports,
  IconInstitution,
  IconAdmin,
  IconBell,
  IconSettings,
} from './icons'

function NavGroup({ title, children }) {
  return (
    <div className="nav-group">
      {title && <p className="nav-group-label">{title}</p>}
      <ul className="sidebar-nav-list">{children}</ul>
    </div>
  )
}

function NavItem({ path, label, Icon, active, onClose }) {
  return (
    <li>
      <Link
        to={path}
        onClick={onClose}
        className={`sidebar-nav-link ${active ? 'sidebar-nav-link-active' : ''}`}
      >
        <span className="sidebar-nav-icon">
          <Icon size={22} />
        </span>
        <span className="sidebar-nav-label">{label}</span>
      </Link>
    </li>
  )
}

export default function Sidebar({ open = false, onClose }) {
  const location = useLocation()
  const { role } = useRole()

  const isActive = (path) => location.pathname === path

  const workItems = [
    { path: '/', label: 'Дашборд', Icon: IconDashboard },
    ...(canViewInstitutionDashboard(role)
      ? [{ path: '/institution', label: 'Учреждение', Icon: IconInstitution }]
      : []),
    { path: '/staff', label: 'Коллеги', Icon: IconStaff },
  ]

  const dataItems = [
    ...(canEditWorkload(role) ? [{ path: '/workload', label: 'Загруженность', Icon: IconWorkload }] : []),
    ...(canManageDepartmentReports(role)
      ? [{ path: '/reports', label: 'Отчёты', Icon: IconReports }]
      : []),
    ...(canConfigureAlerts(role) ? [{ path: '/alerts', label: 'Пороги KPI', Icon: IconBell }] : []),
  ]

  const systemItems = [
    ...(canViewAdminConsole(role) ? [{ path: '/admin-console', label: 'Админ', Icon: IconAdmin }] : []),
  ]

  return (
    <aside className={`app-sidebar ${open ? 'app-sidebar-open' : ''}`}>
      <div className="sidebar-brand">
        <BrandMark variant="sidebar" />
        <p className="sidebar-role-line">{ROLE_LABELS[role] ?? role}</p>
      </div>

      <nav className="sidebar-nav">
        <NavGroup title="Работа">
          {workItems.map((item) => (
            <NavItem key={item.path} {...item} active={isActive(item.path)} onClose={onClose} />
          ))}
        </NavGroup>

        {dataItems.length > 0 && (
          <NavGroup title="Данные">
            {dataItems.map((item) => (
              <NavItem key={item.path} {...item} active={isActive(item.path)} onClose={onClose} />
            ))}
          </NavGroup>
        )}

        {systemItems.length > 0 && (
          <NavGroup title="Система">
            {systemItems.map((item) => (
              <NavItem key={item.path} {...item} active={isActive(item.path)} onClose={onClose} />
            ))}
          </NavGroup>
        )}
      </nav>

      <div className="sidebar-footer">
        <Link
          to="/settings"
          onClick={onClose}
          className={`sidebar-nav-link sidebar-footer-link ${isActive('/settings') ? 'sidebar-nav-link-active' : ''}`}
        >
          <span className="sidebar-nav-icon">
            <IconSettings size={22} />
          </span>
          <span className="sidebar-nav-label">Настройки</span>
        </Link>
      </div>
    </aside>
  )
}
