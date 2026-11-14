import { useLanguage } from '../../context/LanguageContext'

export default function MeasurementPanel({ measurements, metrics, pointCount = 0 }) {
  const { t } = useLanguage()

  // Support both new measurements object and legacy metrics prop
  const m = measurements || {}
  const fallbackMetrics = metrics || {}

  const areaSqM = m.area?.sq_m ?? fallbackMetrics.areaM2 ?? 0
  const areaAcres = m.area?.acres ?? fallbackMetrics.formattedArea?.acres ?? (areaSqM / 4046.8564224)
  const areaHectares = m.area?.hectares ?? fallbackMetrics.formattedArea?.hectares ?? (areaSqM / 10000)

  const perimeterM = m.perimeter?.meters ?? fallbackMetrics.perimeterM ?? 0
  const perimeterKm = m.perimeter?.kilometers ?? fallbackMetrics.formattedPerimeter?.kilometers ?? (perimeterM / 1000)

  const centerLat = m.center?.lat ?? (Array.isArray(fallbackMetrics.centroid) ? fallbackMetrics.centroid[0] : null)
  const centerLng = m.center?.lng ?? (Array.isArray(fallbackMetrics.centroid) ? fallbackMetrics.centroid[1] : null)

  const count = pointCount ?? m.pointCount ?? 0

  if (count < 3) {
    return (
      <div className="glass-card p-3 border-white/5 flex flex-col justify-center min-w-[240px]">
        <div className="flex items-center gap-2 mb-2">
          <span className="text-base">📐</span>
          <span className="text-xs font-bold uppercase tracking-wider text-muted/70">
            {t('farmMap.measurements') || 'Measurements'}
          </span>
        </div>
        <p className="text-xs text-muted/60 leading-relaxed">
          {count === 0
            ? 'Click on the map to add points. Measurements activate after 3 points.'
            : count === 1
            ? '1 point placed. Add 2 more points to compute area and perimeter.'
            : '2 points placed. Add 1 more point to complete the polygon.'}
        </p>
      </div>
    )
  }

  return (
    <div className="glass-card-green p-3.5 border-green-500/20 flex-1 min-w-[280px]">
      <div className="flex items-center justify-between mb-2.5">
        <h3 className="text-xs font-bold uppercase tracking-wider text-green-400 flex items-center gap-1.5">
          <span>📐</span>
          <span>{t('farmMap.measurements') || 'Land Measurements'}</span>
        </h3>
        <span className="badge text-[10px] font-mono bg-green-500/20 text-green-300 border border-green-500/30">
          {count} {count === 1 ? 'vertex' : 'vertices'}
        </span>
      </div>

      <div className="grid grid-cols-2 sm:grid-cols-3 gap-2 text-xs">
        {/* Square Meters */}
        <div className="bg-white/5 p-2 rounded-lg border border-white/5">
          <div className="text-[10px] text-muted/60">{t('farmMap.area') || 'Square Meters'}</div>
          <div className="font-mono text-primary font-bold text-sm">
            {Math.round(areaSqM).toLocaleString()}
          </div>
          <div className="text-[9px] text-muted/50 font-mono">m² (sq m)</div>
        </div>

        {/* Acres */}
        <div className="bg-white/5 p-2 rounded-lg border border-white/5">
          <div className="text-[10px] text-muted/60">{t('farmMap.areaAcres') || 'Acres'}</div>
          <div className="font-mono text-amber-300 font-bold text-sm">
            {Number(areaAcres).toFixed(3)}
          </div>
          <div className="text-[9px] text-muted/50 font-mono">acres</div>
        </div>

        {/* Hectares */}
        <div className="bg-white/5 p-2 rounded-lg border border-white/5">
          <div className="text-[10px] text-muted/60">{t('farmMap.areaHectares') || 'Hectares'}</div>
          <div className="font-mono text-emerald-300 font-bold text-sm">
            {Number(areaHectares).toFixed(3)}
          </div>
          <div className="text-[9px] text-muted/50 font-mono">hectares (ha)</div>
        </div>

        {/* Perimeter (Meters) */}
        <div className="bg-white/5 p-2 rounded-lg border border-white/5">
          <div className="text-[10px] text-muted/60">{t('farmMap.perimeter') || 'Perimeter'}</div>
          <div className="font-mono text-sky-300 font-bold text-sm">
            {Math.round(perimeterM).toLocaleString()}
          </div>
          <div className="text-[9px] text-muted/50 font-mono">meters (m)</div>
        </div>

        {/* Perimeter (Kilometers) */}
        <div className="bg-white/5 p-2 rounded-lg border border-white/5">
          <div className="text-[10px] text-muted/60">{t('farmMap.perimeterKm') || 'Perimeter (km)'}</div>
          <div className="font-mono text-sky-300 font-bold text-sm">
            {Number(perimeterKm).toFixed(2)}
          </div>
          <div className="text-[9px] text-muted/50 font-mono">km</div>
        </div>

        {/* Center / Centroid */}
        <div className="bg-white/5 p-2 rounded-lg border border-white/5 sm:col-span-1 col-span-2">
          <div className="text-[10px] text-muted/60">{t('farmMap.centroid') || 'Center (Lat, Lng)'}</div>
          <div className="font-mono text-[11px] text-primary font-bold truncate">
            {centerLat != null && centerLng != null
              ? `${Number(centerLat).toFixed(5)}, ${Number(centerLng).toFixed(5)}`
              : '—'}
          </div>
          <div className="text-[9px] text-muted/50 font-mono">WGS84 centroid</div>
        </div>
      </div>
    </div>
  )
}