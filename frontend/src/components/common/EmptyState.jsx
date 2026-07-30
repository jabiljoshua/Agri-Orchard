export default function EmptyState({ icon = '🌾', title, description }) {
  return (
    <div className="flex flex-col items-center justify-center py-12 text-center">
      <div className="text-5xl mb-4 drop-shadow-lg">{icon}</div>
      <h3 className="text-lg font-extrabold text-white mb-1">{title}</h3>
      <p className="text-sm text-white/40 max-w-sm font-medium">{description}</p>
    </div>
  )
}
