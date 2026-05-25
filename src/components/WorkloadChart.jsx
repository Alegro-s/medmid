import {
  ComposedChart,
  Bar,
  Line,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer,
  Legend,
} from 'recharts'

const PERIOD_HINT = {
  day: '1 день',
  week: '7 дней',
  month: '30 дней',
}

export default function WorkloadChart({ period = 'week', actual = [], forecast = [], emptyHint }) {
  if (!actual.length) {
    return (
      <div className="chart-empty">
        <p className="text-muted text-sm text-center px-4">
          {emptyHint ||
            'Нет данных загруженности за выбранный период. После привязки профиля врача показатели появятся здесь.'}
        </p>
      </div>
    )
  }

  const merged = [
    ...actual.map((item) => ({ name: item.label, value: item.y, forecast: null })),
    ...forecast.map((item) => ({ name: item.label, value: null, forecast: item.y })),
  ]

  return (
    <div className="workload-chart-wrap">
      <p className="chart-period-caption">
        Период: {PERIOD_HINT[period] ?? period} · точек: {actual.length}
      </p>
      <ResponsiveContainer width="100%" height={280}>
        <ComposedChart data={merged} margin={{ top: 12, right: 16, left: 0, bottom: 4 }}>
          <CartesianGrid strokeDasharray="3 3" stroke="var(--border-soft)" />
          <XAxis dataKey="name" tick={{ fill: 'var(--text-muted)', fontSize: 11 }} />
          <YAxis unit="%" tick={{ fill: 'var(--text-muted)', fontSize: 11 }} domain={[0, 100]} width={42} />
          <Tooltip formatter={(value) => (value != null ? `${Number(value).toFixed(1)}%` : '—')} />
          <Legend wrapperStyle={{ fontSize: 12 }} />
          <Bar name="Факт" dataKey="value" fill="var(--google-blue)" radius={[4, 4, 0, 0]} maxBarSize={48} />
          <Line
            name="Прогноз"
            type="monotone"
            dataKey="forecast"
            stroke="var(--google-yellow)"
            strokeWidth={2}
            dot={false}
            connectNulls
          />
        </ComposedChart>
      </ResponsiveContainer>
    </div>
  )
}
