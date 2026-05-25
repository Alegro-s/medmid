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

## Роли (`profiles.role`)
- `doctor` — просмотр расписания, без редактирования приёмов; порог KPI на дашборде.
- `head_of_department` — загрузка отделения, отчёты, пороги уведомлений, редактирование `doctor_workload_daily`.
- `chief_doctor` — дашборд учреждения, отчёты, **утверждение** сформированного отчёта (локально + JSON-подпись).
- `admin` — полный доступ: редактирование приёмов, админ-консоль (пользователи, импорт, модели, журнал `audit_log`), экспорт ЕГИСЗ.

## Отчёты
Страница `#/reports`: JSON, XML, PDF, XLSX. Утверждение главным врачом → таблица `workload_report_approvals` (миграция `012`).

## Настройки в БД
Таблица `institution_settings`: `kpi_alert_threshold`, `import_config`, `prediction_models`.

## Миграция
`shared_supabase/migrations/012_platform_extensions.sql`

## Диплом
`docs/DIPLOMA.md`

## Запуск
```bash
npm install
npm run dev
```
