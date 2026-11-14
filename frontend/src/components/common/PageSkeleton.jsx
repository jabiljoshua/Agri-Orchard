const WIDTHS = ['92%', '76%', '84%', '68%', '88%']

export default function PageSkeleton({ cards = 4, rows = 3, showHeader = true }) {
  return (
    <div className="space-y-5" aria-busy="true" aria-label="Loading page">
      {showHeader && (
        <div className="space-y-2">
          <div className="skeleton h-6 w-48 rounded-lg" />
          <div className="skeleton h-3 w-72 max-w-full rounded" />
        </div>
      )}
      <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
        {Array.from({ length: cards }).map((_, cardIndex) => (
          <div key={cardIndex} className="glass-card space-y-3 p-5">
            <div className="skeleton h-4 w-1/3 rounded" />
            {Array.from({ length: rows }).map((__, rowIndex) => (
              <div
                key={rowIndex}
                className="skeleton h-3 rounded"
                style={{ width: WIDTHS[(cardIndex + rowIndex) % WIDTHS.length] }}
              />
            ))}
          </div>
        ))}
      </div>
    </div>
  )
}
