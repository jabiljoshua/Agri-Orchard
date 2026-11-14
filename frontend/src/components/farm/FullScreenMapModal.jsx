import { useEffect, useRef, useState, useCallback, useMemo, useLayoutEffect } from 'react'
import { motion, AnimatePresence } from 'framer-motion'
import {
  MapContainer,
  TileLayer,
  Polygon,
  Polyline,
  Marker,
  Tooltip,
  FeatureGroup,
  useMap,
  useMapEvents,
} from 'react-leaflet'
import 'leaflet/dist/leaflet.css'
import L from 'leaflet'
import { useLanguage } from '../../context/LanguageContext'
import MeasurementToolbar from './MeasurementToolbar'
import MeasurementPanel from './MeasurementPanel'
import CoordinatesPanel from './CoordinatesPanel'
import LoadingSpinner from '../common/LoadingSpinner'
import {
  normalizePoints,
  pointsToCoordinates,
  validatePolygon,
  getPolygonMeasurements,
} from '../../utils/measurementUtils'

// Configure default Leaflet marker assets
delete L.Icon.Default.prototype._getIconUrl
L.Icon.Default.mergeOptions({
  iconRetinaUrl: 'https://unpkg.com/leaflet@1.9.4/dist/images/marker-icon-2x.png',
  iconUrl: 'https://unpkg.com/leaflet@1.9.4/dist/images/marker-icon.png',
  shadowUrl: 'https://unpkg.com/leaflet@1.9.4/dist/images/marker-shadow.png',
})

const TILE_LAYERS = {
  osm: {
    url: 'https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png',
    attr: '&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors',
    maxZoom: 19,
    maxNativeZoom: 19,
    minZoom: 3,
    subdomains: 'abc',
  },
  satellite: {
    // Using Esri World Imagery
    url: 'https://server.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer/tile/{z}/{y}/{x}',
    attr: '&copy; Esri, Maxar, Earthstar Geographics, and the GIS User Community',
    maxZoom: 19,
    maxNativeZoom: 19,
    minZoom: 3,
    tileSize: 256,
    // No subdomains for ArcGIS
  },
  hybrid: {
    // Hybrid: Satellite imagery with labels/roads overlay
    url: 'https://server.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer/tile/{z}/{y}/{x}',
    attr: '&copy; Esri, Maxar, Earthstar Geographics, and the GIS User Community',
    maxZoom: 19,
    maxNativeZoom: 19,
    minZoom: 3,
    tileSize: 256,
    // Reference overlays for labels and place names/roads where supported
    overlayUrls: [
      'https://server.arcgisonline.com/ArcGIS/rest/services/Reference/World_Boundaries_and_Places/MapServer/tile/{z}/{y}/{x}',
      'https://server.arcgisonline.com/ArcGIS/rest/services/Reference/World_Transportation/MapServer/tile/{z}/{y}/{x}',
    ],
    overlayUrl: 'https://server.arcgisonline.com/ArcGIS/rest/services/Reference/World_Boundaries_and_Places/MapServer/tile/{z}/{y}/{x}',
  },
  terrain: {
    url: 'https://{s}.tile.opentopomap.org/{z}/{x}/{y}.png',
    attr: '&copy; <a href="https://opentopomap.org">OpenTopoMap</a> (&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors)',
    maxZoom: 17,
    maxNativeZoom: 17,
    minZoom: 3,
    subdomains: 'abc',
  },
}

const DEFAULT_CENTER = [11.1271, 78.6569] // Tamil Nadu / Central South India
const DEFAULT_ZOOM = 8

// Helper to create distinctive numbered vertex icons
function createVertexIcon(index, total, isFirst, isLast, isDraggable) {
  const bg = isFirst
    ? '#f59e0b' // Gold for first point
    : isLast && total > 1
    ? '#06b6d4' // Cyan for latest point
    : '#10b981' // Emerald for intermediate points

  const border = isDraggable ? '2px dashed #ffffff' : '2px solid #ffffff'

  return L.divIcon({
    className: 'custom-map-vertex-icon',
    html: `<div style="
      width: 24px;
      height: 24px;
      background-color: ${bg};
      border: ${border};
      border-radius: 9999px;
      box-shadow: 0 2px 8px rgba(0,0,0,0.5);
      display: flex;
      align-items: center;
      justify-content: center;
      color: #ffffff;
      font-size: 11px;
      font-weight: 800;
      font-family: ui-monospace, monospace;
      user-select: none;
      cursor: ${isDraggable ? 'grab' : 'pointer'};
    ">${index + 1}</div>`,
    iconSize: [24, 24],
    iconAnchor: [12, 12],
  })
}

