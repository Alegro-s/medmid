import { useState, useEffect } from 'react'
import { supabase } from '../../lib/supabase'

export default function AppointmentForm() {
  const [fio, setFio] = useState('')
  const [snils, setSnils] = useState('')
  const [date, setDate] = useState('')
  const [doctorId, setDoctorId] = useState('')
  const [doctors, setDoctors] = useState([])
  const [message, setMessage] = useState({ type: '', text: '' })

  useEffect(() => {
    const fetchDoctors = async () => {
      const { data } = await supabase.from('doctors').select('id, full_name')
      setDoctors(data || [])
    }
    fetchDoctors()
  }, [])

  const handleSubmit = async (e) => {
    e.preventDefault()
    setMessage({ type: '', text: '' })

    try {
      let patientId
      const { data: existingPatient, error: findError } = await supabase
        .from('patients')
        .select('id')
        .eq('snils', snils)
        .maybeSingle()

      if (findError) throw findError

      if (existingPatient) {
        patientId = existingPatient.id
      } else {
        const { data: newPatient, error: createError } = await supabase
          .from('patients')
          .insert([{ full_name: fio, snils }])
          .select()
          .single()
        if (createError) throw createError
        patientId = newPatient.id
      }

      const appointmentTime = new Date(date).toISOString()
      const { error: appointmentError } = await supabase
        .from('appointments')
        .insert([{
          doctor_id: doctorId,
          patient_id: patientId,
          appointment_time: appointmentTime,
          status: 'scheduled'
        }])

      if (appointmentError) throw appointmentError

      setMessage({ type: 'success', text: 'Запись успешно создана!' })
      setFio('')
      setSnils('')
      setDate('')
      setDoctorId('')
    } catch (err) {
      setMessage({ type: 'error', text: 'Ошибка: ' + err.message })
    }
  }

  return (
    <div>
      <h2 className="text-2xl font-semibold text-gray-800 mb-6">Форма записи на приём</h2>
      <form onSubmit={handleSubmit} className="bg-white rounded-lg shadow p-6 space-y-6 max-w-xl">
        <div>
          <label className="block text-sm font-medium text-gray-700 mb-1">ФИО</label>
          <input
            type="text"
            value={fio}
            onChange={(e) => setFio(e.target.value)}
            required
            className="w-full border border-gray-300 rounded-md shadow-sm py-2 px-3 focus:outline-none focus:ring-blue-500 focus:border-blue-500"
          />
        </div>

        <div>
          <label className="block text-sm font-medium text-gray-700 mb-1">СНИЛС</label>
          <input
            type="text"
            value={snils}
            onChange={(e) => setSnils(e.target.value)}
            required
            className="w-full border border-gray-300 rounded-md shadow-sm py-2 px-3 focus:outline-none focus:ring-blue-500 focus:border-blue-500"
          />
        </div>

        <div>
          <label className="block text-sm font-medium text-gray-700 mb-1">Дата и время</label>
          <input
            type="datetime-local"
            value={date}
            onChange={(e) => setDate(e.target.value)}
            required
            className="w-full border border-gray-300 rounded-md shadow-sm py-2 px-3 focus:outline-none focus:ring-blue-500 focus:border-blue-500"
          />
        </div>

        <div>
          <label className="block text-sm font-medium text-gray-700 mb-1">Врач</label>
          <select
            value={doctorId}
            onChange={(e) => setDoctorId(e.target.value)}
            required
            className="w-full border border-gray-300 rounded-md shadow-sm py-2 px-3 focus:outline-none focus:ring-blue-500 focus:border-blue-500"
          >
            <option value="">Выберите врача</option>
            {doctors.map((doc) => (
              <option key={doc.id} value={doc.id}>{doc.full_name}</option>
            ))}
          </select>
        </div>

        {message.text && (
          <div className={`p-3 rounded-md ${
            message.type === 'success' ? 'bg-green-50 text-green-700' : 'bg-red-50 text-red-700'
          }`}>
            {message.text}
          </div>
        )}

        <button
          type="submit"
          className="w-full bg-blue-600 text-white py-2 px-4 rounded-md hover:bg-blue-700 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-blue-500"
        >
          Записаться на приём
        </button>
      </form>
    </div>
  )
}