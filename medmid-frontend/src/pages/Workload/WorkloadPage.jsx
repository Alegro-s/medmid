import { useEffect, useState } from 'react'
import { supabase } from '../../lib/supabase'
import { doctorResolveHint, resolveDoctorId } from '../../lib/resolveDoctor'

const emptyRow = () => ({
  work_date: new Date().toISOString().slice(0, 10),
  patients_count: 0,
  minutes_per_patient: 15,
  working_minutes: 420,
})

export default function WorkloadPage() {
  const [doctorId, setDoctorId] = useState(null)
  const [rows, setRows] = useState([])
  const [loading, setLoading] = useState(true)
  const [saving, setSaving] = useState(false)
  const [message, setMessage] = useState('')

  useEffect(() => {
    const run = async () => {
      setLoading(true)
      setMessage('')
      try {
        const {
          data: { user },
        } = await supabase.auth.getUser()
        if (!user) {
          setMessage('Войдите в систему.')
          setLoading(false)
          return
        }

        const resolved = await resolveDoctorId(user)

        if (!resolved.id) {
          setMessage(doctorResolveHint(resolved.reason, resolved.detail))
          setLoading(false)
          return
        }

        if (resolved.linked) {
          setMessage('Карточка врача привязана к вашему аккаунту по email.')
        }

        setDoctorId(resolved.id)
        const { data: daily = [], error } = await supabase
          .from('doctor_workload_daily')
          .select('work_date, patients_count, minutes_per_patient, working_minutes')
          .eq('doctor_id', resolved.id)
          .order('work_date', { ascending: true })
        if (error) {
          setMessage(error.message)
          setLoading(false)
          return
        }
        const sorted = [...daily].sort((a, b) => a.work_date.localeCompare(b.work_date))
        setRows(sorted.length ? sorted : [emptyRow()])
      } catch (e) {
        setMessage(e.message || String(e))
      } finally {
        setLoading(false)
      }
    }
    run()
  }, [])

  const updateRow = (index, field, value) => {
    setRows((prev) => {
      const next = [...prev]
      next[index] = { ...next[index], [field]: value }
      return next
    })
  }

  const addRow = () => setRows((prev) => [...prev, emptyRow()])

  const removeRow = (index) => {
    setRows((prev) => (prev.length <= 1 ? prev : prev.filter((_, i) => i !== index)))
  }

  const save = async () => {
    if (!doctorId) return
    setSaving(true)
    setMessage('')
    try {
      const payload = rows.map((r) => ({
        doctor_id: doctorId,
        work_date: r.work_date,
        patients_count: Number(r.patients_count) || 0,
        minutes_per_patient: Number(r.minutes_per_patient) || 15,
        working_minutes: Number(r.working_minutes) || 420,
      }))
      const { error } = await supabase.from('doctor_workload_daily').upsert(payload, {
        onConflict: 'doctor_id,work_date',
      })
      if (error) throw error
      setMessage('Сохранено в базе данных.')
    } catch (e) {
      setMessage(e.message || String(e))
    } finally {
      setSaving(false)
    }
  }

  if (loading) {
    return (
      <div className="app-surface shadow-sm p-6">
        <p className="text-muted">Загрузка таблицы…</p>
      </div>
    )
  }

  return (
    <div className="space-y-4">
      <div>
        <h1 className="text-2xl font-bold text-main">Моя загруженность</h1>
        <p className="text-muted text-sm mt-1">
          Редактируйте строки по датам. KPI пересчитывается автоматически из полей «пациенты», «минут на приём» и
          «рабочие минуты». Данные сохраняются в таблицу <code className="text-xs">doctor_workload_daily</code>.
        </p>
      </div>

      {message && (
        <div className="rounded-lg border border-slate-200 bg-slate-50 px-3 py-2 text-sm text-main">{message}</div>
      )}

      {doctorId && (
        <div className="app-surface shadow-sm p-4 overflow-x-auto">
          <table className="min-w-full text-sm">
            <thead>
              <tr className="text-left text-muted border-b">
                <th className="py-2 pr-4">Дата</th>
                <th className="py-2 pr-4">Пациентов</th>
                <th className="py-2 pr-4">Мин. на приём</th>
                <th className="py-2 pr-4">Рабочие мин.</th>
                <th className="py-2 pr-4"></th>
              </tr>
            </thead>
            <tbody>
              {rows.map((row, idx) => (
                <tr key={idx} className="border-b border-slate-100">
                  <td className="py-2 pr-2">
                    <input
                      type="date"
                      className="field-soft px-2 py-1 w-full min-w-[140px]"
                      value={row.work_date?.slice(0, 10) || ''}
                      onChange={(e) => updateRow(idx, 'work_date', e.target.value)}
                    />
                  </td>
                  <td className="py-2 pr-2">
                    <input
                      type="number"
                      min="0"
                      className="field-soft px-2 py-1 w-24"
                      value={row.patients_count}
                      onChange={(e) => updateRow(idx, 'patients_count', e.target.value)}
                    />
                  </td>
                  <td className="py-2 pr-2">
                    <input
                      type="number"
                      min="1"
                      className="field-soft px-2 py-1 w-24"
                      value={row.minutes_per_patient}
                      onChange={(e) => updateRow(idx, 'minutes_per_patient', e.target.value)}
                    />
                  </td>
                  <td className="py-2 pr-2">
                    <input
                      type="number"
                      min="1"
                      className="field-soft px-2 py-1 w-28"
                      value={row.working_minutes}
                      onChange={(e) => updateRow(idx, 'working_minutes', e.target.value)}
                    />
                  </td>
                  <td className="py-2 pr-0">
                    <button type="button" className="text-red-600 text-xs" onClick={() => removeRow(idx)}>
                      Удалить
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
          <div className="flex flex-wrap gap-2 mt-4">
            <button type="button" className="field-soft px-3 py-2 text-sm" onClick={addRow}>
              Добавить дату
            </button>
            <button
              type="button"
              disabled={saving || !doctorId}
              onClick={save}
              className="px-4 py-2 rounded-lg bg-blue-600 text-white text-sm font-medium disabled:opacity-50"
            >
              {saving ? 'Сохранение…' : 'Сохранить в БД'}
            </button>
          </div>
        </div>
      )}
    </div>
  )
}
