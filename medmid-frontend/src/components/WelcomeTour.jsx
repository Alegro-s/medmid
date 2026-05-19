import { useEffect, useState } from 'react'

const STORAGE_KEY = 'medmid_welcome_seen_v1'

export default function WelcomeTour() {
  const [open, setOpen] = useState(false)

  useEffect(() => {
    if (localStorage.getItem(STORAGE_KEY) !== '1') setOpen(true)
  }, [])

  const close = () => {
    localStorage.setItem(STORAGE_KEY, '1')
    setOpen(false)
  }

  if (!open) return null

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 p-4">
      <div className="app-surface max-w-md w-full rounded-xl shadow-lg p-6 space-y-4">
        <h2 className="text-xl font-bold text-main">Добро пожаловать в MedMid</h2>
        <ul className="text-sm text-muted space-y-2 list-disc pl-5">
          <li>Главная — сводка по загруженности</li>
          <li>Записи — календарь, канбан и таблица приёмов</li>
          <li>Загруженность — показатели по дням</li>
          <li>Профиль — личные данные</li>
        </ul>
        <button
          type="button"
          onClick={close}
          className="w-full py-2.5 rounded-lg bg-blue-600 text-white font-medium hover:bg-blue-700"
        >
          Начать работу
        </button>
      </div>
    </div>
  )
}
