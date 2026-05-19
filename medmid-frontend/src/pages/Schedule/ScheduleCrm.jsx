import { useCallback, useEffect, useMemo, useState } from 'react'
import { supabase } from '../../lib/supabase'
import { resolveDoctorId, doctorResolveHint } from '../../lib/resolveDoctor'
import { writeAudit, scheduleDefaultReminders, exportAppointmentsCsv } from '../../lib/crmHelpers'

const KANBAN_COLUMNS = [
  { id: 'scheduled', title: 'Запланировано', pill: 'pill-blue' },
  { id: 'completed', title: 'Завершено', pill: 'pill-green' },
  { id: 'cancelled', title: 'Отменено', pill: 'pill-gray' },
]

function statusLabel(status) {
  if (status === 'completed') return 'Завершено'
  if (status === 'cancelled') return 'Отменено'
  return 'Запланировано'
}

function appointmentInstant(row) {
  const raw = row.appointment_time || row.appointment_date
  return raw ? new Date(raw) : null
}

function dayKeyFromDate(d) {
  const y = d.getFullYear()
  const m = String(d.getMonth() + 1).padStart(2, '0')
  const day = String(d.getDate()).padStart(2, '0')
  return `${y}-${m}-${day}`
}

function dayKeyFromRow(row) {
  const dt = appointmentInstant(row)
  return dt ? dayKeyFromDate(dt) : 'unknown'
}

const WORK_START = 9
const WORK_END = 17
const SLOT_MIN = 30

function buildDaySlots() {
  const slots = []
  for (let h = WORK_START; h < WORK_END; h += 1) {
    for (let m = 0; m < 60; m += SLOT_MIN) {
      slots.push(`${String(h).padStart(2, '0')}:${String(m).padStart(2, '0')}`)
    }
  }
  return slots
}

const ALL_SLOTS = buildDaySlots()

