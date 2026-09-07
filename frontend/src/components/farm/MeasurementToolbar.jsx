import { motion } from 'framer-motion'
import { useLanguage } from '../../context/LanguageContext'

const MAP_LAYERS = [
  { id: 'osm', label: 'Roadmap', icon: '🗺️' },
  { id: 'satellite', label: 'Satellite', icon: '🛰️' },
  { id: 'hybrid', label: 'Hybrid', icon: '🗺️🛰️' },
  { id: 'terrain', label: 'Terrain', icon: '🏔️' },
]

export default function MeasurementToolbar({
  mode,
  setMode,
  pointCount,
  onUndo,
  onReset,
  onConfirm,
  canConfirm,
  activeLayer,
  setActiveLayer,
}) {
  const { t } = useLanguage()

  return (
    <div className="glass-card p-3 flex flex-wrap items-center gap-2">
      <div className="flex items-center gap-1 bg-white/5 rounded-lg p-1 mr-4">
        {MAP_LAYERS.map(layer => (
          <button
            key={layer.id}
            onClick={() => setActiveLayer(layer.id)}
            className={`px-3 py-1.5 rounded text-[10px] font-medium transition-all ${
              activeLayer === layer.id
                ? 'bg-green-600/30 text-green-300'
                : 'text-muted/70 hover:text-primary'
            }`}
            title={layer.label}
          >
            {layer.icon}
          </button>
        ))}
      </div>

      <div className="flex items-center gap-2 mr-4">
        <span className="text-[10px] text-muted/60">{t('farmMap.mode')}: </span>
        <select
          value={mode}
          onChange={(e) => setMode(e.target.value)}
          className="input-field text-xs py-1 px-2 w-auto"
        >
          <option value="draw">{t('farmMap.drawMode')}</option>
          <option value="edit">{t('farmMap.editMode')}</option>
          <option value="view">{t('farmMap.viewMode')}</option>
        </select>
      </div>

      <div className="flex items-center gap-1 border-l border-white/10 pl-4 mr-4">
        <motion.button
          onClick={onUndo}
          disabled={pointCount === 0}
          whileTap={{ scale: 0.95 }}
          className="px-3 py-1.5 rounded-lg text-[10px] font-semibold text-muted/80 bg-white/5 hover:bg-white/10 disabled:opacity-30 transition-colors"
          title={t('farmMap.undo')}
        >
          ↶ {t('farmMap.undo')}
        </motion.button>
        <motion.button
          onClick={onReset}
          disabled={pointCount === 0}
          whileTap={{ scale: 0.95 }}
          className="px-3 py-1.5 rounded-lg text-[10px] font-semibold text-terracotta-400 bg-terracotta-500/10 hover:bg-terracotta-500/20 disabled:opacity-30 transition-colors"
          title={t('farmMap.reset')}
        >
          {t('farmMap.reset')}
        </motion.button>
      </div>

      <div className="flex-1" />

      <motion.button
        onClick={onConfirm}
        disabled={!canConfirm}
        whileHover={{ scale: 1.02 }}
        whileTap={{ scale: 0.98 }}
        className="btn-primary whitespace-nowrap"
      >
        ✓ {t('farmMap.confirmBoundary')}
      </motion.button>
    </div>
  )
}