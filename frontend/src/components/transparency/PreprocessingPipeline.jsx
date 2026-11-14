import { useState } from 'react'
import { motion } from 'framer-motion'
import { useLanguage } from '../../context/LanguageContext'
import { DataSourceBadge } from '../common/InfoBanner'
import PreprocessingStageCard from './PreprocessingStageCard'
import SensorQualityStatus from './SensorQualityStatus'
import QualityWarningBanner from '../common/QualityWarningBanner'

const STAGE_ORDER = [
  'raw_ingestion',
  'validation',
  'missing_value_handling',
  'outlier_detection',
  'feature_preparation',
  'model_input',
  'recommendation_output'
]

const STAGE_CONFIG = {
  raw_ingestion: { icon: '📥', color: 'sky', shortLabel: 'Ingestion' },
  validation: { icon: '✅', color: 'green', shortLabel: 'Validation' },
  missing_value_handling: { icon: '🔧', color: 'amber', shortLabel: 'Missing Values' },
  outlier_detection: { icon: '⚠️', color: 'orange', shortLabel: 'Outliers' },
  feature_preparation: { icon: '⚙️', color: 'emerald', shortLabel: 'Features' },
  model_input: { icon: '🤖', color: 'gold', shortLabel: 'Model Input' },
  recommendation_output: { icon: '🎯', color: 'terracotta', shortLabel: 'Output' }
}

const COLOR_CLASSES = {
  sky: { bg: 'bg-sky-500/20', border: 'border-sky-500/40', text: 'text-sky-300', ring: 'ring-sky-500/40' },
  green: { bg: 'bg-green-500/20', border: 'border-green-500/40', text: 'text-green-300', ring: 'ring-green-500/40' },
  amber: { bg: 'bg-amber-500/20', border: 'border-amber-500/40', text: 'text-amber-300', ring: 'ring-amber-500/40' },
  orange: { bg: 'bg-orange-500/20', border: 'border-orange-500/40', text: 'text-orange-300', ring: 'ring-orange-500/40' },
  emerald: { bg: 'bg-emerald-500/20', border: 'border-emerald-500/40', text: 'text-emerald-300', ring: 'ring-emerald-500/40' },
  gold: { bg: 'bg-gold-500/20', border: 'border-gold-500/40', text: 'text-gold-300', ring: 'ring-gold-500/40' },
  terracotta: { bg: 'bg-rose-500/20', border: 'border-rose-500/40', text: 'text-rose-300', ring: 'ring-rose-500/40' },
}

function getStatusBadge(status, t) {
  const labels = {
    implemented: t('research.preprocessing.status.implemented') || 'Implemented',
    planned: t('research.preprocessing.status.planned') || 'Planned',
    demo: t('research.preprocessing.status.demo') || 'Demo'
  }
  const styles = {
    implemented: 'bg-green-500/20 text-green-300 border-green-500/30',
    planned: 'bg-sky-500/20 text-sky-300 border-sky-500/30',
    demo: 'bg-amber-500/20 text-amber-300 border-amber-500/30'
  }
  return (
    <span className={`px-2 py-0.5 rounded-full text-[10px] font-bold font-mono border ${styles[status] || styles.planned}`}>
      {labels[status] || status}
    </span>
  )
}

