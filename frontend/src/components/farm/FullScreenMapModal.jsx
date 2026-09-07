import { useEffect, useRef, useState, useCallback } from 'react'
import { motion, AnimatePresence } from 'framer-motion'
import { MapContainer, TileLayer, Polygon, Marker, useMapEvents } from 'react-leaflet'
import 'leaflet/dist/leaflet.css'
import '@geoman-io/leaflet-geoman-free/dist/leaflet-geoman.css'
import L from 'leaflet'
import '@geoman-io/leaflet-geoman-free'
import { useLanguage } from '../../context/LanguageContext'
import MeasurementToolbar from './MeasurementToolbar'
import MeasurementPanel from './MeasurementPanel'
import CoordinatesPanel from './CoordinatesPanel'
import LoadingSpinner from '../common/LoadingSpinner'

delete L.Icon.Default.prototype._getIconUrl
L.Icon.Default.mergeOptions({
  iconRetinaUrl: 'https://unpkg.com/leaflet@1.9.4/dist/images/marker-icon-2x.png',
  iconUrl: 'https://unpkg.com/leaflet@1.9.4/dist/images/marker-icon.png',
  shadowUrl: 'https://unpkg.com/leaflet@1.9.4/dist/images/marker-shadow.png',
})

const TILE_LAYERS = {
  osm: { url: 'https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png', attr: '© OpenStreetMap', maxZoom: 19 },
  satellite: { url: 'https://server.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer/tile/{z}/{y}/{x}', attr: '© Esri', maxZoom: 19 },
  hybrid: { url: 'https://{s}.google.com/vt/lyrs=y&x={x}&y={y}&z={z}', attr: '© Google', maxZoom: 20, subdomains: ['mt0', 'mt1', 'mt2', 'mt3'] },
  terrain: { url: 'https://{s}.tile.opentopomap.org/{z}/{x}/{y}.png', attr: '© OpenTopoMap', maxZoom: 17 },
}

const DEFAULT_CENTER = [11.0, 78.0]
const DEFAULT_ZOOM = 7

function MapEventsHandler({ points, mode, onMapClick, onVertexEdit, mapRef }) {
  useMapEvents({
    click: (e) => {
      if (mode === 'draw') onMapClick(e.latlng.lat, e.latlng.lng)
    },
    pm: {
      dragend: (e) => {
        if (mode === 'edit' && e.layer._latlngs) {
          const coords = e.layer._latlngs[0].map(ll => ({ lat: ll.lat, lng: ll.lng }))
          onVertexEdit(coords)
        }
      },
      vertexadded: (e) => {
        if (e.layer._latlngs) {
          const coords = e.layer._latlngs[0].map(ll => ({ lat: ll.lat, lng: ll.lng }))
          onVertexEdit(coords)
        }
      },
      vertexremoved: (e) => {
        if (e.layer._latlngs) {
          const coords = e.layer._latlngs[0].map(ll => ({ lat: ll.lat, lng: ll.lng }))
          onVertexEdit(coords)
        }
      },
    },
  })
  return null
}

