export default function PageHeader({ title, subtitle, eyebrow, actions, className = '' }) {
  return (
    <div className={`flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between ${className}`}>
      <div className="min-w-0">
        {eyebrow && (
          <p className="mb-1 text-[10px] font-semibold uppercase tracking-[0.2em] text-green-300/80">
            {eyebrow}
          </p>
        )}
        <h1 className="text-xl font-extrabold tracking-tight text-primary sm:text-2xl">{title}</h1>
        {subtitle && <p className="mt-1 max-w-3xl text-xs leading-relaxed text-muted/70">{subtitle}</p>}
      </div>
      {actions && <div className="flex shrink-0 flex-wrap items-center gap-2">{actions}</div>}
    </div>
  )
}