export default function PreprocessingPipeline({ data, className = '' }) {
  const { t } = useLanguage()
  const [selectedStage, setSelectedStage] = useState(null)
  const [showSensorQuality, setShowSensorQuality] = useState(false)

  if (!data?.stages) {
    return (
      <div className="p-4 text-center text-muted/60">
        {t('common.loading') || 'Loading...'}
      </div>
    )
  }

  const stages = STAGE_ORDER.map(id => ({
    id,
    config: STAGE_CONFIG[id],
    data: data.stages.find(s => s.id === id),
    colors: COLOR_CLASSES[STAGE_CONFIG[id].color] || COLOR_CLASSES.sky
  })).filter(s => s.data)

  return (
    <div className={`space-y-6 ${className}`} role="region" aria-label="Data Preprocessing Pipeline">
      {/* Visual Pipeline Flow */}
      <GlassCard className="p-5 space-y-4">
        <div className="flex items-center justify-between border-b border-white/5 pb-3">
          <div>
            <h3 className="font-bold text-primary text-base flex items-center gap-2">
              <span>🔄</span>
              <span>{t('research.preprocessing.pipeline.title') || 'Data Preprocessing Pipeline'}</span>
            </h3>
            <p className="text-xs text-muted/70 mt-1">
              {t('research.preprocessing.pipeline.subtitle') || 'From raw sensor readings to crop recommendation output'}
            </p>
          </div>
          <DataSourceBadge type="simulated" size="sm" />
        </div>

        {/* Horizontal Stepper */}
        <div className="overflow-x-auto pb-2">
          <div className="flex items-center min-w-max gap-2 px-2">
            {stages.map((stage, index) => (
              <motion.div
                key={stage.id}
                initial={{ opacity: 0, y: 10 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: index * 0.05 }}
                className="flex flex-col items-center group relative"
              >
                {/* Connecting line (except last) */}
                {index < stages.length - 1 && (
                  <div className="absolute top-8 left-full right-0 h-0.5 bg-gradient-to-r from-white/10 to-white/20 z-0" />
                )}

                {/* Stage Circle */}
                <button
                  type="button"
                  onClick={() => setSelectedStage(stage.id === selectedStage ? null : stage.id)}
                  className={`relative z-10 w-16 h-16 rounded-2xl flex flex-col items-center justify-center transition-all duration-300 border-2 ${
                    selectedStage === stage.id
                      ? `${stage.colors.bg} ${stage.colors.border} scale-110 shadow-lg ring-2 ${stage.colors.ring}`
                      : 'bg-white/5 border-white/10 hover:border-white/30'
                  }`}
                  aria-pressed={selectedStage === stage.id}
                  aria-label={`Stage ${index + 1}: ${t(`research.preprocessing.pipeline.stages.${stage.id}`) || stage.config.shortLabel}`}
                >
                  <span className="text-2xl" aria-hidden="true">{stage.config.icon}</span>
                  <span className="text-[10px] font-bold mt-1 text-center text-primary group-hover:text-gold-400 transition-colors max-w-[70px] truncate">
                    {t(`research.preprocessing.pipeline.stages.${stage.id}`) || stage.config.shortLabel}
                  </span>
                  <span className="text-[9px] text-muted/60 font-mono mt-0.5">
                    {index + 1} / {stages.length}
                  </span>
                </button>

                {/* Status Badge */}
                <div className="mt-2">
                  {stage.data && getStatusBadge(stage.data.status, t)}
                </div>
              </motion.div>
            ))}
          </div>
        </div>

        {/* Stage Detail Card */}
        <AnimatePresence mode="wait">
          {selectedStage && (
            <motion.div
              key={selectedStage}
              initial={{ opacity: 0, y: 8 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -8 }}
              transition={{ duration: 0.2 }}
            >
              <PreprocessingStageCard
                stage={stages.find(s => s.id === selectedStage).data}
                stageConfig={stages.find(s => s.id === selectedStage).config}
                colors={stages.find(s => s.id === selectedStage).colors}
                t={t}
                onClose={() => setSelectedStage(null)}
              />
            </motion.div>
          )}
        </AnimatePresence>
      </GlassCard>

      {/* Sensor Data Quality Section */}
      <GlassCard className="p-5 space-y-4">
        <div className="flex items-center justify-between border-b border-white/5 pb-3">
          <div>
            <h3 className="font-bold text-primary text-base flex items-center gap-2">
              <span>📡</span>
              <span>{t('research.preprocessing.sensorQuality.title') || 'Sensor Data Quality Status'}</span>
            </h3>
            <p className="text-xs text-muted/70">
              {t('research.preprocessing.sensorQuality.subtitle') || 'Real-time classification of sensor readings across all nodes'}
            </p>
          </div>
          <button
            type="button"
            onClick={() => setShowSensorQuality(!showSensorQuality)}
            className="px-3 py-1.5 rounded-xl text-xs font-semibold bg-white/10 hover:bg-white/15 text-primary border border-white/10 transition-colors"
          >
            {showSensorQuality ? 'Hide Details' : 'Show Details'}
          </button>
        </div>

        {data.sensor_data_quality_categories && (
          <div className="p-3 rounded-xl bg-amber-950/20 border border-amber-500/20 text-xs text-amber-300">
            ⚠️ {data.sensor_data_quality_categories.note || t('research.preprocessing.sensorQuality.demoNotice')}
          </div>
        )}

        <AnimatePresence>
          {showSensorQuality && data.sensor_data_quality_categories && (
            <motion.div
              initial={{ opacity: 0, height: 0 }}
              animate={{ opacity: 1, height: 'auto' }}
              exit={{ opacity: 0, height: 0 }}
              className="space-y-4"
            >
              <SensorQualityStatus
                categories={data.sensor_data_quality_categories.categories}
                nodeQuality={data.node_quality}
                t={t}
              />
            </motion.div>
          )}
        </AnimatePresence>
      </GlassCard>

      {/* Robustness Measures */}
      {data.robustness_measures && (
        <GlassCard className="p-5 space-y-4">
          <div className="flex items-center gap-2">
            <span className="text-xl">🛡️</span>
            <h3 className="font-bold text-primary text-base">
              {t('research.preprocessing.robustness.title') || 'Robustness Measures for Data Issues'}
            </h3>
          </div>
          <p className="text-xs text-muted/70">
            {t('research.preprocessing.robustness.subtitle') || 'How the system safely handles common data quality problems'}
          </p>
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-3">
            {Object.entries(data.robustness_measures).map(([key, desc]) => (
              <div key={key} className="p-3 rounded-xl bg-white/[0.02] border border-white/5">
                <span className="text-[10px] uppercase font-bold text-muted/60 tracking-wider block mb-1">
                  {t(`research.preprocessing.robustness.handles.${key}`) || key.replace(/_/g, ' ')}
                </span>
                <p className="text-xs text-primary/90">{desc}</p>
              </div>
            ))}
          </div>
        </GlassCard>
      )}

      {/* Quality Warning Banner */}
      <QualityWarningBanner
        visible={data.node_quality && Object.values(data.node_quality).some(n => n.status !== 'online' || n.issues?.length > 0)}
        message={t('research.preprocessing.sensorQuality.warningBanner') || 'Recommendation confidence is reduced because one or more critical sensor readings are unavailable.'}
      />
    </div>
  )
}

// Simple GlassCard inline for this component
function GlassCard({ children, className = '', variant = '' }) {
  const variantStyles = {
    green: 'border-green-500/30 bg-green-500/5',
    sky: 'border-sky-500/30 bg-sky-500/5',
    bright: 'border-white/10 bg-white/5',
    gold: 'border-gold-500/30 bg-gold-500/5',
    default: 'border-white/5 bg-white/[0.02]'
  }
  return (
    <div className={`rounded-2xl backdrop-blur-xl ${variantStyles[variant] || variantStyles.default} ${className}`}>
      {children}
    </div>
  )
}

export { STAGE_ORDER, STAGE_CONFIG }