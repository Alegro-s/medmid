import Sidebar from './Sidebar'

export default function Layout({ children }) {
  return (
    <div className="flex min-h-screen bg-transparent">
      <Sidebar />
      <main className="flex-1 p-6 md:p-8 overflow-auto">
        <div className="app-surface px-4 py-3 mb-4 flex items-center justify-between">
          <div>
            <h2 className="text-main font-semibold">Рабочее пространство врача</h2>
            <p className="text-muted text-sm">Актуальные данные и быстрые действия</p>
          </div>
        </div>
        <div className="max-w-7xl mx-auto space-y-4">{children}</div>
      </main>
    </div>
  )
}