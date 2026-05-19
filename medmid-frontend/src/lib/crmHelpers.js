import { supabase } from './supabase'

export async function writeAudit(entityType, entityId, action, payload = {}) {
  const {
    data: { user },
  } = await supabase.auth.getUser()
  if (!user) return
  await supabase.from('audit_log').insert({
    user_id: user.id,
    entity_type: entityType,
    entity_id: entityId,
    action,
    payload,
  })
}

export async function scheduleDefaultReminders(appointmentId) {
  if (!appointmentId) return
  const rows = [
    { appointment_id: appointmentId, remind_before_minutes: 1440, channel: 'app' },
    { appointment_id: appointmentId, remind_before_minutes: 60, channel: 'app' },
  ]
  await supabase.from('appointment_reminders').upsert(rows, {
    onConflict: 'appointment_id,remind_before_minutes,channel',
    ignoreDuplicates: true,
  })
}

export function exportAppointmentsCsv(rows) {
  const header = ['Пациент', 'Дата', 'Статус', 'Заметки']
  const lines = rows.map((r) => {
    const dt = r.appointment_time || r.appointment_date
    const when = dt ? new Date(dt).toLocaleString('ru-RU') : ''
    const notes = (r.notes || r.reason || '').replace(/"/g, '""')
    return `"${r.patients?.full_name || ''}","${when}","${r.status}","${notes}"`
  })
  const blob = new Blob([[header.join(','), ...lines].join('\n')], {
    type: 'text/csv;charset=utf-8;',
  })
  const url = URL.createObjectURL(blob)
  const a = document.createElement('a')
  a.href = url
  a.download = `schedule_${new Date().toISOString().slice(0, 10)}.csv`
  a.click()
  URL.revokeObjectURL(url)
}