export default function ScheduleCrm() {
  const [doctorId, setDoctorId] = useState(null)
  const [banner, setBanner] = useState('')
  const [appointments, setAppointments] = useState([])
  const [patients, setPatients] = useState([])
  const [loading, setLoading] = useState(true)
  const [view, setView] = useState('calendar')
  const [rangeDays, setRangeDays] = useState(7)
  const [showAdd, setShowAdd] = useState(false)
  const [form, setForm] = useState({
    patient_id: '',
    date: new Date().toISOString().slice(0, 10),
    time: '10:00',
    notes: '',
  })
  const [dragId, setDragId] = useState(null)
  const [dragMode, setDragMode] = useState('status')
  const [busyTimes, setBusyTimes] = useState(new Set())
  const [filterStatus, setFilterStatus] = useState('all')
  const [patientSearch, setPatientSearch] = useState('')
  const [templates, setTemplates] = useState([])
  const [waitlist, setWaitlist] = useState([])
  const [patientCard, setPatientCard] = useState(null)
  const [auditRows, setAuditRows] = useState([])

  const loadDoctor = useCallback(async () => {
    const {
      data: { user },
    } = await supabase.auth.getUser()
    if (!user) return
    const resolved = await resolveDoctorId(user)
    setDoctorId(resolved.id)
    if (!resolved.id) setBanner(doctorResolveHint(resolved.reason))
  }, [])

  const loadData = useCallback(async () => {
    if (!doctorId) {
      setLoading(false)
      return
    }
    setLoading(true)
    const start = new Date()
    start.setHours(0, 0, 0, 0)
    const end = new Date(start)
    end.setDate(end.getDate() + rangeDays)
    end.setHours(23, 59, 59, 999)

    const startIso = start.toISOString()
    const endIso = end.toISOString()

    const [{ data: apps, error }, { data: pats }, { data: tpl }, { data: wl }, { data: audit }] =
      await Promise.all([
        supabase
          .from('appointments')
          .select('id, appointment_date, appointment_time, status, notes, reason, patient_id, patients(full_name, snils, birth_date)')
          .eq('doctor_id', doctorId)
          .or(
            `and(appointment_time.gte.${startIso},appointment_time.lte.${endIso}),and(appointment_date.gte.${startIso},appointment_date.lte.${endIso})`,
          )
          .order('appointment_time', { ascending: true }),
        supabase.from('patients').select('id, full_name').order('full_name').limit(200),
        supabase.from('doctor_note_templates').select('id, title, body').eq('doctor_id', doctorId).limit(20),
        supabase
          .from('appointment_waitlist')
          .select('id, patient_id, preferred_date, status, notes, patients(full_name)')
          .eq('doctor_id', doctorId)
          .order('created_at', { ascending: false })
          .limit(50),
        supabase.from('audit_log').select('*').order('created_at', { ascending: false }).limit(30),
      ])

    if (error) setBanner(error.message)
    else setBanner('')
    setAppointments(apps || [])
    setPatients(pats || [])
    setTemplates(tpl || [])
    setWaitlist(wl || [])
    setAuditRows(audit || [])
    setLoading(false)
  }, [doctorId, rangeDays])

  useEffect(() => {
    loadDoctor()
  }, [loadDoctor])

  useEffect(() => {
    loadData()
  }, [loadData])

  useEffect(() => {
    if (!doctorId || !form.date) return
    const busy = new Set()
    for (const a of appointments) {
      if (a.status === 'cancelled') continue
      const dt = appointmentInstant(a)
      if (!dt) continue
      const key = dayKeyFromDate(dt)
      if (key !== form.date) continue
      busy.add(`${String(dt.getHours()).padStart(2, '0')}:${String(dt.getMinutes()).padStart(2, '0')}`)
    }
    setBusyTimes(busy)
    if (busy.has(form.time)) {
      const free = ALL_SLOTS.find((t) => !busy.has(t))
      if (free) setForm((f) => ({ ...f, time: free }))
    }
  }, [appointments, form.date, doctorId, form.time])

  const daySlots = useMemo(() => {
    const days = []
    const start = new Date()
    start.setHours(0, 0, 0, 0)
    for (let i = 0; i < rangeDays; i += 1) {
      const d = new Date(start)
      d.setDate(d.getDate() + i)
      days.push(d)
    }
    return days
  }, [rangeDays])

  const filteredAppointments = useMemo(() => {
    const q = patientSearch.trim().toLowerCase()
    return appointments.filter((a) => {
      if (filterStatus !== 'all' && a.status !== filterStatus) return false
      if (!q) return true
      return (a.patients?.full_name || '').toLowerCase().includes(q)
    })
  }, [appointments, filterStatus, patientSearch])

  const byStatus = useMemo(() => {
    const map = { scheduled: [], completed: [], cancelled: [] }
    for (const a of filteredAppointments) {
      const st = ['scheduled', 'completed', 'cancelled'].includes(a.status) ? a.status : 'scheduled'
      map[st].push(a)
    }
    return map
  }, [filteredAppointments])

  const byDay = useMemo(() => {
    const map = {}
    for (const d of daySlots) {
      map[dayKeyFromDate(d)] = []
    }
    for (const a of filteredAppointments) {
      const key = dayKeyFromRow(a)
      if (!map[key]) map[key] = []
      map[key].push(a)
    }
    return map
  }, [filteredAppointments, daySlots])

  const updateStatus = async (id, status) => {
    const { error } = await supabase.from('appointments').update({ status }).eq('id', id)
    if (error) {
      setBanner(error.message)
      return
    }
    await writeAudit('appointment', id, 'status_change', { status })
    setAppointments((prev) => prev.map((a) => (a.id === id ? { ...a, status } : a)))
  }

  const rescheduleToDay = async (id, targetDayKey) => {
    const row = appointments.find((a) => a.id === id)
    if (!row) return
    const old = appointmentInstant(row) || new Date()
    const [y, m, d] = targetDayKey.split('-').map(Number)
    const next = new Date(y, m - 1, d, old.getHours(), old.getMinutes(), 0, 0)
    const iso = next.toISOString()
    const { error } = await supabase
      .from('appointments')
      .update({ appointment_date: iso, appointment_time: iso })
      .eq('id', id)
    if (error) {
      setBanner(error.message)
      return
    }
    setAppointments((prev) =>
      prev.map((a) => (a.id === id ? { ...a, appointment_date: iso, appointment_time: iso } : a)),
    )
  }

  const onDropStatus = (status) => {
    if (!dragId || dragMode !== 'status') return
    updateStatus(dragId, status)
    setDragId(null)
  }

  const onDropDay = (dayKey) => {
    if (!dragId || dragMode !== 'day') return
    rescheduleToDay(dragId, dayKey)
    setDragId(null)
  }

  const deleteAppointment = async (id) => {
    if (!confirm('Удалить запись?')) return
    const { error } = await supabase.from('appointments').delete().eq('id', id)
    if (error) setBanner(error.message)
    else {
      await writeAudit('appointment', id, 'delete')
      setAppointments((prev) => prev.filter((a) => a.id !== id))
    }
  }

  const openPatientCard = async (row) => {
    if (!row.patient_id) return
    const { data: summary } = await supabase
      .from('patient_clinical_summary')
      .select('*')
      .eq('patient_id', row.patient_id)
      .maybeSingle()
    const { data: history } = await supabase
      .from('appointments')
      .select('id, appointment_time, appointment_date, status, notes')
      .eq('patient_id', row.patient_id)
      .order('appointment_time', { ascending: false })
      .limit(8)
    setPatientCard({ patient: row.patients, patientId: row.patient_id, summary, history: history || [] })
  }

  const addToWaitlist = async () => {
    if (!doctorId || !form.patient_id) return
    const { error } = await supabase.from('appointment_waitlist').insert({
      doctor_id: doctorId,
      patient_id: form.patient_id,
      preferred_date: form.date,
      notes: form.notes || null,
    })
    if (error) setBanner(error.message)
    else {
      await writeAudit('waitlist', null, 'create', { patient_id: form.patient_id })
      loadData()
    }
  }

  const addAppointment = async (e) => {
    e.preventDefault()
    if (!doctorId || !form.patient_id) return
    const dt = new Date(`${form.date}T${form.time}:00`)
    const iso = dt.toISOString()
    const { data: created, error } = await supabase
      .from('appointments')
      .insert({
        doctor_id: doctorId,
        patient_id: form.patient_id,
        appointment_date: iso,
        appointment_time: iso,
        status: 'scheduled',
        notes: form.notes || null,
      })
      .select('id')
      .single()
    if (error) {
      setBanner(error.message)
      return
    }
    await scheduleDefaultReminders(created?.id)
    await writeAudit('appointment', created?.id, 'create', { patient_id: form.patient_id })
    setShowAdd(false)
    setForm({ patient_id: '', date: new Date().toISOString().slice(0, 10), time: '10:00', notes: '' })
    loadData()
  }

  const formatTime = (row) => {
    const dt = appointmentInstant(row)
    if (!dt) return '—'
    return dt.toLocaleString('ru-RU', {
      day: '2-digit',
      month: '2-digit',
      hour: '2-digit',
      minute: '2-digit',
    })
  }

  const formatDayHeader = (d) =>
    d.toLocaleDateString('ru-RU', { weekday: 'short', day: 'numeric', month: 'short' })

  const startCardDrag = (id, mode) => {
    setDragId(id)
    setDragMode(mode)
  }

  const renderCard = (row, mode) => (
    <div
      key={row.id}
      className="crm-card"
      draggable
      onDragStart={() => startCardDrag(row.id, mode)}
      onDragEnd={() => setDragId(null)}
    >
      <div className="crm-card-title">{row.patients?.full_name || 'Пациент'}</div>
      <div className="text-sm text-muted">{formatTime(row)}</div>
      {row.notes && <p className="crm-card-note">{row.notes}</p>}
      <button type="button" className="crm-card-del" onClick={() => deleteAppointment(row.id)}>
        Удалить
      </button>
    </div>
  )

  return (
    <div className="crm-page">
      <div className="crm-page-header">
        <div>
          <h1 className="crm-title">Записи пациентов</h1>
          <p className="text-muted text-sm mt-1">
            Календарь: перетащите запись на другой день. Канбан: смена статуса.
          </p>
        </div>
        <div className="crm-toolbar">
          <select
            className="field-soft py-2 px-3"
            value={rangeDays}
            onChange={(e) => setRangeDays(Number(e.target.value))}
          >
            <option value={1}>Сегодня</option>
            <option value={7}>7 дней</option>
            <option value={14}>14 дней</option>
          </select>
          <input
            type="search"
            className="field-soft py-2 px-3 min-w-[160px]"
            placeholder="Поиск пациента"
            value={patientSearch}
            onChange={(e) => setPatientSearch(e.target.value)}
          />
          <select
            className="field-soft py-2 px-3"
            value={filterStatus}
            onChange={(e) => setFilterStatus(e.target.value)}
          >
            <option value="all">Все статусы</option>
            <option value="scheduled">Запланировано</option>
            <option value="completed">Завершено</option>
            <option value="cancelled">Отменено</option>
          </select>
          <button
            type="button"
            className="crm-tab px-3"
            onClick={() => exportAppointmentsCsv(filteredAppointments)}
            disabled={!filteredAppointments.length}
          >
            Экспорт CSV
          </button>
          <div className="crm-tab-group">
            {[
              ['calendar', 'Календарь'],
              ['kanban', 'Канбан'],
              ['table', 'Таблица'],
              ['waitlist', 'Очередь'],
              ['audit', 'Журнал'],
            ].map(([id, label]) => (
              <button
                key={id}
                type="button"
                className={`crm-tab ${view === id ? 'crm-tab-active' : ''}`}
                onClick={() => setView(id)}
              >
                {label}
              </button>
            ))}
          </div>
          <button type="button" className="btn-primary" onClick={() => setShowAdd(true)} disabled={!doctorId}>
            + Новая запись
          </button>
        </div>
      </div>

      {banner && <div className="crm-banner">{banner}</div>}

      {loading ? (
        <p className="text-muted p-6">Загрузка…</p>
      ) : !doctorId ? (
        <p className="text-muted p-6">Привяжите профиль врача, чтобы управлять записями.</p>
      ) : view === 'table' ? (
        <div className="crm-table-wrap app-surface">
          <table className="crm-table">
            <thead>
              <tr>
                <th>Пациент</th>
                <th>Дата и время</th>
                <th>Статус</th>
                <th>Заметки</th>
                <th></th>
              </tr>
            </thead>
            <tbody>
              {filteredAppointments.length === 0 ? (
                <tr>
                  <td colSpan={5} className="text-muted text-center py-8">
                    Нет записей на выбранный период
                  </td>
                </tr>
              ) : (
                filteredAppointments.map((row) => (
                  <tr key={row.id}>
                    <td className="font-medium">
                      <button type="button" className="text-main underline-offset-2 hover:underline" onClick={() => openPatientCard(row)}>
                        {row.patients?.full_name || '—'}
                      </button>
                    </td>
                    <td>{formatTime(row)}</td>
                    <td>
                      <span
                        className={`status-pill ${
                          row.status === 'completed'
                            ? 'pill-green'
                            : row.status === 'cancelled'
                              ? 'pill-gray'
                              : 'pill-blue'
                        }`}
                      >
                        {statusLabel(row.status)}
                      </span>
                    </td>
                    <td className="text-muted text-sm max-w-[200px] truncate">
                      {row.notes || row.reason || '—'}
                    </td>
                    <td>
                      <button
                        type="button"
                        className="text-red-600 text-sm"
                        onClick={() => deleteAppointment(row.id)}
                      >
                        Удалить
                      </button>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      ) : view === 'calendar' ? (
        <div className="crm-calendar-scroll">
          {daySlots.map((day) => {
            const key = dayKeyFromDate(day)
            const isToday = key === dayKeyFromDate(new Date())
            return (
              <div
                key={key}
                className={`crm-calendar-day ${isToday ? 'crm-calendar-day-today' : ''}`}
                onDragOver={(e) => e.preventDefault()}
                onDrop={() => onDropDay(key)}
              >
                <div className="crm-calendar-day-header">{formatDayHeader(day)}</div>
                <div className="crm-kanban-cards">
                  {(byDay[key] || []).map((row) => renderCard(row, 'day'))}
                </div>
              </div>
            )
          })}
        </div>
      ) : view === 'waitlist' ? (
        <div className="app-surface p-4 space-y-3">
          <h3 className="text-main font-semibold m-0">Лист ожидания</h3>
          {waitlist.length === 0 ? (
            <p className="text-muted">Очередь пуста</p>
          ) : (
            waitlist.map((w) => (
              <div key={w.id} className="crm-card">
                <div className="crm-card-title">{w.patients?.full_name || 'Пациент'}</div>
                <p className="text-sm text-muted">
                  {w.preferred_date ? `Желаемая дата: ${w.preferred_date}` : 'Дата не указана'} · {w.status}
                </p>
                {w.notes && <p className="crm-card-note">{w.notes}</p>}
              </div>
            ))
          )}
        </div>
      ) : view === 'audit' ? (
        <div className="app-surface p-4">
          <h3 className="text-main font-semibold m-0 mb-3">Журнал действий</h3>
          <div className="space-y-2 max-h-[480px] overflow-y-auto">
            {auditRows.length === 0 ? (
              <p className="text-muted">Записей пока нет</p>
            ) : (
              auditRows.map((a) => (
                <div key={a.id} className="text-sm border-b border-gray-100 pb-2">
                  <span className="font-medium text-main">{a.action}</span>
                  <span className="text-muted"> · {a.entity_type}</span>
                  <div className="text-muted text-xs">{new Date(a.created_at).toLocaleString('ru-RU')}</div>
                </div>
              ))
            )}
          </div>
        </div>
      ) : (
        <div className="crm-kanban">
          {KANBAN_COLUMNS.map((col) => (
            <div
              key={col.id}
              className="crm-kanban-col"
              onDragOver={(e) => e.preventDefault()}
              onDrop={() => onDropStatus(col.id)}
            >
              <div className="crm-kanban-col-header">
                <span>{col.title}</span>
                <span className={`status-pill ${col.pill}`}>{byStatus[col.id]?.length || 0}</span>
              </div>
              <div className="crm-kanban-cards">
                {(byStatus[col.id] || []).map((row) => renderCard(row, 'status'))}
              </div>
            </div>
          ))}
        </div>
      )}

      {showAdd && (
        <div className="crm-modal-backdrop" onClick={() => setShowAdd(false)}>
          <form className="crm-modal app-surface" onClick={(e) => e.stopPropagation()} onSubmit={addAppointment}>
            <h3 className="text-lg font-semibold text-main mb-4">Новая запись</h3>
            <label className="crm-label">Пациент</label>
            <select
              className="field-soft w-full mb-3 py-2 px-3"
              value={form.patient_id}
              onChange={(e) => setForm((f) => ({ ...f, patient_id: e.target.value }))}
              required
            >
              <option value="">Выберите пациента</option>
              {patients.map((p) => (
                <option key={p.id} value={p.id}>
                  {p.full_name}
                </option>
              ))}
            </select>
            <label className="crm-label">Дата</label>
            <input
              type="date"
              className="field-soft w-full mb-3 py-2 px-3"
              value={form.date}
              onChange={(e) => setForm((f) => ({ ...f, date: e.target.value }))}
              required
            />
            <label className="crm-label">Свободное время (30 мин)</label>
            <div className="flex flex-wrap gap-2 mb-3 max-h-36 overflow-y-auto">
              {ALL_SLOTS.map((t) => {
                const busy = busyTimes.has(t)
                const active = form.time === t
                return (
                  <button
                    key={t}
                    type="button"
                    disabled={busy}
                    className={`slot-chip ${active ? 'slot-chip-active' : ''} ${busy ? 'slot-chip-busy' : ''}`}
                    onClick={() => setForm((f) => ({ ...f, time: t }))}
                  >
                    {t}
                  </button>
                )
              })}
            </div>
            {templates.length > 0 && (
              <>
                <label className="crm-label">Шаблон заметки</label>
                <div className="flex flex-wrap gap-2 mb-3">
                  {templates.map((t) => (
                    <button
                      key={t.id}
                      type="button"
                      className="crm-tab px-3 py-1 text-sm"
                      onClick={() => setForm((f) => ({ ...f, notes: t.body }))}
                    >
                      {t.title}
                    </button>
                  ))}
                </div>
              </>
            )}
            <label className="crm-label">Заметка</label>
            <textarea
              className="field-soft w-full mb-4 py-2 px-3 min-h-[80px]"
              value={form.notes}
              onChange={(e) => setForm((f) => ({ ...f, notes: e.target.value }))}
            />
            <div className="flex gap-2 justify-end flex-wrap">
              <button type="button" className="crm-tab px-4" onClick={addToWaitlist}>
                В очередь
              </button>
              <button type="button" className="crm-tab px-4" onClick={() => setShowAdd(false)}>
                Отмена
              </button>
              <button type="submit" className="btn-primary px-4">
                Сохранить
              </button>
            </div>
          </form>
        </div>
      )}

      {patientCard && (
        <div className="crm-modal-backdrop" onClick={() => setPatientCard(null)}>
          <div className="crm-modal app-surface max-w-lg" onClick={(e) => e.stopPropagation()}>
            <h3 className="text-lg font-semibold text-main mb-2">{patientCard.patient?.full_name || 'Пациент'}</h3>
            <p className="text-sm text-muted mb-4">Карточка пациента</p>
            <div className="space-y-2 text-sm mb-4">
              <p>
                <span className="text-muted">Диагноз: </span>
                {patientCard.summary?.diagnosis || '—'}
              </p>
              <p>
                <span className="text-muted">Аллергии: </span>
                {patientCard.summary?.allergies || '—'}
              </p>
              <p>
                <span className="text-muted">Телефон: </span>
                {patientCard.summary?.contact_phone || '—'}
              </p>
            </div>
            <h4 className="font-medium text-main mb-2">История приёмов</h4>
            <ul className="text-sm space-y-1 max-h-40 overflow-y-auto mb-4">
              {patientCard.history.map((h) => (
                <li key={h.id}>
                  {new Date(h.appointment_time || h.appointment_date).toLocaleString('ru-RU')} — {h.status}
                </li>
              ))}
            </ul>
            <button type="button" className="btn-primary w-full" onClick={() => setPatientCard(null)}>
              Закрыть
            </button>
          </div>
        </div>
      )}
    </div>
  )
}

