import RiskBadge from './RiskBadge'

export default function ChartTooltip({
  active,
  payload,
  label,
  formatter,
  labelFormatter,
  showRisk = false,
  footer,
}) {
  if (!active || !payload?.length) return null

  const row = payload[0]?.payload || {}
  const title = labelFormatter ? labelFormatter(label, payload) : label || row.name

  return (
    <div className="app-tooltip min-w-[180px] max-w-[280px] rounded-xl p-3 text-secondary">
      {title && <div className="mb-2 text-xs font-bold text-primary">{title}</div>}

      <div className="space-y-1.5">
        {payload.map((entry) => {
          const formatted = formatter
            ? formatter(entry.value, entry.name, entry, row)
            : entry.value
          if (formatted === null || formatted === undefined || formatted === false) return null

          return (
            <div
              key={`${entry.dataKey || entry.name}-${entry.value}`}
              className="flex items-center justify-between gap-4 text-xs"
            >
              <span className="flex min-w-0 items-center gap-1.5 text-muted">
                <span
                  className="h-2 w-2 shrink-0 rounded-full"
                  style={{ backgroundColor: entry.color }}
                  aria-hidden="true"
                />
                <span className="truncate">{entry.name}</span>
              </span>
              <span className="shrink-0 font-semibold text-primary">{formatted}</span>
            </div>
          )
        })}
      </div>

      {showRisk && row.risk_level && (
        <div className="mt-2 border-t border-[color:var(--border-subtle)] pt-2">
          <RiskBadge level={row.risk_level} size="sm" showDot />
        </div>
      )}

      {footer && (
        <div className="mt-2 border-t border-[color:var(--border-subtle)] pt-2 text-[11px] leading-relaxed text-muted/80">
          {footer(row)}
        </div>
      )}
    </div>
  )
}
