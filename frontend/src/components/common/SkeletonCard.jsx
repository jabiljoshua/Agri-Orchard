const WIDTHS = ['92%', '76%', '84%', '68%', '88%']

export default function SkeletonCard({ rows = 3 }) {
  return (
    <div className="glass-card p-5">
      <div className="skeleton h-4 w-1/3 rounded mb-4" />
      {Array.from({ length: rows }).map((_, i) => (
        <div key={i} className="skeleton h-3 rounded mb-2" style={{ width: WIDTHS[i % WIDTHS.length] }} />
      ))}
    </div>
  )
}