function MapSearch({ onSearch, placeholder }) {
  const [query, setQuery] = useState('')
  const { t } = useLanguage()
  const handleSubmit = (e) => { e.preventDefault(); onSearch(query) }
  return (
    <form onSubmit={handleSubmit} className="flex gap-2">
      <input
        type="text"
        value={query}
        onChange={(e) => setQuery(e.target.value)}
        placeholder={placeholder}
        className="flex-1 input-field text-sm"
      />
      <button type="submit" className="btn-primary whitespace-nowrap">{t('common.search')}</button>
    </form>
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
  const [points, setPoints] = useState(initialPoints)
  const [mode, setMode] = useState('draw')
  const [activeLayer, setActiveLayer] = useState('osm')
  const [map, setMap] = useState(null)
  const [mapReady, setMapReady] = useState(false)

  useEffect(() => {
    if (!map || !mapReady) return
    if (map.pm) return
    map.pm.addControls({
      position: 'topleft',
      drawMarker: false,
      drawPolyline: false,
      drawCircle: false,
      drawCircleMarker: false,
      drawRectangle: false,
      editMode: true,
      removalMode: true,
      cutPolygon: false,
      dragMode: true,
      rotateMode: false,
      snappable: true,
      snapDistance: 20,
      cursorMarker: true,
      oneBlock: false,
    })
    map.pm.setMode('drawPolygon')
    map.pm.setGlobalOptions({ snappable: true })
  }, [map, mapReady])

  useEffect(() => {
    if (!map || !map.pm || points.length === 0) return
    const existingLayer = map.pm.getGeomanDrawLayers().find(l => l._pmTempLayer)
    if (!existingLayer) {
      const polygon = L.polygon(points.map(p => [p.lat, p.lng]), { color: '#22c55e', weight: 2, fillOpacity: 0.15 })
      polygon.pm.enable({ snappable: true })
      polygon.addTo(map)
    }
  }, [points, map])

  const handleMapClick = useCallback((lat, lng) => {
    setPoints(prev => [...prev, { lat, lng }])
  }, [])

  const handleVertexEdit = useCallback((coords) => {
    setPoints(coords)
  }, [])

  const handleUndo = useCallback(() => {
    setPoints(prev => prev.slice(0, -1))
  }, [])

  const handleReset = useCallback(() => {
    setPoints([])
    if (map && map.pm) {
      map.pm.getGeomanDrawLayers().forEach(l => map.removeLayer(l))
    }
  }, [map])

  const handleConfirm = useCallback(() => {
    if (points.length < 3) return
    const coords = points.map(p => [p.lat, p.lng])
    onConfirm?.(coords, points)
    onClose()
  }, [points, onConfirm, onClose])

  const handleSearch = useCallback(async (query) => {
    if (!query.trim()) return
    try {
      const res = await fetch(`https://nominatim.openstreetmap.org/search?format=json&q=${encodeURIComponent(query)}&limit=1`)
      const data = await res.json()
      if (data[0]) {
        const lat = parseFloat(data[0].lat)
        const lng = parseFloat(data[0].lon)
        if (map) map.flyTo([lat, lng], 15, { animate: true, duration: 1 })
      }
    } catch (e) {
      console.error('Geocoding error:', e)
    }
  }, [map])

  const canConfirm = points.length >= 3

  if (!isOpen) return null

  return (
    <AnimatePresence>
      <motion.div
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        exit={{ opacity: 0 }}
        className="fixed inset-0 z-50 flex flex-col"
        role="dialog"
        aria-modal="true"
        aria-labelledby="map-modal-title"
      >
        <MeasurementToolbar
          mode={mode}
          setMode={setMode}
          pointCount={points.length}
          onUndo={handleUndo}
          onReset={handleReset}
          onConfirm={handleConfirm}
          canConfirm={canConfirm}
          activeLayer={activeLayer}
          setActiveLayer={setActiveLayer}
        />

        <div className="flex-1 relative min-h-0">
          {!mapReady && (
            <div className="absolute inset-0 flex items-center justify-center bg-olive-950 z-10">
              <LoadingSpinner message={t('farmMap.loadingMap')} size="lg" />
            </div>
          )}
          <MapContainer
            ref={setMap}
            center={initialCenter || DEFAULT_CENTER}
            zoom={initialZoom || DEFAULT_ZOOM}
            zoomControl={false}
            scrollWheelZoom={true}
            whenCreated={() => setMapReady(true)}
            className="w-full h-full"
          >
            <TileLayer
              url={TILE_LAYERS[activeLayer].url}
              attribution={TILE_LAYERS[activeLayer].attr}
              maxZoom={TILE_LAYERS[activeLayer].maxZoom}
              subdomains={TILE_LAYERS[activeLayer].subdomains}
            />
            {points.length > 0 && (
              <Polygon
                positions={points.map(p => [p.lat, p.lng])}
                pathOptions={{
                  color: '#22c55e',
                  weight: 2,
                  fillColor: '#22c55e',
                  fillOpacity: 0.15,
                }}
              />
            )}
            {points.map((p, i) => (
              <Marker key={i} position={[p.lat, p.lng]}>
                <L.DivIcon
                  className="vertex-marker"
                  html={`<div class="w-5 h-5 bg-green-500 border-2 border-white rounded-full shadow-lg ${i === points.length - 1 ? 'ring-2 ring-gold-400' : ''}"></div>`}
                  iconSize={[20, 20]}
                  iconAnchor={[10, 10]}
                />
              </Marker>
            ))}
            <MapEventsHandler
              points={points}
              mode={mode}
              onMapClick={handleMapClick}
              onVertexEdit={handleVertexEdit}
              mapRef={map}
            />
          </MapContainer>
        </div>

        <div className="flex flex-col lg:flex-row gap-3 p-3 bg-olive-950/95 backdrop-blur-xl border-t border-white/5">
          <MeasurementPanel metrics={{}} pointCount={points.length} />
          <CoordinatesPanel points={points} onRemovePoint={handleUndo} />
        </div>

        <div className="p-3 bg-olive-950/95 backdrop-blur-xl border-t border-white/5">
          <MapSearch onSearch={handleSearch} placeholder={t('farmMap.searchPlaceholder')} />
        </div>
      </motion.div>
    </AnimatePresence>
  )
}