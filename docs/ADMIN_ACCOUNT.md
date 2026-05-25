# Создание администратора MedMid (через Supabase SQL)

## Шаг 1 — зарегистрируйтесь в приложении

1. Откройте MedMid (`npm run dev` → http://localhost:5173)
2. Перейдите на страницу входа и **зарегистрируйте** аккаунт с вашим email и паролем.

## Шаг 2 — назначьте роль admin

В [Supabase Dashboard](https://supabase.com/dashboard) → **SQL Editor** выполните:

```sql
-- Замените email на ваш
UPDATE profiles
SET
  role = 'admin',
  full_name = COALESCE(full_name, 'Администратор')
WHERE id = (
  SELECT id FROM auth.users WHERE lower(email) = lower('rozalityai@gmail.com') LIMIT 1
);

-- Проверка
SELECT id, full_name, contact_email, role FROM profiles
WHERE id = (SELECT id FROM auth.users WHERE lower(email) = lower('rozalityai@gmail.com') LIMIT 1);
```

Или готовый файл: **`shared_supabase/migrations/017_grant_admin_rozalityai.sql`** (также снимает привязку к демо-врачу, чтобы не показывалась «личная» загруженность).

## Другие роли (таблица 9)

```sql
UPDATE profiles SET role = 'head_of_department' WHERE ...;
UPDATE profiles SET role = 'chief_doctor' WHERE ...;
UPDATE profiles SET role = 'doctor' WHERE ...;
```

Допустимые значения: `doctor`, `head_of_department`, `chief_doctor`, `admin`.

## Шаг 3 — демо-данные загруженности

Выполните миграцию **`shared_supabase/migrations/016_medmid_demo_data.sql`** — появятся врачи и KPI за 14 дней, дашборд и графики заполнятся.

## Права по ролям (кратко)

| Роль | Отчёты JSON/XML/PDF/XLSX | Админ-консоль | Импорт загруженности | Утверждение отчётов |
|------|--------------------------|---------------|----------------------|---------------------|
| doctor | — | — | — | — |
| head_of_department | ✓ | — | — | — |
| chief_doctor | ✓ | — | — | ✓ |
| admin | ✓ | ✓ | ✓ | — |

После назначения `admin` перелогиньтесь (Выйти → Войти), чтобы подтянулась роль.
