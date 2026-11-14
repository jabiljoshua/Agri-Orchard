import { CATEGORY_COLORS, CATEGORY_ICONS, getSuitabilityColor, getScoreLabel, getCategoryLabel } from '../../utils/constants'
import { useLanguage } from '../../context/LanguageContext'

export default function CropRecommendationPanel({ recommendations, onSelectCrop }) {
  const { t } = useLanguage()
  if (!recommendations || recommendations.length === 0) return null

  return (
    <div className="glass-card p-5">
      <p className="section-title">{t('recPanel.title')}</p>
      <p className="text-xs text-primary/60 mb-4 font-medium">
        {t('recPanel.subtitle', { n: recommendations.length })}
      </p>

      <div className="space-y-3">
        {recommendations.map((rec, i) => {
          const catColors = CATEGORY_COLORS[rec.category] || CATEGORY_COLORS.vegetable
          const catIcon = CATEGORY_ICONS[rec.category] || '🌾'
          const suit = getSuitabilityColor(rec.suitability)
          const label = t('scoreLabel.' + getScoreLabel(rec.suitability))
          const categoryLabel = getCategoryLabel(t, rec.category)

          return (
            <button
              key={rec.crop_id}
              type="button"
              className={`w-full text-left rounded-xl p-4 transition-all cursor-pointer hover:scale-[1.01] border-l-4 border-r border-t border-b border-white/5 hover:border-white/15 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-green-500/60 ${
                i === 0 ? 'bg-green-900/20 border-l-green-500' : 'bg-white/3'
              }`}
              style={{ borderLeftColor: i === 0 ? '#52B788' : 'rgba(255,255,255,0.1)' }}
              onClick={() => onSelectCrop?.(rec)}
            >
              <div className="flex items-start justify-between mb-2.5">
                <div className="flex items-center gap-2.5">
                  <span className="text-xl">{catIcon}</span>
                  <div>
                    <p className="font-bold text-sm text-primary">{rec.crop}</p>
                    <span className={`badge text-[10px] mt-0.5 ${catColors.bg} ${catColors.text}`}>{categoryLabel}</span>
                  </div>
                </div>
                <div className="text-right">
                  <p className={`text-2xl font-extrabold ${suit.text}`}>{rec.suitability}%</p>
                  <p className="text-[10px] text-primary/60 font-medium">{label}</p>
                </div>
              </div>

              <div className="w-full bg-white/5 rounded-full h-2 mb-3 overflow-hidden">
                <div
                  className={`h-2 rounded-full transition-all duration-700 ${suit.bar}`}
                  style={{ width: `${rec.suitability}%` }}
                />
              </div>

              <div className="grid grid-cols-4 gap-2 text-center">
                {[
                  { label: t('recPanel.climate'), value: rec.score_breakdown.climate },
                  { label: t('recPanel.soil'), value: rec.score_breakdown.soil },
                  { label: t('recPanel.water'), value: rec.score_breakdown.water },
                  { label: t('recPanel.market'), value: rec.score_breakdown.market },
                ].map((s, j) => {
                  const c = s.value >= 75 ? 'text-green-400' : s.value >= 50 ? 'text-amber-400' : 'text-red-400'
                  return (
                    <div key={j} className="bg-white/5 rounded-lg py-1.5 border border-white/5">
                      <p className="text-[9px] text-primary/60 font-medium">{s.label}</p>
                      <p className={`text-xs font-bold ${c}`}>{s.value}</p>
                    </div>
                  )
                })}
              </div>

              <div className="flex items-center justify-between mt-3 text-[10px] text-primary/60 font-medium">
                <span>{t('recPanel.days', { n: rec.maturity_days })}</span>
                <span>{t('dashboard.tPerAcre', { t: rec.expected_yield_tons_per_acre })}</span>
                <span>{t('recPanel.pricePerQ', { n: rec.market_price_per_quintal })}</span>
                <span className="capitalize">{t('recPanel.waterReq', { type: rec.water_requirement })}</span>
              </div>
            </button>
          )
        })}
      </div>
    </div>
  )
}