// Resizes Leaflet map when mounted to prevent blank/black screens
function MapResizer({ mapRef }) {
  const map = useMap()
  useEffect(() => {
    if (!map) return
    // Immediate and delayed invalidations
    const invalidate = () => {
      try {
        map.invalidateSize({ animate: false })
      } catch (e) {
        console.warn('[Map] invalidateSize error:', e)
      }
    }
    invalidate()
    const t1 = setTimeout(invalidate, 150)
    const t2 = setTimeout(invalidate, 400)
    const t3 = setTimeout(invalidate, 800)
    
    // Handle window resize and orientation change
    const handleResize = () => {
      invalidate()
    }
    window.addEventListener('resize', handleResize)
    window.addEventListener('orientationchange', handleResize)
    
    return () => {
      clearTimeout(t1)
      clearTimeout(t2)
      clearTimeout(t3)
      window.removeEventListener('resize', handleResize)
      window.removeEventListener('orientationchange', handleResize)
    }
  }, [map])
  useEffect(() => {
    if (mapRef) mapRef.current = map
  }, [map, mapRef])
  return null
}

// Adjusts map cursor based on active mode
function MapCursorHandler({ mode }) {
  const map = useMap()
  useEffect(() => {
    const container = map.getContainer()
    if (mode === 'draw') {
      container.style.cursor = 'crosshair'
    } else if (mode === 'edit') {
      container.style.cursor = 'default'
    } else {
      container.style.cursor = ''
    }
  }, [map, mode])
  return null
}

// Map events handler: records clicks and forwards valid coordinates
function MapEventsHandler({ mode, onMapClick }) {
  const map = useMap()
  useMapEvents({
    click: (e) => {
      if (mode === 'draw') {
        const { lat, lng } = e.latlng
        onMapClick(lat, lng)
      }
    },
  })
  return null
}

function MapSearch({ onSearch, placeholder }) {
  const [query, setQuery] = useState('')
  const { t } = useLanguage()

  const handleSubmit = (e) => {
    e.preventDefault()
    onSearch(query)
  }

  return (
    <form onSubmit={handleSubmit} className="flex gap-2">
      <input
        type="text"
        value={query}
        onChange={(e) => setQuery(e.target.value)}
        placeholder={placeholder || 'Search location...'}
        aria-label={placeholder || 'Search location'}
        className="flex-1 input-field text-sm"
      />
      <button type="submit" className="btn-primary whitespace-nowrap text-xs">
        {t('farmProfile.search') || 'Search'}
      </button>
    </form>
  )
}

