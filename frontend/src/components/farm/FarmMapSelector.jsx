import { useState, useCallback, useMemo } from 'react'
import { motion } from 'framer-motion'
import { useLanguage } from '../../context/LanguageContext'
import FullScreenMapModal from './FullScreenMapModal'
import {
  normalizePoints,
  pointsToCoordinates,
  coordinatesToPoints,
  convertAreaUnits,
  convertDistanceUnits,
  validatePolygon,
} from '../../utils/measurementUtils'

export default function FarmMapSelector({
  latitude,
  longitude,
  land_area,
  area_unit = 'acres',
  polygon_coordinates,
  area_square_meters,
  area_acres,
  area_hectares,
  perimeter_meters,
  perimeter,
  onMapDataChange,
  disabled = false,
}) {
  const { t } = useLanguage()
  const [isMapOpen, setIsMapOpen] = useState(false)

  // Normalize points and center for the modal (memoized so parent re-renders don't reset drawn points)
  const initialPoints = useMemo(() => normalizePoints(polygon_coordinates), [polygon_coordinates])
  const initialCenter = useMemo(() => {
    const lat = parseFloat(latitude)
    const lng = parseFloat(longitude)
    if (!Number.isFinite(lat) || !Number.isFinite(lng)) return null
    if (lat < -90 || lat > 90 || lng < -180 || lng > 180) return null
    return [lat, lng]
  }, [latitude, longitude])
  const initialZoom = initialCenter ? 15 : undefined

  // Handle confirmation from FullScreenMapModal
  const handleConfirm = useCallback(
    (data) => {
      if (!data || !data.points || data.points.length < 3) return

      const {
        points,
        coordinates,
        center,
        area_square_meters: sqM,
        area_acres: acres,
        area_hectares: ha,
        perimeter_meters: perimM,
      } = data

      // Determine land_area value based on currently selected area_unit
      let displayLandArea = acres
      if (area_unit === 'hectares') {
        displayLandArea = ha
      } else if (area_unit === 'sq_m' || area_unit === 'sq_meters') {
        displayLandArea = Math.round(sqM)
      } else {
        displayLandArea = Number(acres.toFixed(3))
      }

      const mapData = {
        latitude: center ? center.lat.toFixed(6) : Number(latitude).toFixed(6),
        longitude: center ? center.lng.toFixed(6) : Number(longitude).toFixed(6),
        polygon_coordinates: coordinates, // [[lat, lng], ...] for backend
        polygon_points: points, // [{ lat, lng }, ...] for frontend state
        area_square_meters: Math.round(sqM),
        area_acres: Number(acres.toFixed(4)),
        area_hectares: Number(ha.toFixed(4)),
        perimeter_meters: Math.round(perimM),
        perimeter: Math.round(perimM), // legacy compatibility
        land_area: String(displayLandArea),
      }

      onMapDataChange?.(mapData)
    },
    [area_unit, latitude, longitude, onMapDataChange]
  )

  const handleClearBoundary = useCallback(() => {
    onMapDataChange?.({
      polygon_coordinates: null,
      polygon_points: null,
      area_square_meters: null,
      perimeter_meters: null,
      perimeter: null,
    })
  }, [onMapDataChange])

  const hasMapData = initialPoints.length >= 3

  // Validate polygon if we have points
  const polygonValidation = useMemo(() => {
    if (initialPoints.length === 0) return { isValid: true, error: null }
    return validatePolygon(initialPoints)
  }, [initialPoints])

  // Format display area and perimeter
  const displayAcres = area_acres ?? (land_area && area_unit === 'acres' ? Number(land_area) : null)
  const displayPerimeter = perimeter_meters ?? perimeter

  return (
    <div className="space-y-3">
      <div className="flex items-center gap-3">
        <motion.button
          type="button"
          onClick={() => setIsMapOpen(true)}
          disabled={disabled}
          whileHover={{ scale: 1.02 }}
          whileTap={{ scale: 0.98 }}
          className="btn-gold whitespace-nowrap flex items-center gap-2"
        >
          <span>🗺️</span>
          <span>{hasMapData ? 'Edit Land on Map' : t('farmMap.drawOnMap') || 'Draw Land on Map'}</span>
        </motion.button>

        {hasMapData && (
          <span className="badge text-[11px] font-semibold bg-emerald-500/20 border border-emerald-500/40 text-emerald-300 flex items-center gap-1">
            <span>✓</span>
            <span>{t('farmMap.boundarySet') || 'Boundary Set'}</span>
            <span className="text-[10px] opacity-75">({initialPoints.length} pts)</span>
          </span>
        )}
      </div>

      {hasMapData && (
        <motion.div
          initial={{ opacity: 0, height: 0 }}
          animate={{ opacity: 1, height: 'auto' }}
          className="glass-card-sky p-4 border-sky-500/20"
        >
          <div className="flex items-center justify-between mb-3">
            <h4 className="text-xs font-bold uppercase tracking-wider text-sky-400 flex items-center gap-1.5">
              <span>🌾</span>
              <span>{t('farmMap.boundarySummary') || 'Farm Boundary Summary'}</span>
            </h4>
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => setIsMapOpen(true)}
                className="text-[11px] text-sky-400 hover:text-sky-300 font-semibold underline decoration-dotted"
              >
                {t('farmMap.editBoundary') || 'Edit Map'}
              </button>
              <span className="text-white/20">|</span>
              <button
                type="button"
                onClick={handleClearBoundary}
                className="text-[11px] text-rose-400/80 hover:text-rose-300 font-semibold"
                title="Clear boundary"
              >
                Clear
              </button>
            </div>
          </div>

          {/* Polygon Validation Warning */}
          {!polygonValidation.isValid && initialPoints.length > 0 && (
            <div className="mb-3 p-2.5 rounded-lg bg-rose-500/15 border border-rose-500/30 text-rose-300 text-[11px] flex items-center gap-1.5">
              <span>⚠️</span>
              <span>{polygonValidation.error}</span>
            </div>
          )}

          <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5 text-xs">
            {/* Area summary */}
            <div className="bg-white/5 p-2.5 rounded-xl border border-white/5">
              <div className="text-[10px] text-muted/60">{t('farmMap.area') || 'Land Area'}</div>
              <div className="font-mono text-primary font-bold text-sm">
                {displayAcres != null ? `${Number(displayAcres).toFixed(3)} ac` : '—'}
              </div>
              <div className="text-[9px] text-muted/50 font-mono">
                {area_hectares != null ? `${Number(area_hectares).toFixed(3)} ha` : ''}
                {area_square_meters != null ? ` (${Math.round(area_square_meters).toLocaleString()} m²)` : ''}
              </div>
            </div>

            {/* Perimeter */}
            <div className="bg-white/5 p-2.5 rounded-xl border border-white/5">
              <div className="text-[10px] text-muted/60">{t('farmMap.perimeter') || 'Perimeter'}</div>
              <div className="font-mono text-sky-300 font-bold text-sm">
                {displayPerimeter != null ? `${Number(displayPerimeter).toFixed(1)} m` : '—'}
              </div>
              <div className="text-[9px] text-muted/50 font-mono">
                {displayPerimeter != null ? `${(Number(displayPerimeter) / 1000).toFixed(2)} km` : ''}
              </div>
            </div>

            {/* Centroid coordinates */}
            <div className="bg-white/5 p-2.5 rounded-xl border border-white/5">
              <div className="text-[10px] text-muted/60">{t('farmMap.centroid') || 'Center (Lat, Lng)'}</div>
              <div className="font-mono text-[10px] text-primary font-bold truncate">
                {latitude && longitude
                  ? `${Number(latitude).toFixed(5)}, ${Number(longitude).toFixed(5)}`
                  : '—'}
              </div>
              <div className="text-[9px] text-muted/50 font-mono">Auto-populated</div>
            </div>

            {/* Vertex Count */}
            <div className="bg-white/5 p-2.5 rounded-xl border border-white/5">
              <div className="text-[10px] text-muted/60">{t('farmMap.vertexCount') || 'Vertices'}</div>
              <div className="font-mono text-primary font-bold text-sm">
                {initialPoints.length}
              </div>
              <div className="text-[9px] font-mono">
                {polygonValidation.isValid && initialPoints.length >= 3
                  ? <span className="text-emerald-400">{t('farmMap.boundarySet') || 'Polygon closed'}</span>
                  : initialPoints.length > 0
                  ? <span className="text-rose-400">{t('farmMap.invalidPolygon') || 'Invalid polygon'}</span>
                  : <span className="text-muted/50">—</span>
                }
              </div>
            </div>
          </div>
        </motion.div>
      )}

      {/* Fullscreen Map Modal */}
      {isMapOpen && (
        <FullScreenMapModal
          isOpen={isMapOpen}
          onClose={() => setIsMapOpen(false)}
          onConfirm={handleConfirm}
          initialPoints={initialPoints}
          initialCenter={initialCenter}
          initialZoom={initialZoom}
        />
      )}
    </div>
  )
}