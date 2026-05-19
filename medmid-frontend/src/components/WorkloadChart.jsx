import { BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, Line } from 'recharts'

export default function WorkloadChart({ period = 'day', actual = [], forecast = [], emptyHint }) {
  if (!actual.length) {
    return (
      <div className="chart-empty">
        <p className="text-muted text-sm text-center px-4">
          {emptyHint || 'Нет данных загруженности за выбранный период. После привязки профиля врача показатели появятся здесь.'}
        </p>
      </div>
    )
  }

  const merged = [
    ...actual.map((item) => ({ name: item.label, value: item.y, forecast: null })),
    ...forecast.map((item) => ({ name: item.label, value: null, forecast: item.y })),
  ]

  return (
    <ResponsiveContainer width="100%" height={300}>
      <BarChart data={merged} margin={{ top: 20, right: 30, left: 0, bottom: 5 }}>
        <CartesianGrid strokeDasharray="3 3" stroke="var(--border-soft)" />
        <XAxis dataKey="name" tick={{ fill: 'var(--text-muted)', fontSize: 12 }} />
        <YAxis unit="%" tick={{ fill: 'var(--text-muted)', fontSize: 12 }} domain={[0, 100]} />
        <Tooltip formatter={(value) => (value != null ? `${Number(value).toFixed(1)}%` : '—')} />
        <Bar dataKey="value" fill="var(--accent)" radius={[6, 6, 0, 0]} />
        <Line type="monotone" dataKey="forecast" stroke="#f59e0b" strokeWidth={2} dot={false} />
      </BarChart>
    </ResponsiveContainer>
  )
}