// Custom TileLayer with error handling and hybrid overlay support
function CustomTileLayer({ activeLayer, onTileError }) {
  const layer = TILE_LAYERS[activeLayer] || TILE_LAYERS.osm
  const isHybrid = activeLayer === 'hybrid'
  const [fallbackToOSM, setFallbackToOSM] = useState(false)
  const [baseErrorCount, setBaseErrorCount] = useState(0)

  // Reset fallback when layer changes
  useEffect(() => {
    setFallbackToOSM(false)
    setBaseErrorCount(0)
  }, [activeLayer])

  // If we've fallen back to OSM, render OSM layer
  if (fallbackToOSM || activeLayer === 'osm') {
    return (
      <TileLayer
        url={TILE_LAYERS.osm.url}
        attribution={TILE_LAYERS.osm.attr}
        maxZoom={TILE_LAYERS.osm.maxZoom}
        maxNativeZoom={TILE_LAYERS.osm.maxNativeZoom || TILE_LAYERS.osm.maxZoom}
        minZoom={TILE_LAYERS.osm.minZoom || 3}
        subdomains={TILE_LAYERS.osm.subdomains}
        keepBuffer={2}
        updateWhenIdle={false}
        updateWhenZooming={false}
        onTileError={(e) => {
          console.warn('[Map] Tile load error for OSM fallback', e?.target?.currentSrc)
          onTileError?.(e)
        }}
        noWrap={false}
      />
    )
  }

  const maxZoom = layer.maxNativeZoom ?? layer.maxZoom ?? 19
  const maxNativeZoom = layer.maxNativeZoom ?? layer.maxZoom ?? 19
  const minZoom = layer.minZoom || 3

  return (
    <>
      <TileLayer
        url={layer.url}
        attribution={layer.attr}
        maxZoom={maxNativeZoom}
        maxNativeZoom={maxNativeZoom}
        minZoom={minZoom}
        tileSize={layer.tileSize}
        subdomains={layer.subdomains}
        keepBuffer={2}
        updateWhenIdle={true}
        updateWhenZooming={true}
        noWrap={false}
        onTileError={(e) => {
          console.warn('[Map] Tile load error for layer', activeLayer, e?.target?.currentSrc)
          if (activeLayer === 'osm') {
            setBaseErrorCount((c) => {
              const newCount = c + 1
              // On repeated errors, fallback to OSM
              if (newCount >= 2 && !fallbackToOSM) {
                console.log('[Map] Falling back to OSM due to tile error')
                setFallbackToOSM(true)
                onTileError?.(e)
              }
              return newCount
            })
          }
        }}
      />
      {isHybrid && !fallbackToOSM && (
        <>
          {(layer.overlayUrls && layer.overlayUrls.length > 0
            ? layer.overlayUrls
            : layer.overlayUrl
            ? [layer.overlayUrl]
            : []
          ).map((overlayUrl, idx) => (
            <TileLayer
              key={`hybrid-overlay-${idx}`}
              url={overlayUrl}
              attribution={layer.attr}
              maxZoom={maxNativeZoom}
              maxNativeZoom={maxNativeZoom}
              minZoom={minZoom}
              tileSize={layer.tileSize}
              pane="overlayPane"
              keepBuffer={2}
              updateWhenIdle={true}
              updateWhenZooming={true}
              noWrap={false}
              onTileError={(e) => {
                console.warn('[Map] Overlay tile load error', e?.target?.currentSrc)
                // Don't fallback on overlay errors, just log
              }}
            />
          ))}
        </>
      )}
    </>
  )
}

// Tile layer fallback indicator
function TileLayerFallback({ onRetry, activeLayer, t }) {
  return (
    <div className="absolute inset-0 flex items-center justify-center bg-olive-950/90 backdrop-blur-sm z-30 p-4">
      <div className="text-center max-w-md">
        <div className="text-4xl mb-3">🛰️</div>
        <h3 className="text-lg font-bold text-rose-400 mb-2">
          {t('farmMap.tileLoadError') || 'Map layer failed to load'}
        </h3>
        <p className="text-sm text-muted/70 mb-4">
          {t('farmMap.tileLoadErrorDesc', { layer: activeLayer }) ||
            `The "${activeLayer}" map layer could not be loaded. This may be due to network restrictions or service unavailability.`}
        </p>
        <div className="flex flex-col sm:flex-row gap-2 justify-center">
          <button
            type="button"
            onClick={onRetry}
            className="btn-primary text-sm"
          >
            {t('common.tryAgain') || 'Retry'}
          </button>
          <button
            type="button"
            onClick={() => window.open('https://www.openstreetmap.org', '_blank')}
            className="btn-secondary text-sm"
          >
            {t('farmMap.openOSM') || 'Open in OpenStreetMap'}
          </button>
        </div>
      </div>
    </div>
  )
}

