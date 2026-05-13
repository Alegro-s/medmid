import { BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, Line } from 'recharts'

const dataMap = {
  day: [
    { name: '9:00', value: 45 },
    { name: '10:00', value: 60 },
    { name: '11:00', value: 80 },
    { name: '12:00', value: 40 },
    { name: '13:00', value: 30 },
    { name: '14:00', value: 70 },
    { name: '15:00', value: 90 },
    { name: '16:00', value: 55 },
  ],
  week: [
    { name: 'Пн', value: 65 },
    { name: 'Вт', value: 70 },
    { name: 'Ср', value: 80 },
    { name: 'Чт', value: 55 },
    { name: 'Пт', value: 75 },
    { name: 'Сб', value: 20 },
    { name: 'Вс', value: 10 },
  ],
  month: [
    { name: '1-7', value: 68 },
    { name: '8-14', value: 72 },
    { name: '15-21', value: 64 },
    { name: '22-28', value: 58 },
    { name: '29-31', value: 42 },
  ],
}

export default function WorkloadChart({ period = 'day', actual = [], forecast = [] }) {
  const fallback = dataMap[period] || dataMap.day
  const merged = actual.length
    ? [
        ...actual.map((item) => ({ name: item.label, value: item.y, forecast: null })),
        ...forecast.map((item) => ({ name: item.label, value: null, forecast: item.y })),
      ]
    : fallback

  return (
    <ResponsiveContainer width="100%" height={300}>
      <BarChart data={merged} margin={{ top: 20, right: 30, left: 0, bottom: 5 }}>
        <CartesianGrid strokeDasharray="3 3" />
        <XAxis dataKey="name" />
        <YAxis unit="%" />
        <Tooltip formatter={(value) => `${value}%`} />
        <Bar dataKey="value" fill="#2563eb" radius={[4, 4, 0, 0]} />
        <Line type="monotone" dataKey="forecast" stroke="#ef4444" strokeWidth={2} dot={false} />
      </BarChart>
    </ResponsiveContainer>
  )
}