# MedMid — техническая документация

## Стек
React 19, Vite, Tailwind, Supabase JS, Electron (опционально).

## Переменные `.env`
`VITE_SUPABASE_URL`, `VITE_SUPABASE_ANON_KEY`

## Привязка `doctors.user_id`
Логика в `src/lib/resolveDoctor.js`. Требуется политика RLS `doctor_self_link_profile` (миграция `009`).

## KPI загрузки
Рассчитывается на сервере: `recalc_doctor_workload_daily`.  
Формула: KPI = (пациенты × минуты на приём) / рабочие минуты × 100%.

## HashRouter
Используется для корректной работы Electron (`file://`).

## Запуск
```bash
npm install
npm run dev
```
