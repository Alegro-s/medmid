import { useState } from 'react'
import Sidebar from './Sidebar'
import WelcomeTour from './WelcomeTour'
import AnimatedPage from './AnimatedPage'

export default function Layout({ children }) {
  const [sidebarOpen, setSidebarOpen] = useState(false)

  return (
    <div className="app-shell">
      <WelcomeTour />
      <Sidebar open={sidebarOpen} onClose={() => setSidebarOpen(false)} />
      {sidebarOpen && (
        <button
          type="button"
          className="fixed inset-0 z-30 bg-black/30 lg:hidden backdrop-blur-sm"
          aria-label="Закрыть меню"
          onClick={() => setSidebarOpen(false)}
        />
      )}
      <div className="app-main">
        <header className="app-topbar">
          <div>
            <h2 className="text-main font-semibold m-0">Рабочее пространство врача</h2>
            <p className="text-muted text-sm m-0 mt-1">CRM: расписание, пациенты, загруженность</p>
          </div>
          <button
            type="button"
            className="crm-tab lg:hidden px-3"
            onClick={() => setSidebarOpen(true)}
            aria-label="Открыть меню"
          >
            ☰ Меню
          </button>
        </header>
        <AnimatedPage>
          <div className="max-w-7xl mx-auto space-y-4">{children}</div>
        </AnimatedPage>
      </div>
    </div>
  )
}
