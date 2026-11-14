const TONES = {
  teal: { accent: '#42C5D6', soft: 'rgba(66, 197, 214, 0.16)', text: '#7FDDE7' },
  lavender: { accent: '#A78BFA', soft: 'rgba(167, 139, 250, 0.16)', text: '#DDD6FE' },
  amber: { accent: '#E5B826', soft: 'rgba(229, 184, 38, 0.16)', text: '#F0D060' },
  green: { accent: '#52B788', soft: 'rgba(82, 183, 136, 0.16)', text: '#95D5B2' },
  mint: { accent: '#74C69D', soft: 'rgba(116, 198, 157, 0.18)', text: '#B7E4C7' },
  red: { accent: '#F87171', soft: 'rgba(248, 113, 113, 0.16)', text: '#FCA5A5' },
}

export default function StatCard({ icon, label, value, hint, tone = 'teal', className = '' }) {
  const colors = TONES[tone] || TONES.teal
  const displayValue = value === null || value === undefined || value === '' ? '—' : value

  return (
    <div className={`app-card relative overflow-hidden rounded-2xl p-4 sm:p-5 ${className}`}>
      <div
        className="absolute inset-x-0 top-0 h-1"
        style={{ background: `linear-gradient(90deg, ${colors.accent}, transparent)` }}
        aria-hidden="true"
      />
      <div className="flex items-start justify-between gap-3">
        <div className="min-w-0">
          <p className="text-[11px] font-semibold uppercase tracking-[0.14em] text-muted/70">
            {label}
          </p>
          <p
            className="mt-2 truncate text-xl font-extrabold tracking-tight text-primary sm:text-2xl"
            title={typeof displayValue === 'string' ? displayValue : undefined}
          >
            {displayValue}
          </p>
          {hint && <p className="mt-1 truncate text-xs text-muted/70" title={hint}>{hint}</p>}
        </div>
        {icon && (
          <span
            className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl text-lg"
            style={{ backgroundColor: colors.soft, color: colors.text }}
            aria-hidden="true"
          >
            {icon}
          </span>
        )}
      </div>
    </div>
  )
}
