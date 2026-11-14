import Tooltip from './Tooltip'
import { useLanguage } from '../../context/LanguageContext'

/**
 * Renders an underlined technical term with an accessible definition tooltip.
 * Usage: <GlossaryTerm termKey="arima">ARIMA</GlossaryTerm>
 * If the glossary key is missing, children are rendered unchanged.
 */
export default function GlossaryTerm({ termKey, children, position = 'top' }) {
  const { t } = useLanguage()
  const entry = t(`glossary.${termKey}`)
  const def = entry && typeof entry === 'object' ? entry.def : null

  if (!def) {
    return <>{children}</>
  }

  return (
    <Tooltip text={def} position={position}>
      <abbr
        tabIndex={0}
        className="no-underline cursor-help decoration-dotted decoration-sky-400/70 underline-offset-2 hover:decoration-sky-300 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-sky-500/60 rounded-sm"
      >
        {children}
      </abbr>
    </Tooltip>
  )
}
