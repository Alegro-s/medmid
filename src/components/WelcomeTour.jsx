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
    <div className="crm-modal-backdrop" onClick={close} role="presentation">
      <div
        className="crm-modal app-surface max-w-md w-full space-y-4"
        onClick={(e) => e.stopPropagation()}
        role="dialog"
        aria-labelledby="welcome-title"
      >
        <h2 id="welcome-title" className="text-xl font-bold text-main m-0">
          Добро пожаловать в MedMid
        </h2>
        <ul className="text-sm text-muted space-y-2 list-disc pl-5">
          <li>Дашборд — KPI и график загрузки</li>
          <li>Коллеги — таблица врачей и профили</li>
          <li>Отчёты — PDF, Excel, JSON, XML</li>
          <li>Настройки — справка, профиль и выход</li>
        </ul>
        <button type="button" onClick={close} className="btn-primary btn-block">
          Начать работу
        </button>
      </div>
    </div>
  )
}
