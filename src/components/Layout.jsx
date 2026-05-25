import { useState } from 'react'
import Sidebar from './Sidebar'
import MobileNav from './MobileNav'
import WelcomeTour from './WelcomeTour'
import AnimatedPage from './AnimatedPage'
import BrandMark from './BrandMark'
import { IconMenu } from './icons'

export default function Layout({ children }) {
  const [sidebarOpen, setSidebarOpen] = useState(false)

  return (
    <div className="app-shell">
      <WelcomeTour />
      <Sidebar open={sidebarOpen} onClose={() => setSidebarOpen(false)} />
      {sidebarOpen && (
        <button
          type="button"
          className="sidebar-scrim"
          aria-label="Закрыть меню"
          onClick={() => setSidebarOpen(false)}
        />
      )}
      <div className="app-main">
        <header className="app-topbar app-topbar-mobile">
          <BrandMark variant="topbar" />
          <button
            type="button"
            className="btn-icon"
            onClick={() => setSidebarOpen(true)}
            aria-label="Открыть меню"
          >
            <IconMenu size={22} />
          </button>
        </header>
        <AnimatedPage>
          <div className="app-content">{children}</div>
        </AnimatedPage>
      </div>
      <MobileNav />
    </div>
  )
}
