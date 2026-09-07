import { useState, useCallback } from 'react'
import { motion } from 'framer-motion'
import { useLanguage } from '../../context/LanguageContext'
import FullScreenMapModal from './FullScreenMapModal'

export default function FarmMapSelector({
  latitude,
  longitude,
  land_area,
  area_unit,
  polygon_coordinates,
  perimeter,
  onMapDataChange,
  disabled = false,
}) {
  const { t } = useLanguage()
  const [isMapOpen, setIsMapOpen] = useState(false)
  const [mapPreview, setMapPreview] = useState(null)

  const initialPoints = polygon_coordinates?.map(([lat, lng]) => ({ lat, lng })) || []
  const initialCenter = latitude && longitude ? [parseFloat(latitude), parseFloat(longitude)] : null
  const initialZoom = initialCenter ? 15 : undefined

  const handleConfirm = useCallback((coords, points) => {
    if (!coords || coords.length < 3) return
    
    const areaM2 = calculatePolygonArea(coords)
    const perimeterM = calculatePolygonPerimeter(coords)
    const centroid = calculateCentroid(coords)
    
    const areaAcres = areaM2 / 4046.86
    const areaHectares = areaM2 / 10000
    const perimeterKm = perimeterM / 1000

    let landAreaValue
    if (area_unit === 'hectares') {
      landAreaValue = areaHectares.toFixed(4)
    } else if (area_unit === 'sq_m') {
      landAreaValue = areaM2.toFixed(2)
    } else {
      landAreaValue = areaAcres.toFixed(4)
    }

    const mapData = {
      latitude: centroid.lat.toFixed(6),
      longitude: centroid.lng.toFixed(6),
      land_area: landAreaValue,
      area_unit,
      polygon_coordinates: coords,
      perimeter: perimeterM.toFixed(2),
    }

    onMapDataChange?.(mapData)
    setMapPreview(mapData)
  }, [area_unit, onMapDataChange])

  const hasMapData = polygon_coordinates && polygon_coordinates.length >= 3

  return (
    <div className="space-y-3">
      <div className="flex items-center gap-3">
        <motion.button
          onClick={() => setIsMapOpen(true)}
          disabled={disabled}
          whileHover={{ scale: 1.02 }}
          whileTap={{ scale: 0.98 }}
          className="btn-gold whitespace-nowrap"
        >
          🗺️ {t('farmMap.drawOnMap')}
        </motion.button>
        {hasMapData && (
          <span className="badge text-[10px] bg-green-600/20 border border-green-500/30 text-green-400">
            {t('farmMap.boundarySet')}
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
            <h4 className="text-sm font-bold text-sky-400">{t('farmMap.boundarySummary')}</h4>
            <button
              onClick={() => setIsMapOpen(true)}
              className="text-[10px] text-sky-400 hover:text-sky-300 font-medium"
            >
              {t('farmMap.editBoundary')}
            </button>
          </div>
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 text-xs">
            <div className="bg-white/5 p-2 rounded-lg">
              <div className="text-muted/60">{t('farmMap.area')}</div>
              <div className="font-mono text-primary">
                {mapPreview?.land_area || land_area} {t(`farmProfile.areaUnit${area_unit.charAt(0).toUpperCase() + area_unit.slice(1)}`)}
              </div>
            </div>
            <div className="bg-white/5 p-2 rounded-lg">
              <div className="text-muted/60">{t('farmMap.perimeter')}</div>
              <div className="font-mono text-primary">
                {perimeter ? `${Number(perimeter).toFixed(1)} m` : '—'}
              </div>
            </div>
            <div className="bg-white/5 p-2 rounded-lg">
              <div className="text-muted/60">{t('farmMap.centroid')}</div>
              <div className="font-mono text-[9px] text-primary">
                {latitude}, {longitude}
              </div>
            </div>
            <div className="bg-white/5 p-2 rounded-lg">
              <div className="text-muted/60">{t('farmMap.vertexCount')}</div>
              <div className="font-mono text-primary">{polygon_coordinates?.length || 0}</div>
            </div>
          </div>
        </motion.div>
      )}

      <FullScreenMapModal
        isOpen={isMapOpen}
        onClose={() => setIsMapOpen(false)}
        onConfirm={handleConfirm}
        initialPoints={initialPoints}
        initialCenter={initialCenter}
        initialZoom={initialZoom}
      />
    </div>
  )
}

function calculatePolygonArea(coords) {
  let area = 0
  for (let i = 0; i < coords.length; i++) {
    const j = (i + 1) % coords.length
    area += coords[i][1] * coords[j][0] - coords[j][1] * coords[i][0]
  }
  return Math.abs(area / 2) * 111320 * 111320 * Math.cos(coords[0][0] * Math.PI / 180)
}

function calculatePolygonPerimeter(coords) {
  let perimeter = 0
  for (let i = 0; i < coords.length; i++) {
    const j = (i + 1) % coords.length
    const dLat = (coords[j][0] - coords[i][0]) * 111320
    const dLng = (coords[j][1] - coords[i][1]) * 111320 * Math.cos(coords[i][0] * Math.PI / 180)
    perimeter += Math.sqrt(dLat * dLat + dLng * dLng)
  }
  return perimeter
}

function calculateCentroid(coords) {
  let lat = 0, lng = 0
  coords.forEach(([la, lo]) => { lat += la; lng += lo })
  return { lat: lat / coords.length, lng: lng / coords.length }
}