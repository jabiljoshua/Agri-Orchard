import { motion } from 'framer-motion'
import { useLanguage } from '../../context/LanguageContext'

const MAP_LAYERS = [
  { id: 'osm', label: 'Roadmap', icon: '🗺️' },
  { id: 'satellite', label: 'Satellite', icon: '🛰️' },
  { id: 'hybrid', label: 'Hybrid', icon: '🗺️🛰️' },
  { id: 'terrain', label: 'Terrain', icon: '🏔️' },
]

export default function MeasurementToolbar({
  mode = 'draw',
  setMode,
  pointCount = 0,
  onUndo,
  onClear,
  onComplete,
  onConfirm,
  onClose,
  canConfirm = false,
  canComplete = false,
  activeLayer = 'osm',
  setActiveLayer,
  isCompleted = false,
}) {
  const { t } = useLanguage()

  return (
    <div className="glass-card p-3 flex flex-wrap items-center justify-between gap-3 border-b border-white/10 select-none">
      {/* Left: Map Layer Switcher */}
      <div className="flex items-center gap-1.5 bg-white/5 rounded-lg p-1">
        {MAP_LAYERS.map((layer) => (
          <button
            key={layer.id}
            type="button"
            onClick={() => setActiveLayer(layer.id)}
            className={`px-2.5 py-1 rounded text-[11px] font-medium transition-all flex items-center gap-1 ${
              activeLayer === layer.id
                ? 'bg-emerald-600/40 text-emerald-300 shadow-sm border border-emerald-500/40'
                : 'text-muted/70 hover:text-primary hover:bg-white/5'
            }`}
            title={`Switch to ${layer.label}`}
          >
            <span>{layer.icon}</span>
            <span className="hidden sm:inline">{layer.label}</span>
          </button>
        ))}
      </div>

      {/* Middle: Action Buttons (Draw, Edit, Undo, Clear, Complete) */}
      <div className="flex items-center flex-wrap gap-1.5">
        {/* Draw Mode Button */}
        <motion.button
          type="button"
          onClick={() => setMode('draw')}
          whileTap={{ scale: 0.95 }}
          className={`px-3 py-1.5 rounded-lg text-xs font-semibold flex items-center gap-1.5 transition-all ${
            mode === 'draw'
              ? 'bg-emerald-500 text-white shadow-md shadow-emerald-900/40 ring-1 ring-white/30'
              : 'text-muted/80 bg-white/5 hover:bg-white/10 hover:text-white'
          }`}
          title="Click on the map to add boundary points"
        >
          <span>✏️</span>
          <span>Draw</span>
          {mode === 'draw' && (
            <span className="w-1.5 h-1.5 rounded-full bg-white animate-pulse" />
          )}
        </motion.button>

        {/* Edit / Drag Mode Button */}
        <motion.button
          type="button"
          onClick={() => setMode('edit')}
          disabled={pointCount === 0}
          whileTap={{ scale: 0.95 }}
          className={`px-3 py-1.5 rounded-lg text-xs font-semibold flex items-center gap-1.5 transition-all ${
            mode === 'edit'
              ? 'bg-sky-500 text-white shadow-md shadow-sky-900/40 ring-1 ring-white/30'
              : 'text-muted/80 bg-white/5 hover:bg-white/10 hover:text-white disabled:opacity-30 disabled:pointer-events-none'
          }`}
          title="Drag vertices on the map to adjust boundaries"
        >
          <span>✋</span>
          <span>Edit / Drag</span>
          {mode === 'edit' && (
            <span className="w-1.5 h-1.5 rounded-full bg-white animate-pulse" />
          )}
        </motion.button>

        {/* Undo Button */}
        <motion.button
          type="button"
          onClick={onUndo}
          disabled={pointCount === 0}
          whileTap={{ scale: 0.95 }}
          className="px-3 py-1.5 rounded-lg text-xs font-semibold text-muted/80 bg-white/5 hover:bg-white/10 disabled:opacity-30 disabled:pointer-events-none transition-colors flex items-center gap-1"
          title="Remove last placed point"
        >
          <span>↶</span>
          <span>Undo</span>
        </motion.button>

        {/* Clear Button */}
        <motion.button
          type="button"
          onClick={onClear}
          disabled={pointCount === 0}
          whileTap={{ scale: 0.95 }}
          className="px-3 py-1.5 rounded-lg text-xs font-semibold text-rose-400 bg-rose-500/10 hover:bg-rose-500/20 disabled:opacity-30 disabled:pointer-events-none transition-colors flex items-center gap-1"
          title="Clear all points"
        >
          <span>🗑️</span>
          <span>Clear</span>
        </motion.button>

        {/* Complete Button */}
        <motion.button
          type="button"
          onClick={onComplete}
          disabled={!canComplete}
          whileTap={{ scale: 0.95 }}
          className={`px-3 py-1.5 rounded-lg text-xs font-semibold transition-all flex items-center gap-1 ${
            isCompleted
              ? 'bg-amber-500/20 text-amber-300 border border-amber-500/40'
              : canComplete
              ? 'bg-amber-500 text-white shadow-md shadow-amber-900/40 hover:bg-amber-400'
              : 'text-muted/40 bg-white/5 opacity-40 cursor-not-allowed'
          }`}
          title={
            pointCount < 3
              ? 'Add at least 3 points to complete boundary'
              : 'Finalize and close polygon boundary'
          }
        >
          <span>📐</span>
          <span>{isCompleted ? '✓ Completed' : 'Complete'}</span>
        </motion.button>

        {/* Points counter badge */}
        <span className="badge text-[11px] font-mono bg-white/10 px-2 py-1 rounded-md text-primary ml-1">
          {pointCount} {pointCount === 1 ? 'pt' : 'pts'}
        </span>
      </div>

      {/* Right: Confirmation and Close */}
      <div className="flex items-center gap-2">
        <motion.button
          type="button"
          onClick={onConfirm}
          disabled={!canConfirm}
          whileHover={{ scale: canConfirm ? 1.02 : 1 }}
          whileTap={{ scale: canConfirm ? 0.98 : 1 }}
          className="btn-primary text-xs py-1.5 px-3.5 whitespace-nowrap disabled:opacity-40 disabled:cursor-not-allowed"
          title={canConfirm ? 'Apply boundary to farm profile' : 'Need at least 3 points to confirm'}
        >
          ✓ Confirm Boundary
        </motion.button>

        <button
          type="button"
          onClick={onClose}
          className="p-1.5 text-muted/70 hover:text-white hover:bg-white/10 rounded-lg transition-colors text-sm"
          title="Close map"
          aria-label="Close map"
        >
          ✕
        </button>
      </div>
    </div>
  )
}