// Collapsible panel for mobile
function CollapsiblePanel({ title, icon, children, defaultOpen = true, className }) {
  const [isOpen, setIsOpen] = useState(defaultOpen)
  const { t } = useLanguage()

  return (
    <div className={`bg-olive-950/95 backdrop-blur-xl border-t border-white/5 ${className || ''}`}>
      <button
        type="button"
        onClick={() => setIsOpen(!isOpen)}
        className="flex items-center justify-between w-full p-3 text-left"
        aria-expanded={isOpen}
      >
        <div className="flex items-center gap-2">
          <span className="text-base">{icon}</span>
          <span className="text-xs font-bold uppercase tracking-wider text-primary">
            {title}
          </span>
        </div>
        <span className={`transition-transform ${isOpen ? 'rotate-180' : ''}`}>▼</span>
      </button>
      <AnimatePresence>
        {isOpen && (
          <motion.div
            initial={{ height: 0, opacity: 0 }}
            animate={{ height: 'auto', opacity: 1 }}
            exit={{ height: 0, opacity: 0 }}
            className="overflow-hidden p-3 pb-4"
          >
            {children}
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  )
}

export default function FullScreenMapModal({
  isOpen,
  onClose,
  onConfirm,
  initialPoints = [],
  initialCenter,
  initialZoom,
}) {
  const { t } = useLanguage()
  const modalRef = useRef(null)
  const onCloseRef = useRef(onClose)
  const [points, setPoints] = useState([])
  const [mode, setMode] = useState('draw') // 'draw', 'edit', 'view'
  const [isCompleted, setIsCompleted] = useState(false)
  const [activeLayer, setActiveLayer] = useState('osm')
  const [map, setMap] = useState(null)
  const mapRef = useRef(null)
  const [mapReady, setMapReady] = useState(false)
  const [validationError, setValidationError] = useState(null)
  const [searchError, setSearchError] = useState(null)
  const [tileLayerError, setTileLayerError] = useState(false)
  const [showMeasurements, setShowMeasurements] = useState(true)
  const [showCoordinates, setShowCoordinates] = useState(true)
  const [mapLoadError, setMapLoadError] = useState(null)

  // Reset tile error when layer changes
  useEffect(() => {
    setTileLayerError(false)
    setMapLoadError(null)
  }, [activeLayer])

  // Enforce per-layer zoom limits and adjust zoom if switching to a layer with lower max zoom
  useEffect(() => {
    if (!map) return
    const layerConfig = TILE_LAYERS[activeLayer] || TILE_LAYERS.osm
    const layerMaxZoom = layerConfig.maxNativeZoom ?? layerConfig.maxZoom ?? 19
    const layerMinZoom = layerConfig.minZoom ?? 3
    try {
      map.options.minZoom = layerMinZoom
      map.options.maxZoom = layerMaxZoom
      map.setMinZoom(layerMinZoom)
      map.setMaxZoom(layerMaxZoom)
      const currentZoom = map.getZoom()
      if (currentZoom > layerMaxZoom) {
        map.setZoom(layerMaxZoom, { animate: false })
      }
      map.invalidateSize({ animate: false })
    } catch (e) {
      console.warn('[Map] Failed to apply layer zoom limits:', e)
    }
  }, [map, activeLayer])

  // Hard clamp on zoomend/zoom to prevent overshooting beyond available tiles
  useEffect(() => {
    if (!map) return
    const handleClamp = () => {
      try {
        const layerConfig = TILE_LAYERS[activeLayer] || TILE_LAYERS.osm
        const layerMaxZoom = layerConfig.maxNativeZoom ?? layerConfig.maxZoom ?? 19
        const z = map.getZoom()
        if (z > layerMaxZoom) {
          map.setZoom(layerMaxZoom, { animate: false })
        }
      } catch (e) {
        // ignore
      }
    }
    map.on('zoomend', handleClamp)
    map.on('zoom', handleClamp)
    return () => {
      try {
        map.off('zoomend', handleClamp)
        map.off('zoom', handleClamp)
      } catch (e) {
        // ignore
      }
    }
  }, [map, activeLayer])

  // Sync initial points when opening modal
  useEffect(() => {
    if (isOpen) {
      const sanitized = normalizePoints(initialPoints)
      setPoints(sanitized)
      setIsCompleted(sanitized.length >= 3)
      setMode(sanitized.length >= 3 ? 'edit' : 'draw')
      setValidationError(null)
      setSearchError(null)
      // Reset panel visibility on mobile
      setShowMeasurements(true)
      setShowCoordinates(true)
    }
  }, [isOpen, initialPoints])

  // Map load timeout - show error if map doesn't load within 15 seconds
  useEffect(() => {
    if (isOpen && !mapReady) {
      const timeout = setTimeout(() => {
        if (!mapReady) {
          console.error('[Map] Map failed to load within 15 seconds')
          setMapLoadError('Map failed to load. Please check your internet connection and try again.')
        }
      }, 15000)
      return () => clearTimeout(timeout)
    }
  }, [isOpen, mapReady])

  // CRITICAL: Invalidate map size when modal becomes visible
  useLayoutEffect(() => {
    if (isOpen && map) {
      const invalidate = () => {
        try {
          map.invalidateSize({ animate: false })
        } catch (e) {
          console.warn('[Map] invalidateSize error:', e)
        }
      }
      // Use requestAnimationFrame to wait for modal animation to complete
      const raf1 = requestAnimationFrame(() => {
        const raf2 = requestAnimationFrame(() => {
          invalidate()
        })
        return () => cancelAnimationFrame(raf2)
      })
      const t1 = setTimeout(invalidate, 150)
      const t2 = setTimeout(invalidate, 300)
      return () => {
        cancelAnimationFrame(raf1)
        clearTimeout(t1)
        clearTimeout(t2)
      }
    }
  }, [isOpen, map])

  // Also invalidate on map ready
  useEffect(() => {
    if (mapReady && map) {
      try {
        map.invalidateSize({ animate: false })
      } catch (e) {
        console.warn('[Map] invalidateSize error:', e)
      }
    }
  }, [mapReady, map])

  // Real-time calculation of polygon measurements whenever points change
  const measurements = useMemo(() => {
    return getPolygonMeasurements(points)
  }, [points])

  // Handle map click: validates and avoids duplicate points
  const handleMapClick = useCallback((lat, lng) => {
    if (typeof lat !== 'number' || typeof lng !== 'number' || isNaN(lat) || isNaN(lng)) return
    if (lat < -90 || lat > 90 || lng < -180 || lng > 180) return

    const newPt = {
      lat: Number(lat.toFixed(6)),
      lng: Number(lng.toFixed(6)),
    }

    setValidationError(null)

    setPoints((prev) => {
      // Prevent duplicate coordinates clicked close together (< ~2 meters)
      const isDuplicate = prev.some((p) => {
        const dLat = Math.abs(p.lat - newPt.lat)
        const dLng = Math.abs(p.lng - newPt.lng)
        return dLat < 0.00002 && dLng < 0.00002
      })
      if (isDuplicate) return prev

      return [...prev, newPt]
    })
  }, [])

  // Undo button: removes the last placed vertex
  const handleUndo = useCallback(() => {
    setValidationError(null)
    setPoints((prev) => {
      if (prev.length === 0) return prev
      const next = prev.slice(0, -1)
      if (next.length < 3) {
        setIsCompleted(false)
      }
      return next
    })
  }, [])

  // Clear button: resets all vertices and boundary status
  const handleClear = useCallback(() => {
    setPoints([])
    setIsCompleted(false)
    setMode('draw')
    setValidationError(null)
  }, [])

  // Complete button: marks boundary complete and centers/fits view
  const handleComplete = useCallback(() => {
    const val = validatePolygon(points)
    if (!val.isValid) {
      setValidationError(val.error)
      return
    }

    setValidationError(null)
    setIsCompleted(true)
    setMode('view')

    if (map && points.length >= 3) {
      try {
        const bounds = L.latLngBounds(points.map((p) => [p.lat, p.lng]))
        map.fitBounds(bounds, { padding: [50, 50], animate: true })
      } catch (e) {
        console.warn('fitBounds error:', e)
      }
    }
  }, [points, map])

  // Remove individual vertex by index (from CoordinatesPanel)
  const handleRemovePoint = useCallback((index) => {
    setValidationError(null)
    setPoints((prev) => {
      const next = prev.filter((_, i) => i !== index)
      if (next.length < 3) {
        setIsCompleted(false)
      }
      return next
    })
  }, [])

  // Update vertex position on drag end (in edit mode)
  const handleVertexDrag = useCallback((index, lat, lng) => {
    setValidationError(null)
    setPoints((prev) => {
      const next = [...prev]
      next[index] = {
        lat: Number(lat.toFixed(6)),
        lng: Number(lng.toFixed(6)),
      }
      return next
    })
  }, [])

  // Focus map on a specific coordinate
  const handleFocusPoint = useCallback((point) => {
    if (map && point) {
      map.panTo([point.lat, point.lng], { animate: true, duration: 0.8 })
    }
  }, [map])

  // Confirm boundary: validates polygon, bundles full measurement data and coordinates
  const handleConfirm = useCallback(() => {
    const val = validatePolygon(points)
    if (!val.isValid) {
      setValidationError(val.error)
      return
    }

    const m = getPolygonMeasurements(points)
    const coordinates = pointsToCoordinates(points)

    onConfirm?.({
      points, // array of { lat, lng }
      coordinates, // array of [lat, lng] for backend
      center: m.center,
      area_square_meters: m.area.sq_m,
      area_acres: m.area.acres,
      area_hectares: m.area.hectares,
      perimeter_meters: m.perimeter.meters,
    })

    onClose()
  }, [points, onConfirm, onClose])

  // Geocoding location search
  const handleSearch = useCallback(async (query) => {
    if (!query.trim()) return
    setSearchError(null)
    try {
      const res = await fetch(
        `https://nominatim.openstreetmap.org/search?format=json&q=${encodeURIComponent(query)}&limit=1`
      )
      const data = await res.json()
      if (data && data[0]) {
        const lat = parseFloat(data[0].lat)
        const lng = parseFloat(data[0].lon)
        if (map) {
          map.flyTo([lat, lng], 15, { animate: true, duration: 1.2 })
        }
      } else {
        setSearchError('Location not found. Try entering a nearby town or district.')
      }
    } catch (e) {
      console.error('Geocoding error:', e)
      setSearchError('Failed to search location. Please check your internet connection.')
    }
  }, [map])

  const canConfirm = points.length >= 3
  const canComplete = points.length >= 3

  useEffect(() => {
    onCloseRef.current = onClose
  }, [onClose])

  useEffect(() => {
    if (!isOpen) return
    const previousFocus = document.activeElement
    modalRef.current?.focus()

    const handleKeyDown = (event) => {
      if (event.key === 'Escape') {
        event.preventDefault()
        onCloseRef.current?.()
        return
      }
      if (event.key !== 'Tab') return
      const focusable = modalRef.current?.querySelectorAll(
        'button:not([disabled]), [href], input:not([disabled]), select:not([disabled]), textarea:not([disabled]), [tabindex]:not([tabindex="-1"])'
      )
      if (!focusable?.length) return
      const first = focusable[0]
      const last = focusable[focusable.length - 1]
      if (event.shiftKey && (document.activeElement === first || document.activeElement === modalRef.current)) {
        event.preventDefault()
        last.focus()
      } else if (!event.shiftKey && document.activeElement === last) {
        event.preventDefault()
        first.focus()
      }
    }

    document.addEventListener('keydown', handleKeyDown)
    return () => {
      document.removeEventListener('keydown', handleKeyDown)
      if (previousFocus instanceof HTMLElement) {
        try {
          previousFocus.focus()
        } catch (e) {
          // Ignore focus errors
        }
      }
    }
  }, [isOpen])

  // Cleanup map instance on unmount
  useEffect(() => {
    return () => {
      if (mapRef.current) {
        try {
          mapRef.current.remove()
        } catch (e) {
          console.warn('[Map] Error removing map:', e)
        }
        mapRef.current = null
      }
    }
  }, [])

  // When not open, render nothing - the parent keeps this component mounted
  // but we use a wrapper with display: none in the parent
  if (!isOpen) {
    return null
  }

  return (
    <motion.div
      ref={modalRef}
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0 }}
      className="fixed inset-0 z-50 flex flex-col bg-olive-950 text-white select-none"
      role="dialog"
      aria-modal="true"
      aria-label={t('farmMap.title') || 'Farm boundary map'}
      tabIndex={-1}
    >
      {/* Top Controls Toolbar */}
      <MeasurementToolbar
        mode={mode}
        setMode={setMode}
        pointCount={points.length}
        onUndo={handleUndo}
        onClear={handleClear}
        onComplete={handleComplete}
        onConfirm={handleConfirm}
        onClose={onClose}
        canConfirm={canConfirm}
        canComplete={canComplete}
        activeLayer={activeLayer}
        setActiveLayer={setActiveLayer}
        isCompleted={isCompleted}
      />

      {/* Validation or Guidance Banner */}
      {validationError ? (
        <div className="bg-rose-500/20 border-b border-rose-500/30 px-4 py-2 text-xs flex items-center justify-between text-rose-300">
          <span className="font-semibold">⚠️ {validationError}</span>
          <button
            type="button"
            onClick={() => setValidationError(null)}
            className="text-rose-300/80 hover:text-white"
          >
            ✕
          </button>
        </div>
      ) : (
        <div className="bg-olive-900/90 border-b border-white/5 px-4 py-2 text-xs flex items-center justify-between">
          <div className="flex items-center gap-2">
            <span
              className={`w-2 h-2 rounded-full ${
                mode === 'draw'
                  ? 'bg-emerald-400 animate-pulse'
                  : mode === 'edit'
                  ? 'bg-sky-400'
                  : 'bg-amber-400'
              }`}
            />
            <span className="text-muted/90 font-medium">
              {points.length === 0
                ? '📍 Click anywhere on the map to start placing farm boundary points.'
                : points.length < 3
                ? `📍 Place at least ${3 - points.length} more point(s) to compute accurate area.`
                : mode === 'edit'
                ? `✋ Drag any vertex marker to adjust the boundary. Measurements update automatically.`
                : isCompleted
                ? `✓ Boundary complete (${points.length} points). Click "Confirm Boundary" to apply.`
                : `📐 ${points.length} points placed. Click "Complete" to close boundary or "Edit" to adjust.`}
            </span>
          </div>

          <div className="text-[11px] text-muted/60 font-mono hidden md:block">
            {mode === 'draw'
              ? 'Mode: Drawing (Click adds points)'
              : mode === 'edit'
              ? 'Mode: Editing (Drag vertices)'
              : 'Mode: Viewing'}
          </div>
        </div>
      )}

      {/* Main Content Area - Responsive Layout */}
      <div className="flex-1 flex min-h-0 relative">
        {/* Map Container - takes remaining space */}
<div className="relative w-full lg:w-2/3 flex-1 min-w-0">
            {mapLoadError && (
              <div className="absolute inset-0 flex items-center justify-center bg-olive-950/90 backdrop-blur-sm z-30 p-4">
                <div className="text-center max-w-md">
                  <div className="text-4xl mb-3">⚠️</div>
                  <h3 className="text-lg font-bold text-rose-400 mb-2">
                    {t('farmMap.mapLoadError') || 'Failed to load map'}
                  </h3>
                  <p className="text-sm text-muted/70 mb-4">{mapLoadError}</p>
                  <button
                    type="button"
                    onClick={() => {
                      setMapLoadError(null)
                      setMapReady(false)
                    }}
                    className="btn-primary text-sm"
                  >
                    {t('common.tryAgain') || 'Try Again'}
                  </button>
                </div>
              </div>
            )}
            {!mapReady && !mapLoadError && (
              <div className="absolute inset-0 flex items-center justify-center bg-olive-950/80 backdrop-blur-sm z-20">
                <LoadingSpinner message={t('farmProfile.loadingMap') || 'Loading map...'} size="lg" />
              </div>
            )}

            <MapContainer
            center={initialCenter || DEFAULT_CENTER}
            zoom={Math.min(initialZoom || DEFAULT_ZOOM, (TILE_LAYERS[activeLayer] || TILE_LAYERS.osm).maxNativeZoom || (TILE_LAYERS[activeLayer] || TILE_LAYERS.osm).maxZoom || 19)}
            minZoom={(TILE_LAYERS[activeLayer] || TILE_LAYERS.osm).minZoom || 3}
            maxZoom={(TILE_LAYERS[activeLayer] || TILE_LAYERS.osm).maxNativeZoom || (TILE_LAYERS[activeLayer] || TILE_LAYERS.osm).maxZoom || 19}
            zoomControl={true}
            scrollWheelZoom={true}
            doubleClickZoom={(TILE_LAYERS[activeLayer] || TILE_LAYERS.osm).maxNativeZoom <= ((TILE_LAYERS[activeLayer] || TILE_LAYERS.osm).maxZoom || 19) ? true : false}
            touchZoom={true}
            dragging={true}
            zoomSnap={1}
            zoomDelta={1}
            wheelPxPerZoomLevel={40}
            maxBoundsViscosity={1.0}
            whenReady={(mapEvent) => {
              console.log('[Map] MapContainer ready', mapEvent.target.getCenter())
              setMap(mapEvent.target)
              setMapReady(true)
            }}
            className="map-container w-full h-full"
            style={{ height: '100%', width: '100%', minHeight: '400px' }}
            attributionControl={false}
          >
            {!tileLayerError ? (
              <CustomTileLayer
                activeLayer={activeLayer}
                onTileError={() => {
                  if (activeLayer === 'osm') {
                    setTileLayerError(true)
                  }
                }}
              />
            ) : (
              <TileLayer
                url={TILE_LAYERS.osm.url}
                attribution={TILE_LAYERS.osm.attr}
                maxZoom={TILE_LAYERS.osm.maxNativeZoom || TILE_LAYERS.osm.maxZoom}
                maxNativeZoom={TILE_LAYERS.osm.maxNativeZoom || TILE_LAYERS.osm.maxZoom}
                minZoom={TILE_LAYERS.osm.minZoom || 3}
                subdomains={TILE_LAYERS.osm.subdomains}
                keepBuffer={2}
                updateWhenIdle={true}
                updateWhenZooming={true}
                noWrap={false}
              />
            )}

            {tileLayerError && activeLayer === 'osm' && (
              <TileLayerFallback
                onRetry={() => setTileLayerError(false)}
                activeLayer={activeLayer}
                t={t}
              />
            )}

            <MapResizer mapRef={mapRef} />
            <MapCursorHandler mode={mode} />
            <MapEventsHandler mode={mode} onMapClick={handleMapClick} />

            {/* FeatureGroup containing drawn polygon, lines, and vertex markers */}
            <FeatureGroup>
              {/* Closed Polygon when 3 or more points exist */}
              {points.length >= 3 && (
                <Polygon
                  positions={points.map((p) => [p.lat, p.lng])}
                  pathOptions={{
                    color: '#22c55e',
                    weight: 3,
                    fillColor: '#22c55e',
                    fillOpacity: isCompleted ? 0.3 : 0.18,
                  }}
                />
              )}

              {/* Connecting dashed line when only 2 points exist */}
              {points.length === 2 && (
                <Polyline
                  positions={points.map((p) => [p.lat, p.lng])}
                  pathOptions={{
                    color: '#22c55e',
                    weight: 3,
                    dashArray: '6, 6',
                  }}
                />
              )}

              {/* Visible Vertex Markers (Draggable in edit mode) */}
              {points.map((p, i) => (
                <Marker
                  key={`vertex-${i}-${p.lat}-${p.lng}`}
                  position={[p.lat, p.lng]}
                  icon={createVertexIcon(
                    i,
                    points.length,
                    i === 0,
                    i === points.length - 1,
                    mode === 'edit'
                  )}
                  draggable={mode === 'edit'}
                  eventHandlers={{
                    dragend: (e) => {
                      const pos = e.target.getLatLng()
                      handleVertexDrag(i, pos.lat, pos.lng)
                    },
                  }}
                >
                  <Tooltip direction="top" offset={[0, -12]}>
                    <span className="font-mono text-xs">
                      #{i + 1}: {p.lat.toFixed(6)}, {p.lng.toFixed(6)}
                      {mode === 'edit' && ' (Drag to move)'}
                    </span>
                  </Tooltip>
                </Marker>
              ))}
            </FeatureGroup>
          </MapContainer>
        </div>

        {/* Side Panel (Desktop) / Collapsible Panels (Mobile) */}
        <aside className="hidden lg:block lg:w-1/3 border-l border-white/5 bg-olive-950/95 backdrop-blur-xl flex flex-col overflow-y-auto">
          <div className="p-3 border-b border-white/5">
            <h3 className="text-xs font-bold uppercase tracking-wider text-primary flex items-center gap-1.5">
              <span>📊</span>
              <span>{t('farmMap.measurements') || 'Measurements'}</span>
            </h3>
          </div>
          <div className="flex-1 p-3 overflow-y-auto">
            <MeasurementPanel measurements={measurements} pointCount={points.length} />
          </div>

          <div className="p-3 border-t border-white/5 border-b border-white/5">
            <h3 className="text-xs font-bold uppercase tracking-wider text-primary flex items-center gap-1.5">
              <span>📍</span>
              <span>{t('farmMap.coordinates') || 'Boundary Points'}</span>
            </h3>
          </div>
          <div className="flex-1 p-3 overflow-y-auto max-h-64">
            <CoordinatesPanel
              points={points}
              onRemovePoint={handleRemovePoint}
              onFocusPoint={handleFocusPoint}
            />
          </div>
        </aside>
      </div>

      {/* Mobile Collapsible Panels */}
      <div className="lg:hidden border-t border-white/5">
        <CollapsiblePanel
          title={t('farmMap.measurements') || 'Measurements'}
          icon="📊"
          defaultOpen={true}
        >
          <MeasurementPanel measurements={measurements} pointCount={points.length} />
        </CollapsiblePanel>

        <CollapsiblePanel
          title={t('farmMap.coordinates') || 'Boundary Points'}
          icon="📍"
          defaultOpen={true}
        >
          <CoordinatesPanel
            points={points}
            onRemovePoint={handleRemovePoint}
            onFocusPoint={handleFocusPoint}
          />
        </CollapsiblePanel>
      </div>

      {/* Bottom Search Bar */}
      <div className="p-3 bg-olive-950/95 backdrop-blur-xl border-t border-white/5">
        {searchError && (
          <div className="mb-2 text-xs text-rose-400 font-medium">⚠️ {searchError}</div>
        )}
        <MapSearch
          onSearch={handleSearch}
          placeholder={
            t('farmProfile.searchPlaceholder') || 'Search village, district, or landmark...'
          }
        />
      </div>
    </motion.div>
  )
}