const BAR_WIDTHS = ['90%', '72%', '84%', '64%']

export function AnalyticsSkeleton({ cards = 4, charts = 3, label = 'Loading analytics' }) {
  return (
    <div
      className="app-page-panel space-y-6 rounded-3xl p-4 sm:p-6 lg:p-8"
      aria-busy="true"
      aria-label={label}
    >
      <div className="space-y-2">
        <div className="h-7 w-56 max-w-full animate-pulse rounded-lg bg-green-400/20" />
        <div className="h-3 w-80 max-w-full animate-pulse rounded bg-green-400/15" />
      </div>

      <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 xl:grid-cols-4">
        {Array.from({ length: cards }).map((_, index) => (
          <div key={index} className="app-card rounded-2xl p-5">
            <div className="h-3 w-24 animate-pulse rounded bg-green-400/15" />
            <div className="mt-3 h-7 w-20 animate-pulse rounded bg-green-400/15" />
            <div className="mt-2 h-3 w-32 animate-pulse rounded bg-green-500/20" />
          </div>
        ))}
      </div>

      <div className="grid grid-cols-1 gap-4 xl:grid-cols-2">
        {Array.from({ length: charts }).map((_, cardIndex) => (
          <div key={cardIndex} className="app-card rounded-2xl p-5">
            <div className="h-4 w-40 animate-pulse rounded bg-green-400/15" />
            <div className="mt-2 h-3 w-56 max-w-full animate-pulse rounded bg-green-500/20" />
            <div className="mt-4 space-y-3">
              {Array.from({ length: 5 }).map((__, rowIndex) => (
                <div
                  key={rowIndex}
                  className="h-4 animate-pulse rounded bg-green-500/20"
                  style={{ width: BAR_WIDTHS[(cardIndex + rowIndex) % BAR_WIDTHS.length] }}
                />
              ))}
            </div>
          </div>
        ))}
      </div>
    </div>
  )
}

export function AnalyticsState({
  type = 'empty',
  icon = '📊',
  title,
  description,
  actionLabel,
  onAction,
}) {
  const isError = type === 'error'

  return (
    <div className="app-page-panel rounded-3xl p-4 sm:p-6 lg:p-8">
      <div
        className="app-card mx-auto flex max-w-xl flex-col items-center rounded-3xl px-6 py-12 text-center"
        role={isError ? 'alert' : 'status'}
      >
        <div
          className={`flex h-14 w-14 items-center justify-center rounded-2xl text-2xl ${
            isError ? 'bg-red-400/15 text-red-300' : 'bg-green-400/15 text-green-300'
          }`}
          aria-hidden="true"
        >
          {icon}
        </div>
        <h2 className="mt-4 text-lg font-extrabold text-primary">{title}</h2>
        {description && (
          <p className="mt-1 max-w-md text-sm leading-relaxed text-muted/80">{description}</p>
        )}
        {actionLabel && onAction && (
          <button
            type="button"
            onClick={onAction}
            className={`mt-6 inline-flex items-center justify-center rounded-xl px-5 py-2.5 text-sm font-semibold text-white transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-offset-2 focus-visible:ring-offset-[color:var(--surface-deep)] ${
              isError
                ? 'bg-red-600 hover:bg-red-500 focus-visible:ring-red-400'
                : 'bg-green-700 hover:bg-green-600 focus-visible:ring-green-400'
            }`}
          >
            {actionLabel}
          </button>
        )}
      </div>
    </div>
  )
}



export function ChartEmpty({ icon = '📉', message }) {
  return (
    <div className="app-inset flex min-h-[220px] flex-col items-center justify-center rounded-xl border-dashed px-4 text-center">
      <span className="text-2xl" aria-hidden="true">{icon}</span>
      <p className="mt-2 text-sm text-muted/80">{message}</p>
    </div>
  )
}
