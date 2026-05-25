import { useEffect, useState } from 'react'
import { supabase } from '../../lib/supabase'
import { Link } from 'react-router-dom'

export default function InstitutionDashboard() {
  const [loading, setLoading] = useState(true)
  const [doctorCount, setDoctorCount] = useState(0)
  const [avgKpi, setAvgKpi] = useState(0)
  const [appts, setAppts] = useState({ scheduled: 0, completed: 0, cancelled: 0 })

  useEffect(() => {
    const run = async () => {
      setLoading(true)
      try {
        const { data: doctors = [] } = await supabase.from('doctors').select('id')
        setDoctorCount(doctors.length)

        const from = new Date()
        from.setDate(from.getDate() - 30)
        const fromStr = from.toISOString().split('T')[0]
        const { data: daily = [] } = await supabase
          .from('doctor_workload_daily')
          .select('kpi_percent')
          .gte('work_date', fromStr)
        const kpis = daily.map((d) => Number(d.kpi_percent) || 0).filter((x) => x > 0)
        setAvgKpi(kpis.length ? kpis.reduce((a, b) => a + b, 0) / kpis.length : 0)

        const { data: appointments = [] } = await supabase.from('appointments').select('status')
        setAppts({
          scheduled: appointments.filter((a) => a.status === 'scheduled').length,
          completed: appointments.filter((a) => a.status === 'completed').length,
          cancelled: appointments.filter((a) => a.status === 'cancelled').length,
        })
      } finally {
        setLoading(false)
      }
    }
    run()
  }, [])

  if (loading) return <p className="text-muted p-6">Загрузка агрегированной сводки…</p>

  return (
    <div className="page-stack">
      <header className="page-header">
        <h1 className="page-title">Учреждение</h1>
        <p className="page-subtitle">Агрегированные показатели по всем врачам и записям</p>
      </header>

      <div className="kpi-grid app-surface p-5">
        <div className="kpi-card">
          <div className="kpi-value">{doctorCount}</div>
          <div className="kpi-label">Врачей в базе</div>
        </div>
        <div className="kpi-card">
          <div className="kpi-value">{avgKpi.toFixed(0)}%</div>
          <div className="kpi-label">Средний KPI (30 дн.)</div>
        </div>
        <div className="kpi-card">
          <div className="kpi-value">{appts.scheduled}</div>
          <div className="kpi-label">Запланировано</div>
        </div>
        <div className="kpi-card">
          <div className="kpi-value">{appts.completed}</div>
          <div className="kpi-label">Завершено</div>
        </div>
        <div className="kpi-card">
          <div className="kpi-value">{appts.cancelled}</div>
          <div className="kpi-label">Отменено</div>
        </div>
      </div>

      <p className="text-muted text-sm">
        Детальные отчёты и утверждение — в разделе{' '}
        <Link to="/reports" className="text-[var(--accent)] font-medium">
          Отчёты
        </Link>
        .
      </p>
    </div>
  )
}
