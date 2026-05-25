import { useMemo, useState } from 'react'
import { supabase } from '../../lib/supabase'
import { useRole } from '../../lib/RoleContext'
import { canManageDepartmentReports, canExportEgisz, canApproveReports } from '../../lib/roles'
import {
  buildWorkloadReport,
  downloadJson,
  downloadXml,
  reportToXml,
  downloadWorkloadPdf,
  downloadWorkloadXlsx,
} from '../../lib/reportExport'
import { isPeriodApproved, approveReportInDb } from '../../lib/reportApprovals'
import WorkloadChart from '../../components/WorkloadChart'

const PERIODS = [
  { id: 'day', label: 'День', days: 1 },
  { id: 'week', label: 'Неделя', days: 7 },
  { id: 'month', label: 'Месяц', days: 30 },
  { id: 'custom', label: 'Произвольный', days: null },
]

function groupAverages(rows, field) {
  const map = {}
  for (const r of rows) {
    const key = r[field] || '—'
    if (!map[key]) map[key] = { sumKpi: 0, sumPatients: 0, count: 0 }
    map[key].sumKpi += r.kpiPercent || 0
    map[key].sumPatients += r.patientsCount || 0
    map[key].count += 1
  }
  return Object.entries(map)
    .map(([name, v]) => ({
      name,
      avgKpi: v.count ? v.sumKpi / v.count : 0,
      avgPatients: v.count ? v.sumPatients / v.count : 0,
      records: v.count,
    }))
    .sort((a, b) => b.avgKpi - a.avgKpi)
}

function buildDynamicsSeries(rows) {
  const byDate = {}
  for (const r of rows) {
    const d = r.date
    if (!byDate[d]) byDate[d] = { sum: 0, n: 0 }
    byDate[d].sum += r.kpiPercent || 0
    byDate[d].n += 1
  }
  return Object.entries(byDate)
    .sort(([a], [b]) => a.localeCompare(b))
    .map(([date, v]) => ({
      label: date.slice(5),
      y: v.n ? v.sum / v.n : 0,
    }))
}

