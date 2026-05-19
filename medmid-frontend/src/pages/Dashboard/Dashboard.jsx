import { useState, useEffect } from 'react'
import { Link } from 'react-router-dom'
import { supabase } from '../../lib/supabase'
import { doctorResolveHint, resolveDoctorId } from '../../lib/resolveDoctor'
import WorkloadChart from '../../components/WorkloadChart'

export default function Dashboard() {
  const [user, setUser] = useState(null)
  const [doctorBanner, setDoctorBanner] = useState('')
  const [doctorLoad, setDoctorLoad] = useState([])
  const [chartPeriod, setChartPeriod] = useState('day')
  const [sortBy, setSortBy] = useState('desc')
  const [nameFilter, setNameFilter] = useState('')
  const [workloadSeries, setWorkloadSeries] = useState([])
  const [forecastSeries, setForecastSeries] = useState([])
  const [kpiCurrent, setKpiCurrent] = useState(0)
  const [visibleDoctors, setVisibleDoctors] = useState(8)
  const [apptStats, setApptStats] = useState({ scheduled: 0, completed: 0, cancelled: 0, today: 0 })

  useEffect(() => {
    const loadDashboard = async () => {
      setDoctorBanner('')
      const { data: { user: currentUser } } = await supabase.auth.getUser()
      setUser(currentUser)

      let resolvedId = null
      if (currentUser) {
        try {
          const resolved = await resolveDoctorId(currentUser)
          resolvedId = resolved.id
          if (!resolved.id) {
            setDoctorBanner(doctorResolveHint(resolved.reason))
          }
        } catch (e) {
          setDoctorBanner(e.message || String(e))
        }
      }

      const { data: doctors = [] } = await supabase.from('doctors').select('id, user_id, full_name')
      const todayStart = new Date()
      todayStart.setHours(0, 0, 0, 0)
      const todayEnd = new Date(todayStart)
      todayEnd.setHours(23, 59, 59, 999)
      let apptQuery = supabase.from('appointments').select('id, status, appointment_time, appointment_date')
      if (resolvedId) apptQuery = apptQuery.eq('doctor_id', resolvedId)
      const { data: appts = [] } = await apptQuery
      const todayCount = appts.filter((a) => {
        const raw = a.appointment_time || a.appointment_date
        if (!raw) return false
        const d = new Date(raw)
        return d >= todayStart && d <= todayEnd
      }).length
      setApptStats({
        scheduled: appts.filter((a) => a.status === 'scheduled').length,
        completed: appts.filter((a) => a.status === 'completed').length,
        cancelled: appts.filter((a) => a.status === 'cancelled').length,
        today: todayCount,
      })
      const { data: daily = [] } = await supabase
        .from('doctor_workload_daily')
        .select('doctor_id, work_date, kpi_percent, patients_count, minutes_per_patient, working_minutes')
        .order('work_date', { ascending: false })

      const byDoctor = doctors.map((doc) => {
        const rows = daily.filter((row) => row.doctor_id === doc.id)
        const latest = rows[0]
        return {
          id: doc.id,
          full_name: doc.full_name,
          kpi: latest?.kpi_percent ?? 0,
          patients_count: latest?.patients_count ?? 0,
        }
      })
      setDoctorLoad(byDoctor)

      const meRows = resolvedId
        ? daily
            .filter((row) => row.doctor_id === resolvedId)
            .slice(0, 14)
            .reverse()
            .map((row, index) => ({ x: index + 1, y: Number(row.kpi_percent || 0), label: row.work_date }))
        : []

      if (meRows.length > 0) {
        setWorkloadSeries(meRows)
        setKpiCurrent(meRows[meRows.length - 1].y)
        setForecastSeries(buildLinearForecast(meRows, 7))
      } else {
        setWorkloadSeries([])
        setForecastSeries([])
        setKpiCurrent(0)
      }
    }
    loadDashboard()
  }, [])

  const filteredDoctors = doctorLoad
    .filter((doc) => doc.full_name?.toLowerCase().includes(nameFilter.toLowerCase()))
    .sort((a, b) => (sortBy === 'desc' ? b.kpi - a.kpi : a.kpi - b.kpi))

  return (
    <div className="crm-page space-y-6">
      <div>
        <h1 className="crm-title">Здравствуйте, {user?.email?.split('@')[0] || 'Врач'}!</h1>
        <p className="text-muted mt-1">Оперативная сводка по загруженности и расписанию</p>
      </div>

      {doctorBanner && <div className="crm-banner">{doctorBanner}</div>}

      <section className="app-surface p-5">
        <h2 className="text-lg font-semibold text-main m-0 mb-4">Сводка KPI</h2>
        <div className="kpi-grid">
          <div className="kpi-card">
            <div className="kpi-value">{kpiCurrent.toFixed(0)}%</div>
            <div className="kpi-label">Моя загруженность</div>
          </div>
          <div className="kpi-card">
            <div className="kpi-value">{apptStats.today}</div>
            <div className="kpi-label">Врачей в системе</div>
          </div>
          <div className="kpi-card">
            <div className="kpi-value">{filteredDoctors[0]?.kpi?.toFixed(0) ?? '—'}%</div>
            <div className="kpi-label">Лидер по KPI</div>
          </div>
          <div className="kpi-card kpi-card-link">
            <Link to="/schedule" className="kpi-link">
              Управление записями →
            </Link>
          </div>
        </div>
      </section>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <section className="app-surface p-5">
          <div className="flex flex-wrap justify-between items-center gap-3 mb-4">
            <h2 className="text-lg font-semibold text-main m-0">График загрузки</h2>
            <div className="crm-tab-group">
              {['day', 'week', 'month'].map((p) => (
                <button
                  key={p}
                  type="button"
                  onClick={() => setChartPeriod(p)}
                  className={`crm-tab ${chartPeriod === p ? 'crm-tab-active' : ''}`}
                >
                  {p === 'day' ? 'День' : p === 'week' ? 'Неделя' : 'Месяц'}
                </button>
              ))}
            </div>
          </div>
          <WorkloadChart
            period={chartPeriod}
            actual={workloadSeries}
            forecast={forecastSeries}
            emptyHint={
              doctorBanner || 'Данные загруженности появятся после записей пациентов на приём.'
            }
          />
          <p className="text-center text-muted mt-4 mb-0">
            Текущий KPI: <span className="font-bold text-[var(--accent)]">{kpiCurrent.toFixed(1)}%</span>
          </p>
        </section>

        <section className="app-surface p-5">
          <div className="flex flex-wrap items-center justify-between gap-3 mb-4">
            <h2 className="text-lg font-semibold text-main m-0">Загруженность коллег</h2>
            <div className="flex items-center gap-2">
              <input
                value={nameFilter}
                onChange={(e) => setNameFilter(e.target.value)}
                className="field-soft px-2 py-1 text-sm"
                placeholder="Поиск по ФИО"
              />
              <select
                value={sortBy}
                onChange={(e) => setSortBy(e.target.value)}
                className="field-soft px-2 py-1 text-sm"
              >
                <option value="desc">По убыванию</option>
                <option value="asc">По возрастанию</option>
              </select>
            </div>
          </div>
          <ul className="doctor-load-list">
            {filteredDoctors.slice(0, visibleDoctors).map((doc) => {
              const workload = Number(doc.kpi || 0)
              return (
                <li key={doc.id}>
                  <div className="flex justify-between text-sm mb-1">
                    <span className="text-main">{doc.full_name}</span>
                    <span className="font-medium text-[var(--accent)]">{workload}%</span>
                  </div>
                  <div className="load-bar">
                    <div className="load-bar-fill" style={{ width: `${Math.min(100, workload)}%` }} />
                  </div>
                </li>
              )
            })}
          </ul>
          {filteredDoctors.length > visibleDoctors && (
            <button
              type="button"
              className="mt-4 text-sm font-medium text-[var(--accent)]"
              onClick={() => setVisibleDoctors((v) => v + 8)}
            >
              Показать ещё
            </button>
          )}
        </section>
      </div>
    </div>
  )
}

function buildLinearForecast(points, horizon = 7) {
  if (!points.length) return []
  const n = points.length
  const sumX = points.reduce((acc, p) => acc + p.x, 0)
  const sumY = points.reduce((acc, p) => acc + p.y, 0)
  const sumXY = points.reduce((acc, p) => acc + p.x * p.y, 0)
  const sumX2 = points.reduce((acc, p) => acc + p.x * p.x, 0)
  const denominator = (n * sumX2) - (sumX * sumX)
  const a0 = denominator === 0 ? 0 : ((n * sumXY) - (sumX * sumY)) / denominator
  const a1 = (sumY - (a0 * sumX)) / n
  return Array.from({ length: horizon }).map((_, index) => {
    const x = n + index + 1
    const y = Math.max(0, Math.min(100, (a0 * x) + a1))
    return { x, y, label: `Прогноз ${index + 1}` }
  })
}

