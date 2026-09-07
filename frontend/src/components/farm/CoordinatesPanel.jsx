import { useLanguage } from '../../context/LanguageContext'

export default function CoordinatesPanel({ points, onRemovePoint }) {
  const { t } = useLanguage()
  if (points.length === 0) return null

  return (
    <div className="glass-card p-4 max-h-64 overflow-y-auto">
      <div className="flex items-center justify-between mb-3">
        <h3 className="text-xs font-bold uppercase tracking-wider text-primary">{t('farmMap.coordinates')}</h3>
        <span className="badge text-[9px] bg-white/10">{points.length} {t('common.points')}</span>
      </div>
      <div className="space-y-1">
        {points.map((p, i) => (
          <div key={i} className="flex items-center gap-2 text-[10px] font-mono bg-white/5 p-2 rounded-lg">
            <span className="text-muted/50 w-5 text-right">{i + 1}.</span>
            <span className="text-primary flex-1 truncate">{p.lat.toFixed(6)}, {p.lng.toFixed(6)}</span>
            <button
              onClick={() => onRemovePoint(i)}
              className="text-terracotta-400 hover:text-terracotta-300 p-1"
              title={t('farmMap.removePoint')}
              aria-label={`${t('farmMap.removePoint')} ${i + 1}`}
            >
              ✕
            </button>
          </div>
        ))}
      </div>
    </div>
  )
}