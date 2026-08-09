export default function KPICard({ icon, label, value, subtext, trend, variant = 'default' }) {
  const variantStyles = {
    default: 'glass-card',
    green: 'glass-card-green',
    gold: 'glass-card-gold',
    sky: 'glass-card-sky',
    terracotta: 'glass-card-terracotta',
  }

  return (
    <div className={`${variantStyles[variant] || variantStyles.default} p-4`}>
      <div className="flex items-start justify-between mb-2">
        <span className="text-xs font-semibold text-muted/70 uppercase tracking-wider">{label}</span>
        <span className="text-lg">{icon}</span>
      </div>
      <div className="text-2xl font-extrabold text-primary mb-0.5">{value}</div>
      {subtext && <div className="text-xs text-muted/70 font-medium">{subtext}</div>}
      {trend && (
        <div className={`text-xs font-semibold mt-1.5 ${trend.startsWith('+') ? 'text-green-400' : trend.startsWith('-') ? 'text-terracotta-400' : 'text-muted/70'}`}>
          {trend}
        </div>
      )}
    </div>
  )
}
