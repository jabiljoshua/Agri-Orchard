import { useLanguage } from '../../context/LanguageContext'

export default function EmptyState({ icon = '🌾', title, description, actionLabel, onAction, disabled = false }) {
  const { t } = useLanguage()
  const resolve = (key, fallback) => {
    if (!key) return fallback || ''
    const value = t(key)
    return typeof value === 'string' && value.includes('.') && value === key ? fallback || key : value
  }
  return (
    <div className="flex flex-col items-center justify-center py-12 text-center" role="status">
      <div className="text-5xl mb-4 drop-shadow-lg" aria-hidden="true">{icon}</div>
      <h3 className="text-lg font-extrabold text-primary mb-1">{resolve(title, title)}</h3>
      <p className="text-sm text-primary/70 max-w-sm font-medium">{resolve(description, description)}</p>
      {actionLabel && onAction && (
        <button
          type="button"
          onClick={onAction}
          disabled={disabled}
          className="btn-primary mt-5 disabled:opacity-50 disabled:cursor-not-allowed"
        >
          {resolve(actionLabel, actionLabel)}
        </button>
      )}
    </div>
  )
}
