import { supabase } from './supabase'
import { writeAudit } from './crmHelpers'

export async function importWorkloadRows(rawRows) {
  if (!Array.isArray(rawRows) || !rawRows.length) {
    throw new Error('Ожидается непустой JSON-массив')
  }

  const { data: doctors = [] } = await supabase.from('doctors').select('id, contact_email')
  const byEmail = Object.fromEntries(
    doctors
      .filter((d) => d.contact_email)
      .map((d) => [String(d.contact_email).trim().toLowerCase(), d.id])
  )

  const payload = []
  for (const row of rawRows) {
    let doctorId = row.doctor_id
    if (!doctorId && row.contact_email) {
      doctorId = byEmail[String(row.contact_email).trim().toLowerCase()]
    }
    if (!doctorId || !row.work_date) continue
    payload.push({
      doctor_id: doctorId,
      work_date: row.work_date,
      patients_count: Number(row.patients_count) || 0,
      minutes_per_patient: Number(row.minutes_per_patient) || 15,
      working_minutes: Number(row.working_minutes) || 420,
    })
  }

  if (!payload.length) throw new Error('Нет валидных строк (нужны doctor_id или contact_email + work_date)')

  const { error } = await supabase.from('doctor_workload_daily').upsert(payload, {
    onConflict: 'doctor_id,work_date',
  })
  if (error) throw error

  await writeAudit('doctor_workload_daily', null, 'import', { count: payload.length })
  return { imported: payload.length }
}
