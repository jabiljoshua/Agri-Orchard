export default function ChartCard({ title, subtitle, children, className = '' }) {
  return (
    <div className={`glass-card p-4 ${className}`}>
      <div className="flex items-start justify-between mb-3">
        <div>
          <div className="text-sm font-bold text-cream-100">{title}</div>
          {subtitle && <div className="text-[10px] text-cream-300/30 font-medium uppercase tracking-wider mt-0.5">{subtitle}</div>}
        </div>
      </div>
      <div className="w-full">
        {children}
      </div>
    </div>
  )
}
