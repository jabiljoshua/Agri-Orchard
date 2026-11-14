export default function ChartLegend({ items = [], className = '' }) {
  if (!items.length) return null

  return (
    <div className={`flex flex-wrap items-center gap-x-4 gap-y-2 ${className}`}>
      {items.map((item) => (
        <span
          key={item.key || item.label}
          className="inline-flex items-center gap-1.5 text-xs font-medium text-secondary"
        >
          {item.dot !== false && (
            <span
              className="h-2.5 w-2.5 rounded-full"
              style={{ backgroundColor: item.color }}
              aria-hidden="true"
            />
          )}
          {item.label}
        </span>
      ))}
    </div>
  )
}
