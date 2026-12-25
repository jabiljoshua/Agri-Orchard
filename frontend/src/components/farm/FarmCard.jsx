import { useLanguage } from '../../context/LanguageContext'
import { seasonLabel } from '../../i18n/translations'
import { useEffect, useMemo } from 'react'
import { MapContainer, TileLayer, Polygon, useMap } from 'react-leaflet'
import 'leaflet/dist/leaflet.css'
import L from 'leaflet'
import { normalizePoints } from '../../utils/measurementUtils'

// Configure default Leaflet marker assets
delete L.Icon.Default.prototype._getIconUrl
L.Icon.Default.mergeOptions({
  iconRetinaUrl: 'https://unpkg.com/leaflet@1.9.4/dist/images/marker-icon-2x.png',
  iconUrl: 'https://unpkg.com/leaflet@1.9.4/dist/images/marker-icon.png',
  shadowUrl: 'https://unpkg.com/leaflet@1.9.4/dist/images/marker-shadow.png',
})

const EMPTY_VALUE = '—'

function MapFitter({ positions, zoom }) {
  const map = useMap()

  useEffect(() => {
    if (!positions || positions.length < 3) return undefined

    const fit = () => {
      try {
        map.invalidateSize({ animate: false })
        const bounds = L.latLngBounds(positions)
        if (bounds.isValid()) {
          map.fitBounds(bounds, { padding: [24, 24], maxZoom: zoom, animate: false })
        }
      } catch (e) {
        console.warn('MapPreview fitBounds error:', e)
      }
    }

    const frame = requestAnimationFrame(fit)
    const timer = setTimeout(fit, 250)

    return () => {
      cancelAnimationFrame(frame)
      clearTimeout(timer)
    }
  }, [map, positions, zoom])

  return null
}

function MapResizeHandler() {
  const map = useMap()

  useEffect(() => {
    const container = map.getContainer()
    const invalidate = () => {
      try {
        map.invalidateSize({ animate: false })
      } catch {
        // ignore
      }
    }
    const frame = requestAnimationFrame(invalidate)
    let observer = null

    if (typeof ResizeObserver !== 'undefined') {
      observer = new ResizeObserver(invalidate)
      observer.observe(container)
    } else {
      window.addEventListener('resize', invalidate)
    }

    return () => {
      cancelAnimationFrame(frame)
      if (observer) observer.disconnect()
      else window.removeEventListener('resize', invalidate)
    }
  }, [map])

  return null
}

function MapPreview({ polygonCoordinates, center, zoom = 15 }) {
  const positions = useMemo(
    () => normalizePoints(polygonCoordinates).map((p) => [p.lat, p.lng]),
    [polygonCoordinates]
  )

  if (positions.length < 3) return null

  const validCenter =
    Array.isArray(center) &&
    center.length >= 2 &&
    Number.isFinite(Number(center[0])) &&
    Number.isFinite(Number(center[1]))
      ? [Number(center[0]), Number(center[1])]
      : positions[0]

  return (
    <div className="farm-card-map relative mb-3 h-[170px] w-full overflow-hidden rounded-lg border border-white/5">
      <MapContainer
        center={validCenter}
        zoom={zoom}
        zoomControl={false}
        scrollWheelZoom={false}
        dragging={false}
        touchZoom={false}
        doubleClickZoom={false}
        boxZoom={false}
        keyboard={false}
        className="h-full w-full rounded-lg"
        style={{ height: '100%', width: '100%' }}
      >
        <TileLayer
          url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
          attribution='&copy; OpenStreetMap contributors'
          maxZoom={19}
        />
        <MapFitter positions={positions} zoom={zoom} />
        <MapResizeHandler />
        <Polygon
          positions={positions}
          pathOptions={{
            color: '#22c55e',
            weight: 2,
            fillColor: '#22c55e',
            fillOpacity: 0.25,
          }}
        />
      </MapContainer>
    </div>
  )
}

function FarmDetail({ label, value }) {
  return (
    <div className="min-w-0">
      <dt className="text-[10px] uppercase tracking-wide text-muted/60">{label}</dt>
      <dd className="mt-0.5 font-medium text-primary break-words">{value}</dd>
    </div>
  )
}

