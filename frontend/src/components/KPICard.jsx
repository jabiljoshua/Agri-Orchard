export default function KPICard({ icon, label, value, subtext, trend, variant = 'default' }) {
  const accents = {
    default: '#74C69D',
    green: '#52B788',
    gold: '#E5B826',
    sky: '#42C5D6',
    terracotta: '#F87171',
  }
  const accent = accents[variant] || accents.default

  return (
    <div className="app-card relative overflow-hidden p-4">
      <div
        className="absolute inset-x-0 top-0 h-1"
        style={{ background: `linear-gradient(90deg, ${accent}, transparent)` }}
        aria-hidden="true"
      />
      <div className="flex items-start justify-between mb-2">
        <span className="text-xs font-semibold text-muted/70 uppercase tracking-wider">{label}</span>
        <span className="text-lg">{icon}</span>
      </div>
      <div className="text-2xl font-extrabold text-primary mb-0.5">{value}</div>
      {subtext && <div className="text-xs text-muted/70 font-medium">{subtext}</div>}
      {trend && (
        <div className={`text-xs font-semibold mt-1.5 ${trend.startsWith('+') ? 'text-green-300' : trend.startsWith('-') ? 'text-red-300' : 'text-muted/70'}`}>
          {trend}
        </div>
      )}
    </div>
  )
}
