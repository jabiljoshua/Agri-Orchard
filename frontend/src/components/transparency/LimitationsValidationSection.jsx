import { useLanguage } from '../../context/LanguageContext'
import GlassCard from '../common/GlassCard'

export default function LimitationsValidationSection({ data }) {
  const { t } = useLanguage()

  const currentEvalItems = data?.current_evaluation || [
    'Dataset-based classifier evaluation',
    'Forecasting error evaluation',
    'API latency measurements',
    'Simulated IoT testing',
    'Dashboard and agent-pipeline testing',
  ]

  const notYetValidatedItems = data?.not_yet_validated || [
    'Actual yield improvement',
    'Water savings',
    'Farmer adoption',
    'Economic return',
    'Long-term disease reduction',
    'Multi-region generalization',
    'Real orchard performance',
  ]

  const evaluationStatement = data?.evaluation_statement || t('research.limitations.evaluationStatement')

  const pilotMetrics = data?.future_pilot_plan?.metrics || [
    'Number of farms',
    'Number of farmers',
    'Trial duration',
    'Recommendation acceptance rate',
    'Yield difference',
    'Water usage',
    'Disease detection accuracy',
    'Farmer satisfaction',
    'Economic benefit',
    'System availability',
  ]

  const agriculturalDisclaimer = data?.agricultural_disclaimer || t('research.limitations.agriculturalDisclaimer')

  return (
    <div className="space-y-6" id="section-limitations" role="tabpanel" aria-labelledby="tab-limitations">
      {/* Section Header */}
      <div className="flex items-center justify-between border-b border-white/5 pb-4">
        <div>
          <h3 className="font-bold text-primary text-base flex items-center gap-2">
            <span>⚖️</span>
            <span>{t('research.limitations.title')}</span>
          </h3>
          <p className="text-xs text-muted/70 mt-1">{t('research.limitations.subtitle')}</p>
        </div>
        <span className="px-2.5 py-1 text-xs font-bold rounded-full bg-amber-500/20 text-amber-300 border border-amber-500/30">
          Ethical Audit
        </span>
      </div>

      {/* Evaluation Statement Banner */}
      <div className="p-4 rounded-xl bg-amber-950/30 border border-amber-500/30" role="note">
        <p className="text-xs text-amber-300 font-medium mb-2">⚠️ {t('research.limitations.currentEvaluation.title')}</p>
        <p className="text-xs text-primary/80 leading-relaxed">{evaluationStatement}</p>
      </div>

      {/* Two-Column Cards */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Card 1: Current Evaluation (Verified) */}
        <GlassCard variant="green" className="p-5 space-y-4">
          <div className="flex items-center justify-between border-b border-white/10 pb-3">
            <div className="flex items-center gap-2">
              <span className="text-xl">✅</span>
              <h4 className="font-bold text-green-300 text-sm">{t('research.limitations.currentEvaluation.title')}</h4>
            </div>
            <span className="px-2 py-0.5 rounded-full text-[10px] font-mono bg-green-500/20 text-green-400 border border-green-500/30">
              Verified
            </span>
          </div>
          <p className="text-xs text-primary/70">{t('research.limitations.currentEvaluation.subtitle')}</p>
          <ul className="space-y-2.5">
            {currentEvalItems.map((item, idx) => (
              <li key={idx} className="flex items-start gap-3 p-3 rounded-xl bg-black/20 border border-white/5">
                <span className="text-green-400 font-bold text-lg flex-shrink-0 mt-0.5" aria-hidden="true">✓</span>
                <span className="text-xs text-primary/90 leading-relaxed">{item}</span>
              </li>
            ))}
          </ul>
        </GlassCard>

        {/* Card 2: Not Yet Validated */}
        <GlassCard variant="bright" className="p-5 space-y-4">
          <div className="flex items-center justify-between border-b border-white/10 pb-3">
            <div className="flex items-center gap-2">
              <span className="text-xl">⚠️</span>
              <h4 className="font-bold text-amber-300 text-sm">{t('research.limitations.notYetValidated.title')}</h4>
            </div>
            <span className="px-2 py-0.5 rounded-full text-[10px] font-mono bg-amber-500/20 text-amber-400 border border-amber-500/30">
              Field Required
            </span>
          </div>
          <p className="text-xs text-primary/70">{t('research.limitations.notYetValidated.subtitle')}</p>
          <ul className="space-y-2.5">
            {notYetValidatedItems.map((item, idx) => (
              <li key={idx} className="flex items-start gap-3 p-3 rounded-xl bg-black/20 border border-white/5">
                <span className="text-amber-400 font-bold text-lg flex-shrink-0 mt-0.5" aria-hidden="true">○</span>
                <span className="text-xs text-primary/90 leading-relaxed">{item}</span>
              </li>
            ))}
          </ul>
        </GlassCard>
      </div>

      {/* Future Pilot Plan Section */}
      <GlassCard className="p-5 space-y-4">
        <div className="flex items-center justify-between border-b border-white/5 pb-3">
          <div className="flex items-center gap-2">
            <span className="text-xl">🚀</span>
            <h4 className="font-bold text-primary text-sm">{t('research.limitations.futurePilotPlan.title')}</h4>
          </div>
        </div>
        <p className="text-xs text-muted/70">{t('research.limitations.futurePilotPlan.subtitle')}</p>
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-3">
          {pilotMetrics.map((metric, idx) => (
            <div key={idx} className="p-3 rounded-xl bg-white/[0.02] border border-white/5 text-center">
              <div className="font-mono font-bold text-primary text-lg">{idx + 1}</div>
              <div className="text-xs text-primary/80 leading-relaxed mt-1">{metric}</div>
            </div>
          ))}
        </div>
      </GlassCard>

      {/* Agricultural Disclaimer */}
      <div className="p-4 rounded-xl bg-rose-950/20 border border-rose-500/20" role="note">
        <p className="text-xs text-rose-300 font-medium mb-2 flex items-center gap-2">
          <span>🌱</span>
          <span>Agricultural Disclaimer</span>
        </p>
        <p className="text-xs text-primary/80 leading-relaxed">{agriculturalDisclaimer}</p>
      </div>
    </div>
  )
}