export default function FarmCard({
  farm,
  onView,
  onEdit,
  onDelete,
  onUseForRecommendation,
  onActivate,
  isDeleting = false,
  isActivating = false,
  isActive = false,
}) {
  const { t } = useLanguage()

  const locationParts = [
    farm.village,
    farm.district,
    farm.state,
  ].filter(Boolean)

  const areaUnitLabel = {
    acres: t('farmProfile.areaUnitAcres'),
    hectares: t('farmProfile.areaUnitHectares'),
    sq_m: t('farmProfile.areaUnitSqM'),
    sq_meters: t('farmProfile.areaUnitSqM'),
  }[farm.area_unit] || farm.area_unit || t('farmProfile.areaUnitAcres')

  const formatDate = (dateStr) => {
    if (!dateStr) return ''
    try {
      return new Date(dateStr).toLocaleDateString()
    } catch {
      return dateStr
    }
  }

  const hasArea = farm.land_area !== null && farm.land_area !== undefined && farm.land_area !== ''
  const landArea = hasArea
    ? `${Number(farm.land_area).toLocaleString()} ${areaUnitLabel}`
    : EMPTY_VALUE
  const soilType = farm.soil_type
    ? t(`soilType.${farm.soil_type}`) || farm.soil_type
    : EMPTY_VALUE
  const preferredSeason = farm.preferred_season
    ? seasonLabel(t, farm.preferred_season)
    : EMPTY_VALUE
  const updatedAt = farm.updated_at ? formatDate(farm.updated_at) : EMPTY_VALUE
  const center = farm.latitude != null && farm.longitude != null
    ? [farm.latitude, farm.longitude]
    : null

  const isBusy = isDeleting || isActivating

  return (
    <div className={`glass-card min-w-0 p-4 hover:border-green-500/40 transition-colors duration-200 group ${isActive ? 'ring-2 ring-green-400/50' : ''}`}>
      <div className="mb-2 flex items-start justify-between gap-2">
        <div className="min-w-0 flex-1">
          <h3 className="text-base font-extrabold leading-snug text-primary break-words group-hover:text-green-300 transition-colors">
            {farm.farm_name || farm.name || 'Unnamed Farm'}
          </h3>
          {locationParts.length > 0 && (
            <p className="mt-0.5 text-xs text-muted/70 break-words">
              {locationParts.join(', ')}
            </p>
          )}
        </div>
        {isActive && (
          <span className="badge shrink-0 border border-green-500/30 bg-green-600/10 text-[9px] text-green-300">
            ⭐ {t('farmProfile.active')}
          </span>
        )}
      </div>

      {/* Map Preview - only rendered when a polygon boundary exists */}
      {farm.polygon_coordinates && farm.polygon_coordinates.length >= 3 && (
        <MapPreview
          polygonCoordinates={farm.polygon_coordinates}
          center={center}
        />
      )}

      <dl className="mb-3 grid grid-cols-2 gap-x-3 gap-y-2.5 text-xs">
        <FarmDetail label={`${t('farmProfile.landArea')}:`} value={landArea} />
        <FarmDetail label={`${t('farmProfile.soilType')}:`} value={soilType} />
        <FarmDetail label={`${t('farmProfile.preferredSeason')}:`} value={preferredSeason} />
        <FarmDetail label={`${t('farmProfile.lastUpdated')}:`} value={updatedAt} />
      </dl>

      <div className="flex flex-wrap items-center gap-2">
        <button
          onClick={() => onView?.(farm)}
          disabled={isBusy}
          className="inline-flex h-8 flex-1 items-center justify-center whitespace-nowrap rounded-lg border border-green-600/20 bg-green-700/30 px-3 text-[10px] font-semibold text-primary transition-colors hover:bg-green-700/50 disabled:cursor-not-allowed disabled:opacity-50 sm:flex-initial"
          title={t('farmProfile.viewFarm')}
        >
          {t('farmProfile.view')}
        </button>
        <button
          onClick={() => onEdit?.(farm)}
          disabled={isBusy}
          className="inline-flex h-8 flex-1 items-center justify-center whitespace-nowrap rounded-lg border border-sky-500/20 bg-sky-500/10 px-3 text-[10px] font-semibold text-sky-400 transition-colors hover:bg-sky-500/20 disabled:cursor-not-allowed disabled:opacity-50 sm:flex-initial"
          title={t('farmProfile.editFarm')}
        >
          {t('farmProfile.edit')}
        </button>
        <button
          onClick={async () => {
            if (onActivate) await onActivate(farm)
            onUseForRecommendation?.(farm)
          }}
          disabled={isBusy}
          className="inline-flex h-8 flex-1 items-center justify-center whitespace-nowrap rounded-lg border border-green-500/20 bg-green-500/10 px-3 text-[10px] font-semibold text-green-300 transition-colors hover:bg-green-500/20 disabled:cursor-not-allowed disabled:opacity-50 sm:flex-initial"
          title={t('farmProfile.useForRecommendation')}
        >
          {isActivating ? '⏳' : t('farmProfile.useForRecommendation')}
        </button>
        <button
          onClick={() => onDelete?.(farm)}
          disabled={isBusy}
          className="inline-flex h-8 flex-1 items-center justify-center whitespace-nowrap rounded-lg border border-red-500/20 bg-red-500/10 px-3 text-[10px] font-semibold text-red-400 transition-colors hover:bg-red-500/20 disabled:cursor-not-allowed disabled:opacity-50 sm:flex-initial"
          title={t('farmProfile.deleteFarmBtn')}
        >
          {isDeleting ? '...' : t('farmProfile.deleteFarm')}
        </button>
      </div>
    </div>
  )
}
