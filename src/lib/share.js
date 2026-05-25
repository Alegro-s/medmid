export async function shareColleagueCard(staff) {
  const lines = [
    staff.full_name || 'Врач',
    staff.specialization ? `Специальность: ${staff.specialization}` : null,
    staff.organization_name ? `Отделение: ${staff.organization_name}` : null,
    `KPI: ${Number(staff.kpi || 0).toFixed(1)}%`,
    `Пациентов: ${staff.patients_count ?? 0}`,
    staff.contact_phone ? `Тел: ${staff.contact_phone}` : null,
    staff.contact_email ? `Email: ${staff.contact_email}` : null,
  ].filter(Boolean)

  const text = lines.join('\n')
  const title = `MedMid — ${staff.full_name}`

  if (navigator.share) {
    try {
      await navigator.share({ title, text })
      return { ok: true, method: 'share' }
    } catch (e) {
      if (e.name === 'AbortError') return { ok: false, aborted: true }
    }
  }

  await navigator.clipboard.writeText(text)
  return { ok: true, method: 'clipboard' }
}
