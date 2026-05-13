import { useCallback, useEffect, useState } from 'react'
import { supabase } from '../../lib/supabase'

export default function Schedule() {
  const [appointments, setAppointments] = useState([])
  const [doctors, setDoctors] = useState([])
  const [selectedDoctorId, setSelectedDoctorId] = useState('all')
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [page, setPage] = useState(0)
  const pageSize = 20

  useEffect(() => {
    const fetchDoctors = async () => {
      const { data } = await supabase.from('doctors').select('id, full_name')
      setDoctors(data || [])
    }
    fetchDoctors()
  }, [])

  const fetchAppointments = useCallback(async () => {
    setLoading(true)
    const today = new Date().toISOString().split('T')[0]
    let query = supabase
      .from('appointments')
      .select(`
        id,
        appointment_time,
        patients ( full_name ),
        doctors ( full_name, id )
      `)
      .gte('appointment_time', `${today}T00:00:00`)
      .lt('appointment_time', `${today}T23:59:59`)
      .order('appointment_time')
      .range(page * pageSize, (page + 1) * pageSize - 1)

    if (selectedDoctorId !== 'all') {
      query = query.eq('doctor_id', selectedDoctorId)
    }

    const { data, error } = await query
    if (error) {
      let msg = error.message || 'Не удалось загрузить расписание'
      if (msg.includes('permission denied')) {
        msg +=
          ' Выполните в Supabase SQL: shared_supabase/migrations/006_authenticated_grants_profiles_insert.sql'
      }
      setError(msg)
      setAppointments([])
    } else {
      setError('')
      setAppointments(data || [])
    }
    setLoading(false)
  }, [selectedDoctorId, page])

  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect
    fetchAppointments()
  }, [fetchAppointments])

  return (
    <div>
      <h2 className="text-2xl font-semibold text-main mb-6">Расписание на сегодня</h2>

      <div className="mb-4 flex items-center space-x-4">
        <label className="text-main">Фильтр по врачу:</label>
        <select
          value={selectedDoctorId}
          onChange={(e) => setSelectedDoctorId(e.target.value)}
          className="field-soft py-2 px-3 focus:outline-none focus:ring-blue-500"
        >
          <option value="all">Все врачи</option>
          {doctors.map((doc) => (
            <option key={doc.id} value={doc.id}>{doc.full_name}</option>
          ))}
        </select>
      </div>

      <div className="app-surface shadow-sm overflow-hidden">
        {error && (
          <div className="px-6 py-3 text-sm bg-red-50 text-red-700 border-b border-red-100">
            {error}
          </div>
        )}
        <ul className="divide-y divide-gray-200">
          {loading ? (
            <li className="px-6 py-4 text-muted">Загрузка...</li>
          ) : appointments.length === 0 ? (
            <li className="px-6 py-4 text-muted">Нет записей на сегодня</li>
          ) : (
            appointments.map((app) => (
              <li key={app.id} className="px-6 py-4 flex items-center">
                <span className="w-20 font-medium text-main">
                  {new Date(app.appointment_time).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                </span>
                <span className="ml-4 text-main">{app.patients?.full_name}</span>
                <span className="ml-auto text-sm text-muted">{app.doctors?.full_name}</span>
              </li>
            ))
          )}
        </ul>
      </div>
      <div className="mt-4 flex items-center gap-2">
        <button
          disabled={page === 0}
          onClick={() => setPage((p) => Math.max(0, p - 1))}
          className="px-3 py-1 rounded-md border border-slate-300 disabled:opacity-50"
        >
          Назад
        </button>
        <span className="text-sm text-slate-500">Страница {page + 1}</span>
        <button
          disabled={appointments.length < pageSize}
          onClick={() => setPage((p) => p + 1)}
          className="px-3 py-1 rounded-md border border-slate-300 disabled:opacity-50"
        >
          Вперед
        </button>
      </div>
    </div>
  )
}