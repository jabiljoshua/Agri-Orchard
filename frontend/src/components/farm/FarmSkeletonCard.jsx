export default function FarmSkeletonCard() {
  return (
    <div className="glass-card p-4">
      <div className="skeleton h-5 w-2/3 rounded mb-3" />
      <div className="skeleton h-3 w-1/2 rounded mb-2" />
      <div className="skeleton h-3 w-1/3 rounded mb-2" />
      <div className="skeleton h-3 w-1/4 rounded mb-4" />
      <div className="flex items-center gap-2">
        <div className="skeleton h-8 w-20 rounded-lg" />
        <div className="skeleton h-8 w-20 rounded-lg" />
        <div className="skeleton h-8 w-24 rounded-lg" />
        <div className="skeleton h-8 w-24 rounded-lg" />
      </div>
    </div>
  )
}