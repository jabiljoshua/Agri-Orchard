import { useLanguage } from '../../context/LanguageContext'

export default function CoordinatesPanel({ points = [], onRemovePoint, onFocusPoint }) {
  const { t } = useLanguage()

  if (!points || points.length === 0) {
    return (
      <div className="glass-card p-3 border-white/5 flex flex-col justify-center min-w-[200px]">
        <div className="text-[10px] font-bold uppercase tracking-wider text-muted/60 mb-1">
          {t('farmMap.coordinates') || 'Boundary Points'}
        </div>
        <p className="text-xs text-muted/50 font-mono">No coordinates recorded yet.</p>
      </div>
    )
  }

  return (
    <div className="glass-card p-3 max-h-52 flex flex-col flex-1 min-w-[240px] border-white/5">
      <div className="flex items-center justify-between mb-2">
        <h3 className="text-xs font-bold uppercase tracking-wider text-primary flex items-center gap-1.5">
          <span>📍</span>
          <span>{t('farmMap.coordinates') || 'Boundary Points'}</span>
        </h3>
        <span className="badge text-[10px] font-mono bg-white/10 px-2 py-0.5 rounded text-primary">
          {points.length} {points.length === 1 ? 'pt' : 'pts'}
        </span>
      </div>

      <div className="space-y-1 overflow-y-auto pr-1 flex-1">
        {points.map((p, i) => (
          <div
            key={`coord-${i}-${p.lat}-${p.lng}`}
            className="flex items-center justify-between gap-2 text-[11px] font-mono bg-white/5 hover:bg-white/10 px-2.5 py-1.5 rounded-lg border border-white/5 transition-colors group"
          >
            <div className="flex items-center gap-2 truncate">
              <span className="text-amber-400/90 font-bold text-[10px] w-5">#{i + 1}</span>
              <span className="text-primary truncate">
                {p.lat.toFixed(6)}, {p.lng.toFixed(6)}
              </span>
            </div>

            <div className="flex items-center gap-1 opacity-80 group-hover:opacity-100">
              {onFocusPoint && (
                <button
                  type="button"
                  onClick={() => onFocusPoint(p)}
                  className="text-muted/60 hover:text-primary text-[10px] p-0.5"
                  title="Center map on point"
                >
                  🔍
                </button>
              )}
              {onRemovePoint && (
                <button
                  type="button"
                  onClick={() => onRemovePoint(i)}
                  className="text-rose-400/70 hover:text-rose-400 p-0.5 transition-colors text-xs"
                  title={`${t('farmMap.removePoint') || 'Remove point'} #${i + 1}`}
                  aria-label={`Remove point ${i + 1}`}
                >
                  ✕
                </button>
              )}
            </div>
          </div>
        ))}
      </div>
    </div>
  )
}