import { useState, useEffect, useMemo } from 'react'
import { Link } from 'react-router-dom'
import WorkloadChart from '../../components/WorkloadChart'
import {
  loadDashboardMetrics,
  buildWorkloadSeries,
  buildLinearForecast,
} from '../../lib/dashboardData'
import { useRole } from '../../lib/RoleContext'
import { canViewInstitutionDashboard } from '../../lib/roles'

export default function Dashboard() {
  const { role } = useRole()
  const institutionView = canViewInstitutionDashboard(role)
  const [state, setState] = useState(null)
  const [chartPeriod, setChartPeriod] = useState('week')
  const [nameFilter, setNameFilter] = useState('')
  const [sortBy, setSortBy] = useState('desc')
  const [visibleDoctors, setVisibleDoctors] = useState(10)

  useEffect(() => {
    loadDashboardMetrics(institutionView).then(setState)
  }, [institutionView])

  const daily = state?.daily ?? []
  const resolvedId = state?.resolvedId ?? null

  const workloadSeries = useMemo(
    () =>
      buildWorkloadSeries(daily, {
        period: chartPeriod,
        institutionView,
        resolvedId,
      }),
    [daily, chartPeriod, institutionView, resolvedId]
  )

  const forecastSeries = useMemo(
    () => buildLinearForecast(workloadSeries, chartPeriod === 'day' ? 3 : 7),
    [workloadSeries, chartPeriod]
  )

  const kpiCurrent = workloadSeries.length ? workloadSeries[workloadSeries.length - 1].y : 0

  if (!state) {
    return <div className="text-muted p-6">Загрузка дашборда…</div>
  }

  const {
    user,
    doctorBanner,
    doctorLoad,
    kpiWarnBanner,
    avgInstitutionKpi,
    totalDoctors,
    apptStats,
    hasWorkloadData,
  } = state

  const filteredDoctors = doctorLoad
    .filter((doc) => doc.full_name?.toLowerCase().includes(nameFilter.toLowerCase()))
    .sort((a, b) => (sortBy === 'desc' ? b.kpi - a.kpi : a.kpi - b.kpi))

  return (
    <div className="crm-page space-y-6">
      <div>
        <h1 className="crm-title">
          Здравствуйте, {user?.email?.split('@')[0] || 'коллега'}!
        </h1>
        <p className="text-muted mt-1">
          {institutionView
            ? 'Сводка по учреждению — реальные данные из Supabase'
            : 'Ваша загруженность и команда'}
        </p>
      </div>

      {doctorBanner && !hasWorkloadData && (
        <div className="crm-banner crm-banner-warn">
          Профиль врача не привязан ({doctorBanner}). Дашборд показывает данные всего учреждения.
          Админ: выполните seed в Supabase или импорт загруженности.
        </div>
      )}
      {!hasWorkloadData && (
        <div className="crm-banner">
          Нет записей в doctor_workload_daily. Запустите{' '}
          <code>016_medmid_demo_data.sql</code> в Supabase или импорт в «Админ».
        </div>
      )}
      {kpiWarnBanner && <div className="crm-banner crm-banner-warn">{kpiWarnBanner}</div>}

      <section className="app-surface p-5">
        <h2 className="text-lg font-semibold text-main m-0 mb-4">Сводка KPI</h2>
        <div className="kpi-grid">
          <div className="kpi-card kpi-card-green">
            <div className="kpi-value">{kpiCurrent.toFixed(0)}%</div>
            <div className="kpi-label">{institutionView ? 'Средний KPI' : 'Моя загруженность'}</div>
          </div>
          <div className="kpi-card kpi-card-blue">
            <div className="kpi-value">{apptStats.today}</div>
            <div className="kpi-label">Записей сегодня</div>
          </div>
          <div className="kpi-card kpi-card-yellow">
            <div className="kpi-value">{avgInstitutionKpi.toFixed(0)}%</div>
            <div className="kpi-label">KPI учреждения</div>
          </div>
          <div className="kpi-card">
            <div className="kpi-value">{totalDoctors}</div>
            <div className="kpi-label">Врачей в базе</div>
          </div>
        </div>
        <div className="kpi-actions mt-4">
          <Link to="/staff" className="btn-outline btn-sm">Коллеги →</Link>
          <Link to="/reports" className="btn-outline btn-sm">Отчёты →</Link>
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
            key={chartPeriod}
            period={chartPeriod}
            actual={workloadSeries}
            forecast={forecastSeries}
            emptyHint="Импортируйте загруженность или выполните демо-миграцию в Supabase"
          />
          <p className="text-center text-muted mt-4 mb-0">
            Текущий KPI: <span className="font-bold text-[var(--google-blue)]">{kpiCurrent.toFixed(1)}%</span>
          </p>
        </section>

        <section className="app-surface p-5">
          <div className="flex flex-wrap items-center justify-between gap-3 mb-4">
            <h2 className="text-lg font-semibold text-main m-0">Загруженность коллег</h2>
            <Link to="/staff" className="text-sm font-medium text-[var(--google-blue)]">
              Вся таблица →
            </Link>
          </div>
          <div className="flex gap-2 mb-3">
            <input
              value={nameFilter}
              onChange={(e) => setNameFilter(e.target.value)}
              className="yandex-search flex-1"
              placeholder="Поиск"
            />
            <select value={sortBy} onChange={(e) => setSortBy(e.target.value)} className="field-soft text-sm">
              <option value="desc">KPI ↓</option>
              <option value="asc">KPI ↑</option>
            </select>
          </div>
          <ul className="doctor-load-list">
            {filteredDoctors.slice(0, visibleDoctors).map((doc) => {
              const workload = Number(doc.kpi || 0)
              return (
                <li key={doc.id}>
                  <div className="flex justify-between text-sm mb-1">
                    <span className="text-main">{doc.full_name}</span>
                    <span className="font-medium text-[var(--google-blue)]">{workload.toFixed(0)}%</span>
                  </div>
                  <div className="load-bar">
                    <div
                      className="load-bar-fill"
                      style={{
                        width: `${Math.min(100, workload)}%`,
                        background:
                          workload >= 85
                            ? 'var(--google-red)'
                            : workload >= 60
                              ? 'var(--google-yellow)'
                              : 'var(--google-green)',
                      }}
                    />
                  </div>
                </li>
              )
            })}
          </ul>
          {filteredDoctors.length > visibleDoctors && (
            <button
              type="button"
              className="mt-4 text-sm font-medium text-[var(--google-blue)]"
              onClick={() => setVisibleDoctors((v) => v + 10)}
            >
              Показать ещё
            </button>
          )}
        </section>
      </div>
    </div>
  )
}
