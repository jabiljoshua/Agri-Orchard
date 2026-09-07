import { useLanguage } from '../../context/LanguageContext'

export default function MeasurementPanel({ metrics, pointCount }) {
  const { t } = useLanguage()
  if (pointCount < 3) return null

  const { formattedArea, formattedPerimeter, centroid } = metrics

  return (
    <div className="glass-card-green p-4 border-green-500/20">
      <h3 className="text-xs font-bold uppercase tracking-wider text-green-400 mb-3">{t('farmMap.measurements')}</h3>
      <div className="grid grid-cols-2 gap-3 text-xs">
        <div className="bg-white/5 p-3 rounded-xl">
          <div className="text-muted/60">{t('farmMap.area')}</div>
          <div className="font-mono text-primary font-bold">{formattedArea.sqm.toLocaleString()}</div>
          <div className="text-[9px] text-muted/50">sq m</div>
        </div>
        <div className="bg-white/5 p-3 rounded-xl">
          <div className="text-muted/60">{t('farmMap.areaAcres')}</div>
          <div className="font-mono text-primary font-bold">{formattedArea.acres}</div>
          <div className="text-[9px] text-muted/50">acres</div>
        </div>
        <div className="bg-white/5 p-3 rounded-xl">
          <div className="text-muted/60">{t('farmMap.areaHectares')}</div>
          <div className="font-mono text-primary font-bold">{formattedArea.hectares}</div>
          <div className="text-[9px] text-muted/50">ha</div>
        </div>
        <div className="bg-white/5 p-3 rounded-xl">
          <div className="text-muted/60">{t('farmMap.perimeter')}</div>
          <div className="font-mono text-primary font-bold">{formattedPerimeter.meters.toLocaleString()}</div>
          <div className="text-[9px] text-muted/50">m</div>
        </div>
        <div className="bg-white/5 p-3 rounded-xl col-span-2">
          <div className="text-muted/60">{t('farmMap.perimeterKm')}</div>
          <div className="font-mono text-primary font-bold">{formattedPerimeter.kilometers}</div>
          <div className="text-[9px] text-muted/50">km</div>
        </div>
        {centroid && (
          <div className="bg-white/5 p-3 rounded-xl col-span-2">
            <div className="text-muted/60">{t('farmMap.centroid')}</div>
            <div className="font-mono text-xs text-primary font-bold flex flex-wrap gap-2">
              <span>Lat: {centroid[0].toFixed(6)}</span>
              <span>Lng: {centroid[1].toFixed(6)}</span>
            </div>
          </div>
        )}
        <div className="bg-white/5 p-3 rounded-xl col-span-2">
          <div className="text-muted/60">{t('farmMap.vertexCount')}</div>
          <div className="font-mono text-primary font-bold text-lg">{pointCount}</div>
        </div>
      </div>
    </div>
  )
}