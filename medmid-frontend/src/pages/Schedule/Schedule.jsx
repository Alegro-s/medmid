import { useEffect, useState } from 'react'
import { supabase } from '../../lib/supabase'

export default function Schedule() {
  const [appointments, setAppointments] = useState([])
  const [doctors, setDoctors] = useState([])
  const [selectedDoctorId, setSelectedDoctorId] = useState('all')
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    const fetchDoctors = async () => {
      const { data } = await supabase.from('doctors').select('id, full_name')
      setDoctors(data || [])
    }
    fetchDoctors()
  }, [])

  useEffect(() => {
    fetchAppointments()
  }, [selectedDoctorId])

  const fetchAppointments = async () => {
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

    if (selectedDoctorId !== 'all') {
      query = query.eq('doctor_id', selectedDoctorId)
    }

    const { data, error } = await query
    if (error) console.error(error)
    else setAppointments(data || [])
    setLoading(false)
  }

  return (
    <div>
      <h2 className="text-2xl font-semibold text-gray-800 mb-6">Расписание на сегодня</h2>

      <div className="mb-4 flex items-center space-x-4">
        <label className="text-gray-700">Фильтр по врачу:</label>
        <select
          value={selectedDoctorId}
          onChange={(e) => setSelectedDoctorId(e.target.value)}
          className="border border-gray-300 rounded-md py-2 px-3 focus:outline-none focus:ring-blue-500 focus:border-blue-500"
        >
          <option value="all">Все врачи</option>
          {doctors.map((doc) => (
            <option key={doc.id} value={doc.id}>{doc.full_name}</option>
          ))}
        </select>
      </div>

      <div className="bg-white rounded-lg shadow overflow-hidden">
        <ul className="divide-y divide-gray-200">
          {loading ? (
            <li className="px-6 py-4 text-gray-500">Загрузка...</li>
          ) : appointments.length === 0 ? (
            <li className="px-6 py-4 text-gray-500">Нет записей на сегодня</li>
          ) : (
            appointments.map((app) => (
              <li key={app.id} className="px-6 py-4 flex items-center">
                <span className="w-20 font-medium text-gray-900">
                  {new Date(app.appointment_time).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                </span>
                <span className="ml-4 text-gray-700">{app.patients?.full_name}</span>
                <span className="ml-auto text-sm text-gray-500">{app.doctors?.full_name}</span>
              </li>
            ))
          )}
        </ul>
      </div>
    </div>
  )
}