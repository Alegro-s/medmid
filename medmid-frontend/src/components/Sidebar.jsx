import { Link, useLocation } from 'react-router-dom'
import { supabase } from '../lib/supabase'
import dashboardIcon from '../assets/icons/dashboard.svg'
import scheduleIcon from '../assets/icons/schedule.svg'
import profileIcon from '../assets/icons/profile.svg'

export default function Sidebar() {
  const location = useLocation()

  const handleLogout = async () => {
    await supabase.auth.signOut()
  }

  const navItems = [
    { path: '/', label: 'Дашборд', icon: dashboardIcon },
    { path: '/workload', label: 'Загруженность', icon: dashboardIcon },
    { path: '/schedule', label: 'Расписание', icon: scheduleIcon },
    { path: '/profile', label: 'Профиль', icon: profileIcon },
  ]

  return (
    <aside className="w-72 app-surface border-r-0 rounded-none text-main flex flex-col">
      <div className="p-6 border-b border-slate-200/60">
        <h1 className="text-2xl font-bold tracking-tight">medmid</h1>
        <p className="text-xs text-muted mt-1">Панель медперсонала</p>
      </div>
      <nav className="flex-1">
        <ul className="space-y-1">
          {navItems.map((item) => (
            <li key={item.path}>
              <Link
                to={item.path}
                className={`flex items-center gap-3 px-6 py-3 rounded-r-xl transition ${
                  location.pathname === item.path
                    ? 'bg-blue-50 border-l-4 border-blue-500 text-blue-700'
                    : 'hover:bg-slate-100'
                }`}
              >
                <img src={item.icon} alt="" className="w-5 h-5" />
                <span className="font-medium">{item.label}</span>
              </Link>
            </li>
          ))}
        </ul>
      </nav>
      <div className="p-6 border-t border-slate-200/60">
        <button
          onClick={handleLogout}
          className="w-full text-left px-3 py-2 rounded-lg hover:bg-slate-100 transition"
        >
          Выйти
        </button>
      </div>
    </aside>
  )
}