import { Link, useLocation } from 'react-router-dom'
import { supabase } from '../lib/supabase'

export default function Sidebar() {
  const location = useLocation()

  const handleLogout = async () => {
    await supabase.auth.signOut()
  }

  const navItems = [
    { path: '/', label: 'Дашборд'},
    { path: '/schedule', label: 'Расписание'},
    { path: '/appointment', label: 'Запись на приём' },
  ]

  return (
    <aside className="w-64 bg-gradient-to-b from-blue-800 to-blue-900 text-white flex flex-col shadow-xl">
      <div className="p-6">
        <h1 className="text-2xl font-bold flex items-center gap-2">
          medmid
        </h1>
      </div>
      <nav className="flex-1">
        <ul className="space-y-1">
          {navItems.map((item) => (
            <li key={item.path}>
              <Link
                to={item.path}
                className={`flex items-center gap-3 px-6 py-3 transition ${
                  location.pathname === item.path
                    ? 'bg-blue-700 border-l-4 border-white'
                    : 'hover:bg-blue-700'
                }`}
              >
                <span className="text-xl">{item.icon}</span>
                <span>{item.label}</span>
              </Link>
            </li>
          ))}
        </ul>
      </nav>
      <div className="p-6 border-t border-blue-700">
        <button
          onClick={handleLogout}
          className="flex items-center gap-3 hover:text-blue-200 transition"
        >
        Выйти
        </button>
      </div>
    </aside>
  )
}