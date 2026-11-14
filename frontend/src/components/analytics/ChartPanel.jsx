export default function ChartPanel({
  title,
  subtitle,
  legend,
  action,
  children,
  className = '',
  bodyClassName = '',
}) {
  return (
    <section className={`app-card flex flex-col rounded-2xl p-4 sm:p-5 ${className}`}>
      <header className="mb-4 flex flex-col gap-2 sm:flex-row sm:items-start sm:justify-between">
        <div className="min-w-0">
          <h2 className="text-base font-bold tracking-tight text-primary">{title}</h2>
          {subtitle && <p className="mt-1 text-xs leading-relaxed text-muted/80">{subtitle}</p>}
        </div>
        {action && <div className="shrink-0">{action}</div>}
      </header>

      {legend && <div className="mb-3">{legend}</div>}

      <div className={`min-w-0 flex-1 ${bodyClassName}`}>{children}</div>
    </section>
  )
}
