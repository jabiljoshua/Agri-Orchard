export default function QualityWarningBanner({ visible, message }) {
  if (!visible) return null

  return (
    <motion.div
      initial={{ opacity: 0, y: -10 }}
      animate={{ opacity: 1, y: 0 }}
      exit={{ opacity: 0, y: -10 }}
      className="p-3.5 rounded-xl bg-rose-950/30 border border-rose-500/30 flex items-start gap-3 animate-pulse-subtle"
      role="alert"
    >
      <span className="text-xl flex-shrink-0" aria-hidden="true">⚠️</span>
      <div className="flex-1 min-w-0">
        <p className="text-xs text-rose-300 font-medium">
          {message}
        </p>
      </div>
    </motion.div>
  )
}

// Add this to your global CSS or tailwind config for the pulse animation
// @keyframes pulse-subtle { 0%, 100% { opacity: 1; } 50% { opacity: 0.7; } }
// .animate-pulse-subtle { animation: pulse-subtle 2s ease-in-out infinite; }