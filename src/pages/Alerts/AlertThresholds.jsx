import { useEffect, useState } from 'react'
import { supabase } from '../../lib/supabase'
import { getKpiAlertThreshold, saveKpiAlertThreshold } from '../../lib/institutionSettings'

let cachedThreshold = 85

export function getKpiAlertThresholdSync() {
  return cachedThreshold
}

export default function AlertThresholds() {
  const [threshold, setThreshold] = useState(85)
  const [loading, setLoading] = useState(true)
  const [saved, setSaved] = useState(false)

  useEffect(() => {
    getKpiAlertThreshold().then((v) => {
      cachedThreshold = v
      setThreshold(v)
      setLoading(false)
    })
  }, [])

  const save = async () => {
    const { data: { user } } = await supabase.auth.getUser()
    await saveKpiAlertThreshold(threshold, user?.id)
    cachedThreshold = threshold
    setSaved(true)
    setTimeout(() => setSaved(false), 2000)
  }

  if (loading) return <p className="text-muted p-6">Загрузка…</p>

  return (
    <div className="page-stack">
      <header className="page-header">
        <h1 className="page-title">Пороги уведомлений</h1>
        <p className="page-subtitle">
          Порог KPI сохраняется в Supabase (`institution_settings`) и используется на дашборде всеми
          пользователями.
        </p>
      </header>

      <div className="page-card">
        <label className="block text-sm font-medium mb-2">KPI % — предупреждение от</label>
        <input
          type="number"
          min={1}
          max={100}
          className="field-soft px-3 py-2 w-32"
          value={threshold}
          onChange={(e) => setThreshold(Number(e.target.value))}
        />
        <button type="button" className="btn-primary ml-3" onClick={save}>
          Сохранить в БД
        </button>
        {saved && <span className="text-green-600 text-sm ml-2">Сохранено</span>}
      </div>
    </div>
  )
}
