import { useLanguage } from '../context/LanguageContext'

export default function CropCard({ crop, rank, onViewDetails }) {
  const { t } = useLanguage()
  const scoreColor = crop.suitability_pct >= 75 ? 'text-green-400' : crop.suitability_pct >= 50 ? 'text-gold-400' : 'text-terracotta-400'
  const barColor = crop.suitability_pct >= 75 ? 'bg-green-500' : crop.suitability_pct >= 50 ? 'bg-gold-500' : 'bg-terracotta-500'

  return (
    <div className="glass-card p-4 hover:border-white/10 transition-all duration-200">
      <div className="flex items-start justify-between mb-3">
        <div className="flex items-center gap-2.5">
          <div className="w-9 h-9 rounded-lg bg-green-800/30 flex items-center justify-center text-lg border border-green-500/10">
            🍎
          </div>
          <div>
            <div className="text-sm font-bold text-primary">{crop.crop_name}</div>
            <div className="text-[10px] text-muted/60 font-medium uppercase tracking-wider">{crop.crop_id}</div>
          </div>
        </div>
        {rank && (
          <div className="text-[10px] font-bold text-muted/70 bg-white/5 px-2 py-0.5 rounded-full">
            #{rank}
          </div>
        )}
      </div>

      <div className="flex items-center gap-2 mb-2.5">
        <span className={`text-lg font-extrabold ${scoreColor}`}>{crop.suitability_pct}%</span>
        <div className="flex-1 h-1.5 rounded-full bg-white/5 overflow-hidden">
          <div className={`h-full rounded-full ${barColor}`} style={{ width: `${crop.suitability_pct}%` }} />
        </div>
      </div>

      <div className="grid grid-cols-3 gap-2 mb-3">
        <ScoreBadge label={t('cropCard.climate')} score={crop.score_breakdown?.climate || 0} />
        <ScoreBadge label={t('cropCard.soil')} score={crop.score_breakdown?.soil || 0} />
        <ScoreBadge label={t('cropCard.water')} score={crop.score_breakdown?.water || 0} />
      </div>

      {crop.key_reasons && crop.key_reasons.length > 0 && (
        <div className="space-y-0.5 mb-3">
          {crop.key_reasons.slice(0, 2).map((r, i) => (
            <div key={i} className="text-[11px] text-muted/70 leading-tight">• {r}</div>
          ))}
        </div>
      )}

      {onViewDetails && (
        <button
          onClick={() => onViewDetails(crop)}
          className="w-full mt-1 py-1.5 rounded-lg text-xs font-semibold bg-white/5 hover:bg-white/10 text-muted/85 hover:text-primary transition-all"
        >
          {t('cropCard.viewDetails')}
        </button>
      )}
    </div>
  )
}

function ScoreBadge({ label, score }) {
  const color = score >= 75 ? 'text-green-400' : score >= 50 ? 'text-gold-400' : 'text-terracotta-400'
  return (
    <div className="text-center">
      <div className={`text-xs font-bold ${color}`}>{Math.round(score)}</div>
      <div className="text-[9px] text-muted/60 font-medium uppercase">{label}</div>
    </div>
  )
}
