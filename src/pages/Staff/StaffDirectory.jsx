import { useEffect, useState } from 'react'
import { supabase } from '../../lib/supabase'
import StaffProfileSheet from '../../components/StaffProfileSheet'
import { useRole } from '../../lib/RoleContext'
import { shareColleagueCard } from '../../lib/share'
import { IconShare } from '../../components/icons'

function avatarUrl(name) {
  return `https://ui-avatars.com/api/?name=${encodeURIComponent(name || 'DR')}&background=34A853&color=fff&size=64&bold=true`
}

export default function StaffDirectory() {
  const [staff, setStaff] = useState([])
  const [loading, setLoading] = useState(true)
  const [q, setQ] = useState('')
  const [selected, setSelected] = useState(null)
  const [sort, setSort] = useState('kpi_desc')

  useEffect(() => {
    const load = async () => {
      setLoading(true)
      const since = new Date()
      since.setDate(since.getDate() - 14)
      const sinceStr = since.toISOString().split('T')[0]

      const { data: doctors = [] } = await supabase
        .from('doctors')
        .select('id, full_name, specialization, organization_name, contact_email, contact_phone, user_id')
        .order('full_name')

      const { data: daily = [] } = await supabase
        .from('doctor_workload_daily')
        .select('doctor_id, work_date, kpi_percent, patients_count')
        .gte('work_date', sinceStr)
        .order('work_date', { ascending: false })

      const { data: appts = [] } = await supabase
        .from('appointments')
        .select('doctor_id, status, appointment_date, appointment_time')

      const today = new Date().toISOString().split('T')[0]

      const list = doctors.map((d) => {
        const rows = daily.filter((r) => r.doctor_id === d.id)
        const latest = rows[0]
        const todayAppts = appts.filter((a) => {
          if (a.doctor_id !== d.id) return false
          const raw = (a.appointment_time || a.appointment_date || '').slice(0, 10)
          return raw === today
        })
        return {
          ...d,
          kpi: latest?.kpi_percent ?? 0,
          patients_count: latest?.patients_count ?? 0,
          appointments_today: todayAppts.length,
          records_14d: rows.length,
        }
      })

      setStaff(list)
      setLoading(false)
    }
    load()
  }, [])

  const filtered = staff
    .filter((s) => (s.full_name || '').toLowerCase().includes(q.toLowerCase()))
    .sort((a, b) => {
      if (sort === 'name') return (a.full_name || '').localeCompare(b.full_name || '')
      if (sort === 'kpi_asc') return (a.kpi || 0) - (b.kpi || 0)
      return (b.kpi || 0) - (a.kpi || 0)
    })

  return (
    <div className="page-stack">
      <header className="page-header">
        <h1 className="page-title">Коллеги</h1>
        <p className="page-subtitle">
          Загруженность, пациенты и контакты — как в мессенджере. Нажмите на строку для профиля.
        </p>
      </header>

      <div className="page-card yandex-toolbar">
        <input
          type="search"
          className="yandex-search"
          placeholder="Поиск по ФИО, отделению…"
          value={q}
          onChange={(e) => setQ(e.target.value)}
        />
        <select className="field-soft" value={sort} onChange={(e) => setSort(e.target.value)}>
          <option value="kpi_desc">KPI ↓</option>
          <option value="kpi_asc">KPI ↑</option>
          <option value="name">По имени</option>
        </select>
      </div>

      {loading ? (
        <p className="text-muted">Загрузка…</p>
      ) : !filtered.length ? (
        <div className="page-card">
          <p>Нет данных о врачах. Администратор может импортировать загруженность в разделе «Админ».</p>
        </div>
      ) : (
        <div className="staff-table-wrap page-card">
          <table className="crm-table staff-table">
            <thead>
              <tr>
                <th />
                <th>ФИО</th>
                <th>Отделение</th>
                <th>KPI</th>
                <th>Пациенты</th>
                <th>Сегодня</th>
                <th />
              </tr>
            </thead>
            <tbody>
              {filtered.map((s) => (
                <tr key={s.id} className="staff-row" onClick={() => setSelected(s)}>
                  <td>
                    <img src={avatarUrl(s.full_name)} alt="" className="staff-avatar-sm" />
                  </td>
                  <td>
                    <strong>{s.full_name}</strong>
                    <div className="text-muted text-sm">{s.specialization || '—'}</div>
                  </td>
                  <td>{s.organization_name || '—'}</td>
                  <td>
                    <span className={`kpi-badge ${s.kpi >= 85 ? 'kpi-high' : s.kpi >= 60 ? 'kpi-mid' : 'kpi-low'}`}>
                      {Number(s.kpi).toFixed(0)}%
                    </span>
                  </td>
                  <td>{s.patients_count}</td>
                  <td>{s.appointments_today}</td>
                  <td>
                    <button
                      type="button"
                      className="btn-ghost btn-sm btn-icon"
                      onClick={(e) => {
                        e.stopPropagation()
                        shareColleagueCard(s)
                      }}
                      aria-label="Поделиться"
                    >
                      <IconShare size={18} />
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      <StaffProfileSheet staff={selected} onClose={() => setSelected(null)} />
    </div>
  )
}
