import { supabase } from './supabase'
import { resolveDoctorId, doctorResolveHint } from './resolveDoctor'
import { getKpiAlertThreshold } from './institutionSettings'

export const CHART_PERIOD_DAYS = { day: 1, week: 7, month: 30 }

function aggregateKpiByDate(rows) {
  const map = {}
  for (const row of rows) {
    const d = row.work_date
    if (!map[d]) map[d] = { sum: 0, n: 0 }
    map[d].sum += Number(row.kpi_percent || 0)
    map[d].n += 1
  }
  return Object.entries(map)
    .sort(([a], [b]) => a.localeCompare(b))
    .map(([date, v], index) => ({
      x: index + 1,
      y: v.n ? v.sum / v.n : 0,
      label: date.slice(5),
      date,
    }))
}

export function buildWorkloadSeries(daily, { period = 'week', institutionView = false, resolvedId = null } = {}) {
  const days = CHART_PERIOD_DAYS[period] ?? 7
  const since = new Date()
  since.setDate(since.getDate() - (days - 1))
  const sinceStr = since.toISOString().split('T')[0]
  const filtered = daily.filter((row) => row.work_date >= sinceStr)

  const useInstitution = institutionView || !resolvedId
  if (useInstitution && filtered.length) {
    return aggregateKpiByDate(filtered)
  }
  if (resolvedId) {
    return filtered
      .filter((row) => row.doctor_id === resolvedId)
      .sort((a, b) => a.work_date.localeCompare(b.work_date))
      .map((row, index) => ({
        x: index + 1,
        y: Number(row.kpi_percent || 0),
        label: row.work_date?.slice(5) || '',
        date: row.work_date,
      }))
  }
  return []
}

export function buildLinearForecast(points, horizon = 7) {
  if (!points.length) return []
  const n = points.length
  const sumX = points.reduce((acc, p) => acc + p.x, 0)
  const sumY = points.reduce((acc, p) => acc + p.y, 0)
  const sumXY = points.reduce((acc, p) => acc + p.x * p.y, 0)
  const sumX2 = points.reduce((acc, p) => acc + p.x * p.x, 0)
  const denominator = n * sumX2 - sumX * sumX
  const a0 = denominator === 0 ? 0 : (n * sumXY - sumX * sumY) / denominator
  const a1 = (sumY - a0 * sumX) / n
  return Array.from({ length: horizon }).map((_, index) => {
    const x = n + index + 1
    const y = Math.max(0, Math.min(100, a0 * x + a1))
    return { x, y, label: `+${index + 1}` }
  })
}

export async function loadDashboardMetrics(institutionView = false) {
  const { data: { user } } = await supabase.auth.getUser()
  let resolvedId = null
  let doctorBanner = ''

  if (user && !institutionView) {
    try {
      const resolved = await resolveDoctorId(user)
      resolvedId = resolved.id
      if (!resolved.id) doctorBanner = doctorResolveHint(resolved.reason)
    } catch (e) {
      doctorBanner = e.message || String(e)
    }
  }

  const { data: doctors = [] } = await supabase
    .from('doctors')
    .select('id, user_id, full_name, specialization, organization_name, contact_email, contact_phone')
    .order('full_name')

  const since = new Date()
  since.setDate(since.getDate() - 30)
  const sinceStr = since.toISOString().split('T')[0]

  const { data: daily = [] } = await supabase
    .from('doctor_workload_daily')
    .select('doctor_id, work_date, kpi_percent, patients_count, minutes_per_patient, working_minutes')
    .gte('work_date', sinceStr)
    .order('work_date', { ascending: false })

  const todayStart = new Date()
  todayStart.setHours(0, 0, 0, 0)
  const todayEnd = new Date(todayStart)
  todayEnd.setHours(23, 59, 59, 999)

  let apptQuery = supabase.from('appointments').select('id, status, appointment_time, appointment_date, doctor_id')
  if (resolvedId && !institutionView) apptQuery = apptQuery.eq('doctor_id', resolvedId)
  const { data: appts = [] } = await apptQuery

  const todayCount = appts.filter((a) => {
    const raw = a.appointment_time || a.appointment_date
    if (!raw) return false
    const d = new Date(raw)
    return d >= todayStart && d <= todayEnd
  }).length

  const byDoctor = doctors.map((doc) => {
    const rows = daily.filter((row) => row.doctor_id === doc.id)
    const latest = rows[0]
    const weekAvg =
      rows.length > 0
        ? rows.reduce((s, r) => s + Number(r.kpi_percent || 0), 0) / rows.length
        : 0
    return {
      id: doc.id,
      full_name: doc.full_name,
      specialty: doc.specialization,
      department_id: doc.organization_name,
      contact_email: doc.contact_email,
      contact_phone: doc.contact_phone,
      kpi: latest?.kpi_percent ?? weekAvg,
      patients_count: latest?.patients_count ?? 0,
      weekAvg,
    }
  })

  const workloadSeries = buildWorkloadSeries(daily, {
    period: 'week',
    institutionView,
    resolvedId,
  })

  const kpiCurrent = workloadSeries.length ? workloadSeries[workloadSeries.length - 1].y : 0
  const forecastSeries = buildLinearForecast(workloadSeries, 7)

  const thr = await getKpiAlertThreshold()
  let kpiWarnBanner = ''
  if (kpiCurrent >= thr) {
    kpiWarnBanner = `Высокая загрузка: KPI ${kpiCurrent.toFixed(0)}% (порог ${thr}%).`
  }

  const avgInstitutionKpi =
    daily.length > 0
      ? daily.reduce((s, r) => s + Number(r.kpi_percent || 0), 0) / daily.length
      : 0

  return {
    user,
    doctorBanner,
    resolvedId,
    daily,
    doctorLoad: byDoctor,
    workloadSeries,
    forecastSeries,
    kpiCurrent,
    kpiWarnBanner,
    avgInstitutionKpi,
    totalDoctors: doctors.length,
    apptStats: {
      scheduled: appts.filter((a) => a.status === 'scheduled').length,
      completed: appts.filter((a) => a.status === 'completed').length,
      cancelled: appts.filter((a) => a.status === 'cancelled').length,
      today: todayCount,
    },
    hasWorkloadData: daily.length > 0,
  }
}