export default function ReportsPage() {
  const { role, profile } = useRole()
  const [period, setPeriod] = useState('week')
  const [customFrom, setCustomFrom] = useState('')
  const [customTo, setCustomTo] = useState('')
  const [loading, setLoading] = useState(false)
  const [lastReport, setLastReport] = useState(null)
  const [approved, setApproved] = useState(false)

  const deptAvgs = useMemo(
    () => (lastReport ? groupAverages(lastReport.rows, 'department') : []),
    [lastReport]
  )
  const specialtyAvgs = useMemo(
    () => (lastReport ? groupAverages(lastReport.rows, 'specialty') : []),
    [lastReport]
  )
  const dynamics = useMemo(
    () => (lastReport ? buildDynamicsSeries(lastReport.rows) : []),
    [lastReport]
  )

  if (!canManageDepartmentReports(role)) {
    return (
      <div className="page-card">
        <p>Недостаточно прав для формирования отчётов.</p>
      </div>
    )
  }

  const generate = async () => {
    setLoading(true)
    try {
      const today = new Date().toISOString().split('T')[0]
      const p = PERIODS.find((x) => x.id === period) ?? PERIODS[1]
      let fromStr
      let toStr = today

      if (period === 'custom') {
        if (!customFrom) {
          alert('Укажите дату начала периода')
          return
        }
        fromStr = customFrom
        toStr = customTo || today
      } else {
        const from = new Date()
        from.setDate(from.getDate() - p.days)
        fromStr = from.toISOString().split('T')[0]
      }

      const { data: workload } = await supabase
        .from('doctor_workload_daily')
        .select('*, doctors(full_name, specialization, organization_name)')
        .gte('work_date', fromStr)
        .lte('work_date', toStr)
        .order('work_date', { ascending: false })

      const rows = (workload ?? []).map((w) => ({
        doctor_id: w.doctor_id,
        doctor_name: w.doctors?.full_name ?? '—',
        work_date: w.work_date,
        patients_count: w.patients_count ?? 0,
        kpi_percent: w.kpi_percent ?? 0,
        work_minutes: w.work_minutes ?? 0,
        department: w.doctors?.organization_name ?? '—',
        specialty: w.doctors?.specialization ?? '—',
      }))

      const avgKpi =
        rows.length > 0 ? rows.reduce((s, r) => s + (r.kpi_percent || 0), 0) / rows.length : 0
      const avgPatients =
        rows.length > 0 ? rows.reduce((s, r) => s + (r.patients_count || 0), 0) / rows.length : 0
      const departments = new Set(rows.map((r) => r.department)).size
      const specialties = new Set(rows.map((r) => r.specialty)).size

      const report = buildWorkloadReport({
        period: { from: fromStr, to: toStr, label: p.label },
        rows,
        averages: { avgKpi, avgPatients, departmentsCount: departments, specialtiesCount: specialties },
      })
      setLastReport(report)
      const isAppr = await isPeriodApproved(fromStr, report.period.to)
      setApproved(isAppr)
    } finally {
      setLoading(false)
    }
  }

  const chiefName =
    profile?.full_name ||
    [profile?.last_name, profile?.first_name].filter(Boolean).join(' ') ||
    'Главный врач'

  return (
    <div className="page-stack">
      <header className="page-header">
        <h1 className="page-title">Отчёты по загрузке</h1>
        <p className="page-subtitle">
          Сводные отчёты за день, неделю, месяц или произвольный период. Таблицы, график динамики,
          средние по отделениям и специальностям. Экспорт PDF и XLSX.
        </p>
      </header>

      <div className="page-card report-controls">
        <div className="chip-row">
          {PERIODS.map((p) => (
            <button
              key={p.id}
              type="button"
              className={`chip-btn ${period === p.id ? 'chip-btn-active' : ''}`}
              onClick={() => setPeriod(p.id)}
            >
              {p.label}
            </button>
          ))}
        </div>
        {period === 'custom' && (
          <div className="report-date-row">
            <label>
              С
              <input type="date" value={customFrom} onChange={(e) => setCustomFrom(e.target.value)} />
            </label>
            <label>
              По
              <input type="date" value={customTo} onChange={(e) => setCustomTo(e.target.value)} />
            </label>
          </div>
        )}
        <button type="button" className="btn-primary" onClick={generate} disabled={loading}>
          {loading ? 'Формирование…' : 'Сформировать отчёт'}
        </button>
      </div>

      {lastReport && (
        <>
          <div className="page-card">
            <p className="report-summary-line">
              Период: {lastReport.period.from} — {lastReport.period.to} · Записей:{' '}
              {lastReport.rows.length} · Средний KPI: {lastReport.summary.avgKpi.toFixed(1)}% ·
              Среднее число пациентов: {lastReport.summary.avgPatients.toFixed(1)}
              {approved && (
                <span className="report-approved-badge"> · Утверждён главным врачом</span>
              )}
            </p>
            <div className="btn-row flex-wrap">
              <button
                type="button"
                className="btn-outline"
                onClick={() => downloadJson(`workload_${period}.json`, lastReport)}
              >
                JSON
              </button>
              <button
                type="button"
                className="btn-outline"
                onClick={() => downloadXml(`workload_${period}.xml`, reportToXml(lastReport))}
              >
                XML
              </button>
              <button
                type="button"
                className="btn-outline"
                onClick={() => downloadWorkloadPdf(lastReport, `workload_${period}.pdf`)}
              >
                PDF
              </button>
              <button
                type="button"
                className="btn-outline"
                onClick={() => downloadWorkloadXlsx(lastReport, `workload_${period}.xlsx`)}
              >
                XLSX
              </button>
              {canExportEgisz(role) && (
                <button
                  type="button"
                  className="btn-outline"
                  onClick={() =>
                    downloadJson(`egisz_export_${period}.json`, {
                      ...lastReport,
                      format: 'egisz',
                      exportedAt: new Date().toISOString(),
                    })
                  }
                >
                  ЕГИСЗ (JSON)
                </button>
              )}
              {canApproveReports(role) && !approved && (
                <button
                  type="button"
                  className="btn-primary"
                  onClick={async () => {
                    const { data: { user } } = await supabase.auth.getUser()
                    if (!user) return
                    await approveReportInDb(lastReport, user.id, chiefName)
                    setApproved(true)
                    downloadJson(`report_approval_${period}.json`, {
                      decision: 'approved',
                      chiefName,
                      at: new Date().toISOString(),
                      report: lastReport,
                    })
                  }}
                >
                  Утвердить отчёт
                </button>
              )}
            </div>
          </div>

          <div className="page-card">
            <h2 className="report-section-title">Динамика загрузки (KPI %)</h2>
            <WorkloadChart
              period={period}
              actual={dynamics}
              forecast={[]}
              emptyHint="Нет данных за выбранный период"
            />
          </div>

          <div className="report-grid-2">
            <div className="page-card">
              <h2 className="report-section-title">Средние по отделениям</h2>
              <table className="crm-table">
                <thead>
                  <tr>
                    <th>Отделение</th>
                    <th>Ср. KPI</th>
                    <th>Ср. пациенты</th>
                    <th>Записей</th>
                  </tr>
                </thead>
                <tbody>
                  {deptAvgs.length ? (
                    deptAvgs.map((d) => (
                      <tr key={d.name}>
                        <td>{d.name}</td>
                        <td>{d.avgKpi.toFixed(1)}%</td>
                        <td>{d.avgPatients.toFixed(1)}</td>
                        <td>{d.records}</td>
                      </tr>
                    ))
                  ) : (
                    <tr>
                      <td colSpan={4}>Нет данных</td>
                    </tr>
                  )}
                </tbody>
              </table>
            </div>
            <div className="page-card">
              <h2 className="report-section-title">Средние по специальностям</h2>
              <table className="crm-table">
                <thead>
                  <tr>
                    <th>Специальность</th>
                    <th>Ср. KPI</th>
                    <th>Ср. пациенты</th>
                    <th>Записей</th>
                  </tr>
                </thead>
                <tbody>
                  {specialtyAvgs.length ? (
                    specialtyAvgs.map((s) => (
                      <tr key={s.name}>
                        <td>{s.name}</td>
                        <td>{s.avgKpi.toFixed(1)}%</td>
                        <td>{s.avgPatients.toFixed(1)}</td>
                        <td>{s.records}</td>
                      </tr>
                    ))
                  ) : (
                    <tr>
                      <td colSpan={4}>Нет данных</td>
                    </tr>
                  )}
                </tbody>
              </table>
            </div>
          </div>

          <div className="page-card">
            <h2 className="report-section-title">Табличные данные</h2>
            <div className="crm-table-wrap">
              <table className="crm-table">
                <thead>
                  <tr>
                    <th>Врач</th>
                    <th>Дата</th>
                    <th>KPI</th>
                    <th>Пациенты</th>
                    <th>Отделение</th>
                    <th>Специальность</th>
                  </tr>
                </thead>
                <tbody>
                  {lastReport.rows.map((r, i) => (
                    <tr key={i}>
                      <td>{r.doctorName}</td>
                      <td>{r.date}</td>
                      <td>{r.kpiPercent}%</td>
                      <td>{r.patientsCount}</td>
                      <td>{r.department}</td>
                      <td>{r.specialty}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </>
      )}
    </div>
  )
}
