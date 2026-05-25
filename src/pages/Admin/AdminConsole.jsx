import { useEffect, useState } from 'react'
import { supabase } from '../../lib/supabase'
import { getSetting, upsertSetting } from '../../lib/institutionSettings'
import { importWorkloadRows } from '../../lib/workloadImport'

export default function AdminConsole() {
  const [tab, setTab] = useState('users')
  const [profiles, setProfiles] = useState([])
  const [audit, setAudit] = useState([])
  const [importJson, setImportJson] = useState('{\n  "source": "egisz",\n  "batchSize": 100\n}')
  const [workloadJson, setWorkloadJson] = useState(
    '[\n  {\n    "contact_email": "ivanov@clinic.local",\n    "work_date": "2025-05-20",\n    "patients_count": 14,\n    "working_minutes": 480,\n    "minutes_per_patient": 15\n  }\n]',
  )
  const [modelsYaml, setModelsYaml] = useState('forecast:\n  horizon_days: 7\n  method: linear\n')
  const [msg, setMsg] = useState('')

  useEffect(() => {
    const load = async () => {
      const imp = await getSetting('import_config', { source: 'egisz', batchSize: 100 })
      const mod = await getSetting('prediction_models', { forecast: { horizon_days: 7, method: 'linear' } })
      setImportJson(JSON.stringify(imp, null, 2))
      setModelsYaml(
        typeof mod === 'object'
          ? `forecast:\n  horizon_days: ${mod.forecast?.horizon_days ?? 7}\n  method: ${mod.forecast?.method ?? 'linear'}\n`
          : String(mod),
      )
    }
    load()
  }, [])

  useEffect(() => {
    if (tab !== 'users') return
    supabase
      .from('profiles')
      .select('id, full_name, contact_email, role, organization')
      .order('full_name', { ascending: true })
      .limit(80)
      .then(({ data }) => setProfiles(data ?? []))
  }, [tab])

  useEffect(() => {
    if (tab !== 'logs') return
    supabase
      .from('audit_log')
      .select('id, entity_type, action, created_at, meta')
      .order('created_at', { ascending: false })
      .limit(50)
      .then(({ data, error }) => {
        if (error) setAudit([])
        else setAudit(data ?? [])
      })
  }, [tab])

  const saveImport = async () => {
    try {
      const parsed = JSON.parse(importJson)
      const { data: { user } } = await supabase.auth.getUser()
      await upsertSetting('import_config', parsed, user?.id)
      setMsg('Параметры импорта сохранены в institution_settings')
    } catch (e) {
      setMsg(`Ошибка JSON: ${e.message}`)
    }
  }

  const saveModels = async () => {
    const { data: { user } } = await supabase.auth.getUser()
    const lines = modelsYaml.split('\n')
    const horizon = Number(lines.find((l) => l.includes('horizon_days'))?.split(':')[1]) || 7
    const method = lines.find((l) => l.includes('method'))?.split(':')[1]?.trim() || 'linear'
    await upsertSetting('prediction_models', { forecast: { horizon_days: horizon, method } }, user?.id)
    setMsg('Конфигурация моделей сохранена в institution_settings')
  }

  const runWorkloadImport = async () => {
    try {
      const rows = JSON.parse(workloadJson)
      const { imported } = await importWorkloadRows(rows)
      setMsg(`Импортировано записей загруженности: ${imported}`)
    } catch (e) {
      setMsg(`Ошибка импорта: ${e.message}`)
    }
  }

  return (
    <div className="page-stack">
      <header className="page-header">
        <h1 className="page-title">Администрирование</h1>
        <p className="page-subtitle">Учётные записи, импорт, модели прогноза, журналы (Supabase)</p>
      </header>
      {msg && <p className="page-card text-sm">{msg}</p>}

      <div className="crm-tab-group page-card">
        {[
          ['users', 'Пользователи'],
          ['import', 'Настройки импорта'],
          ['workload', 'Загруженность'],
          ['models', 'Прогноз'],
          ['logs', 'Журналы'],
        ].map(([id, label]) => (
          <button
            key={id}
            type="button"
            className={`crm-tab ${tab === id ? 'crm-tab-active' : ''}`}
            onClick={() => setTab(id)}
          >
            {label}
          </button>
        ))}
      </div>

      {tab === 'users' && (
        <div className="page-card">
          <p className="text-muted text-sm mb-3">Роль задаётся в Supabase → profiles.role</p>
          <ul className="report-preview-list">
            {profiles.map((p) => (
              <li key={p.id} className="report-preview-item">
                <strong>{p.full_name || '—'}</strong> · {p.contact_email || '—'} ·{' '}
                <span className="text-muted">{p.role || '—'}</span>
              </li>
            ))}
          </ul>
        </div>
      )}

      {tab === 'import' && (
        <div className="page-card">
          <label className="block text-sm font-medium mb-2">JSON параметров импорта (ЕГИСЗ и др.)</label>
          <textarea
            className="field-soft w-full min-h-[160px] font-mono text-sm p-3"
            value={importJson}
            onChange={(e) => setImportJson(e.target.value)}
          />
          <button type="button" className="btn-primary mt-3" onClick={saveImport}>
            Сохранить в БД
          </button>
        </div>
      )}

      {tab === 'workload' && (
        <div className="page-card">
          <p className="text-muted text-sm mb-3">
            Массив JSON: doctor_id или contact_email, work_date, patients_count,
            working_minutes, minutes_per_patient. KPI (kpi_percent) рассчитывается в Supabase автоматически.
          </p>
          <textarea
            className="field-soft w-full min-h-[220px] font-mono text-sm p-3"
            value={workloadJson}
            onChange={(e) => setWorkloadJson(e.target.value)}
          />
          <button type="button" className="btn-primary mt-3" onClick={runWorkloadImport}>
            Импортировать в doctor_workload_daily
          </button>
        </div>
      )}

      {tab === 'models' && (
        <div className="page-card">
          <label className="block text-sm font-medium mb-2">Конфигурация моделей прогнозирования</label>
          <textarea
            className="field-soft w-full min-h-[200px] font-mono text-sm p-3"
            value={modelsYaml}
            onChange={(e) => setModelsYaml(e.target.value)}
          />
          <button type="button" className="btn-primary mt-3" onClick={saveModels}>
            Сохранить в БД
          </button>
        </div>
      )}

      {tab === 'logs' && (
        <div className="page-card">
          {audit.length === 0 ? (
            <p className="text-muted">Нет записей в audit_log или RLS ограничивает доступ.</p>
          ) : (
            <ul className="report-preview-list">
              {audit.map((a) => (
                <li key={a.id} className="report-preview-item text-sm">
                  <strong>{a.created_at?.slice(0, 19)}</strong> · {a.entity_type} · {a.action}
                </li>
              ))}
            </ul>
          )}
        </div>
      )}
    </div>
  )
}
