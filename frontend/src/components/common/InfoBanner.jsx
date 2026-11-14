import { useLanguage } from '../../context/LanguageContext'

const BADGE_CONFIG = {
  simulated: {
    label: 'Simulated Data',
    description: 'Generated from crop models + noise for development/demo',
    icon: '🟡',
    className: 'bg-amber-500/20 border-amber-500/30 text-amber-400',
    bgClassName: 'bg-amber-900/20 border-amber-500/20',
  },
  real: {
    label: 'Real Data',
    description: 'Measured from field sensors, government records, or validated sources',
    icon: '🟢',
    className: 'bg-green-500/20 border-green-500/30 text-green-400',
    bgClassName: 'bg-green-900/20 border-green-500/20',
  },
  unavailable: {
    label: 'Unavailable',
    description: 'Not currently collected or accessible in this deployment',
    icon: '🔴',
    className: 'bg-red-500/20 border-red-500/30 text-red-400',
    bgClassName: 'bg-red-900/20 border-red-500/20',
  },
  planned: {
    label: 'Planned / Future',
    description: 'Designed for future implementation; not yet available',
    icon: '🔵',
    className: 'bg-sky-500/20 border-sky-500/30 text-sky-400',
    bgClassName: 'bg-sky-900/20 border-sky-500/20',
  },
  conceptual: {
    label: 'Conceptual Design',
    description: 'Proposed architecture; described for context, not yet validated in production',
    icon: '🔵',
    className: 'bg-sky-500/20 border-sky-500/30 text-sky-400',
    bgClassName: 'bg-sky-900/20 border-sky-500/20',
  },
  ruleBased: {
    label: 'Rule-Based (Expert)',
    description: 'Derived from published agronomic thresholds and expert rules, not learned from data',
    icon: '🔵',
    className: 'bg-sky-500/20 border-sky-500/30 text-sky-400',
    bgClassName: 'bg-sky-900/20 border-sky-500/20',
  },
}

function normalizeType(type) {
  if (!type) return 'simulated'
  if (type.includes('rule-based')) return 'ruleBased'
  if (type.startsWith('simulated')) return 'simulated'
  return BADGE_CONFIG[type] ? type : 'simulated'
}

export function DataSourceBadge({ type, size = 'md', showTooltip = true }) {
  const normalized = normalizeType(type)
  const config = BADGE_CONFIG[normalized]
  const { t } = useLanguage()

  const sizeClasses = {
    xs: 'px-1.5 py-0.5 text-[9px]',
    sm: 'px-2 py-0.5 text-[10px]',
    md: 'px-2.5 py-1 text-xs',
    lg: 'px-3 py-1.5 text-sm',
  }

  const key = `research.badges.${normalized}`
  const translated = t(key)

  return (
    <span
      className={`inline-flex items-center gap-1.5 font-semibold rounded-full border ${config.className} ${sizeClasses[size] || sizeClasses.md}`}
      title={showTooltip ? config.description : undefined}
      role="img"
      aria-label={`${translated === key ? config.label : translated}: ${config.description}`}
    >
      <span aria-hidden="true">{config.icon}</span>
      <span>{translated === key ? config.label : translated}</span>
    </span>
  )
}

export function InfoBanner({ type, title, message, action, className = '' }) {
  const config = BADGE_CONFIG[type] || BADGE_CONFIG.simulated
  const { t } = useLanguage()

  return (
    <div className={`p-4 rounded-xl border ${config.bgClassName} ${className}`} role="status" aria-live="polite">
      <div className="flex items-start gap-3">
        <div className="flex-shrink-0 w-8 h-8 rounded-full flex items-center justify-center text-lg" aria-hidden="true">
          {config.icon}
        </div>
        <div className="flex-1 min-w-0">
          {title && <h4 className={`font-bold ${config.className.replace('text-', 'text-').replace('bg-', '').replace('border-', '')}`}>{title}</h4>}
          {message && <p className="text-sm text-muted/80 mt-1">{message}</p>}
          {action && (
            <div className="mt-3">
              {action}
            </div>
          )}
        </div>
      </div>
    </div>
  )
}

export function SectionDataBadge({ type, className = '' }) {
  const normalized = normalizeType(type)
  const config = BADGE_CONFIG[normalized]
  const { t } = useLanguage()

  const key = `research.badges.${normalized}`
  const translated = t(key)
  const label = translated === key ? config.label : translated

  return (
    <span
      className={`inline-flex items-center gap-1 px-2 py-0.5 text-[10px] font-bold rounded-full border ${config.className} ${className}`}
      title={config.description}
      role="img"
      aria-label={`${label}: ${config.description}`}
    >
      <span aria-hidden="true">{config.icon}</span>
      <span>{label}</span>
    </span>
  )
}

export function GlobalDataNotice({ className = '' }) {
  const { t } = useLanguage()

  return (
    <div className={`glass-card-sky p-4 border-sky-500/30 ${className}`} role="note" aria-live="polite">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
        <div className="flex items-center gap-3">
          <span className="text-2xl" aria-hidden="true">🔬</span>
          <div>
            <h4 className="font-bold text-sky-300">{t('research.globalNotice.title')}</h4>
            <p className="text-sm text-muted/80 mt-0.5">{t('research.globalNotice.description')}</p>
          </div>
        </div>
        <div className="flex flex-wrap gap-2">
          <DataSourceBadge type="simulated" size="sm" />
          <DataSourceBadge type="real" size="sm" />
          <DataSourceBadge type="unavailable" size="sm" />
          <DataSourceBadge type="planned" size="sm" />
        </div>
      </div>
    </div>
  )
}

export default DataSourceBadge