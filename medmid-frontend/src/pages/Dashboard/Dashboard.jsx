import { useState, useEffect } from 'react'
import { supabase } from '../../lib/supabase'
import WorkloadChart from '../../components/WorkloadChart'

export default function Dashboard() {
  const [user, setUser] = useState(null)
  const [doctors, setDoctors] = useState([])
  const [chartPeriod, setChartPeriod] = useState('day')

  useEffect(() => {
    const getUser = async () => {
      const { data: { user } } = await supabase.auth.getUser()
      setUser(user)
    }
    getUser()

    const fetchDoctors = async () => {
      const { data } = await supabase.from('doctors').select('*')
      setDoctors(data || [])
    }
    fetchDoctors()
  }, [])

  const recentAppointments = [
    { time: '09:30', patient: 'Иванов И.И.', doctor: 'Петрова А.С.' },
    { time: '10:00', patient: 'Петров П.П.', doctor: 'Сидоров П.А.' },
    { time: '10:30', patient: 'Сидорова М.И.', doctor: 'Козлова Е.В.' },
    { time: '11:00', patient: 'Кузнецов А.А.', doctor: 'Иванов И.И.' },
  ]

  return (
    <div className="space-y-8">
      <div>
        <h1 className="text-3xl font-bold text-gray-800">Здравствуйте, {user?.email?.split('@')[0] || 'Врач'}!</h1>
        <p className="text-gray-500 mt-1">Вот что происходит сегодня</p>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        <div className="bg-white rounded-xl shadow-lg p-6">
          <div className="flex justify-between items-center mb-4">
            <h2 className="text-xl font-semibold text-gray-800">Моя загруженность</h2>
            <div className="flex space-x-2">
              {['day', 'week', 'month'].map((p) => (
                <button
                  key={p}
                  onClick={() => setChartPeriod(p)}
                  className={`px-3 py-1 text-sm rounded-full transition ${
                    chartPeriod === p
                      ? 'bg-blue-600 text-white'
                      : 'bg-gray-100 text-gray-600 hover:bg-gray-200'
                  }`}
                >
                  {p === 'day' ? 'День' : p === 'week' ? 'Неделя' : 'Месяц'}
                </button>
              ))}
            </div>
          </div>
          <WorkloadChart period={chartPeriod} />
          <div className="mt-4 text-center text-gray-600">
            Средняя загруженность:{' '}
            <span className="font-bold text-blue-600">
              {chartPeriod === 'day' ? '58%' : chartPeriod === 'week' ? '62%' : '61%'}
            </span>
          </div>
        </div>

        <div className="bg-white rounded-xl shadow-lg p-6">
          <h2 className="text-xl font-semibold text-gray-800 mb-4">Загруженность коллег</h2>
          <ul className="space-y-4">
            {doctors.slice(0, 5).map((doc) => {
              const workload = Math.floor(Math.random() * 60 + 20)
              return (
                <li key={doc.id}>
                  <div className="flex justify-between text-sm mb-1">
                    <span className="text-gray-700">{doc.full_name}</span>
                    <span className="font-medium text-blue-600">{workload}%</span>
                  </div>
                  <div className="w-full bg-gray-200 rounded-full h-2">
                    <div className="bg-blue-600 h-2 rounded-full" style={{ width: `${workload}%` }}></div>
                  </div>
                </li>
              )
            })}
          </ul>
          <button className="mt-4 text-blue-600 hover:underline text-sm font-medium">Показать всех →</button>
        </div>
      </div>

      <div className="bg-white rounded-xl shadow-lg p-6">
        <h2 className="text-xl font-semibold text-gray-800 mb-4">Ближайшие записи</h2>
        <div className="overflow-x-auto">
          <table className="min-w-full divide-y divide-gray-200">
            <thead className="bg-gray-50">
              <tr>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Время</th>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Пациент</th>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Врач</th>
              </tr>
            </thead>
            <tbody className="bg-white divide-y divide-gray-200">
              {recentAppointments.map((app, idx) => (
                <tr key={idx} className="hover:bg-gray-50">
                  <td className="px-6 py-4 whitespace-nowrap text-sm font-medium text-gray-900">{app.time}</td>
                  <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-500">{app.patient}</td>
                  <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-500">{app.doctor}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  )
}