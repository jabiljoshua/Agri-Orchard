import { useLanguage } from '../../context/LanguageContext'

export default function ExplanationPanel({ data }) {
  const { t } = useLanguage()
  if (!data) return null

  const sections = [
    { label: t('advice.soilPrep'), icon: '🏔️', text: data.soil_prep },
    { label: t('advice.sowing'), icon: '🌱', text: data.sowing },
    { label: t('advice.irrigation'), icon: '💧', text: data.irrigation },
    { label: t('advice.fertilizer'), icon: '🧪', text: data.fertilizer },
    { label: t('advice.marketTiming'), icon: '📈', text: data.market_timing },
  ]

  return (
    <div className="glass-card-green p-5">
      <p className="section-title">{t('advice.title', { crop: data.crop })}</p>

      <div className="bg-green-900/30 rounded-xl p-3.5 mb-4 border-l-4 border-green-500 border border-green-500/15">
        <p className="text-sm text-green-300 font-bold leading-relaxed">{data.summary}</p>
      </div>

      <div className="space-y-2.5">
        {sections.map((section, i) => (
          <div key={i} className="bg-white/3 rounded-xl p-3 border border-white/5">
            <div className="flex items-center gap-2 mb-1.5">
              <span className="text-base">{section.icon}</span>
              <p className="text-xs font-bold text-primary/85">{section.label}</p>
            </div>
            <p className="text-xs text-primary/70 leading-relaxed">{section.text}</p>
          </div>
        ))}
      </div>

      {data.additional_tips && data.additional_tips.length > 0 && (
        <div className="mt-4">
          <p className="text-[10px] text-gold-400/50 uppercase tracking-widest mb-2 font-bold">{t('advice.additionalTips')}</p>
          <ul className="space-y-1.5">
            {data.additional_tips.map((tip, i) => (
              <li key={i} className="flex items-start gap-2 text-xs text-primary/70">
                <span className="text-gold-500 mt-0.5 text-sm">•</span>
                <span>{tip}</span>
              </li>
            ))}
          </ul>
        </div>
      )}
    </div>
  )
}
