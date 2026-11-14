import { useLanguage } from '../../context/LanguageContext'
import { riskLabel } from '../../i18n/translations'
import { getRiskStyle } from '../../utils/analyticsTheme'

const SIZES = {
  sm: 'gap-1 px-2 py-0.5 text-[10px]',
  md: 'gap-1.5 px-2.5 py-1 text-xs',
}

export default function RiskBadge({ level, size = 'md', showDot = false, className = '' }) {
  const { t } = useLanguage()
  const tone = getRiskStyle(level)

  return (
    <span
      className={`inline-flex items-center rounded-full border font-bold ${SIZES[size] || SIZES.md} ${className}`}
      style={{ backgroundColor: tone.soft, borderColor: tone.border, color: tone.text }}
    >
      {showDot && (
        <span
          className="h-1.5 w-1.5 rounded-full"
          style={{ backgroundColor: tone.color }}
          aria-hidden="true"
        />
      )}
      {riskLabel(t, level)}
    </span>
  )
}
