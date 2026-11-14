export default function ChartCard({ title, subtitle, children, className = '' }) {
  return (
    <div className={`app-card p-4 sm:p-5 ${className}`}>
      <div className="flex items-start justify-between mb-3">
        <div>
          <div className="text-sm font-bold text-primary sm:text-base">{title}</div>
          {subtitle && <div className="text-[10px] text-muted/70 font-medium uppercase tracking-wider mt-0.5">{subtitle}</div>}
        </div>
      </div>
      <div className="w-full min-w-0">
        {children}
      </div>
    </div>
  )
}
