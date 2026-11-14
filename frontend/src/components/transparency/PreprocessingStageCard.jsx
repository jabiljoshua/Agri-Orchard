import { useLanguage } from '../../context/LanguageContext'
import { DataSourceBadge } from '../common/InfoBanner'

const HANDLES_LABELS = {
  missing_values: 'Missing Values',
  duplicate_timestamps: 'Duplicate Timestamps',
  out_of_range_readings: 'Out-of-Range Readings',
  sudden_spikes: 'Sudden Spikes',
  delayed_messages: 'Delayed Messages',
  sensor_disconnection: 'Sensor Disconnection',
  long_periods_without_readings: 'Long Periods Without Readings',
  conflicting_signals: 'Conflicting Signals',
  low_confidence_predictions: 'Low Confidence Predictions',
  schema_drift: 'Schema Drift'
}

export default function PreprocessingStageCard({ stage, stageConfig, colors, t, onClose }) {
  if (!stage) return null

  return (
    <div className={`p-5 rounded-2xl border ${colors.border} ${colors.bg} glass-card`}>
      <div className="flex items-start justify-between gap-3 border-b border-white/10 pb-4 mb-4">
        <div className="flex items-center gap-3">
          <span className="w-12 h-12 rounded-xl bg-white/10 flex items-center justify-center text-2xl border border-white/10">
            {stageConfig.icon}
          </span>
          <div>
            <div className="flex items-center gap-2">
              <span className="text-xs uppercase tracking-wider font-bold text-gold-400 font-mono">
                {t('research.preprocessing.pipeline.stageLabel') || 'Stage'}
              </span>
              <span className={`text-[10px] px-2 py-0.5 rounded-full border font-mono ${colors.bg} ${colors.border} ${colors.text}`}>
                {t(`research.preprocessing.pipeline.stages.${stage.id}`) || stageConfig.shortLabel}
              </span>
            </div>
            <h3 className="text-lg font-bold text-primary mt-1">
              {t(`research.preprocessing.pipeline.stages.${stage.id}`) || stage.name}
            </h3>
            <div className="flex items-center gap-2 mt-2">
              {getStatusBadge(stage.status, t)}
              <DataSourceBadge type="simulated" size="xs" />
            </div>
          </div>
        </div>
        <button
          type="button"
          onClick={onClose}
          className="text-muted/60 hover:text-primary transition-colors p-1"
          aria-label="Close details"
        >
          <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
          </svg>
        </button>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-4 text-xs">
        <div className="space-y-3">
          <div className="p-3 rounded-xl bg-black/20 border border-white/5">
            <span className="text-muted/60 uppercase font-bold tracking-wider text-[10px] block mb-1">
              📋 {t('research.preprocessing.stage.whatItDoes') || 'What It Does'}
            </span>
            <p className="text-primary/90 leading-relaxed">{stage.what_it_does || stage.whatItDoes}</p>
          </div>

          <div className="p-3 rounded-xl bg-black/20 border border-white/5">
            <span className="text-muted/60 uppercase font-bold tracking-wider text-[10px] block mb-1">
              🎯 {t('research.preprocessing.stage.whyRequired') || 'Why It Is Required'}
            </span>
            <p className="text-primary/90 leading-relaxed">{stage.why_required || stage.whyRequired}</p>
          </div>

          <div className="p-3 rounded-xl bg-black/20 border border-white/5">
            <span className="text-muted/60 uppercase font-bold tracking-wider text-[10px] block mb-1">
              ⚙️ {t('research.preprocessing.stage.implementation') || 'Implementation Details'}
            </span>
            <p className="text-primary/90 leading-relaxed font-mono text-[11px]">{stage.implementation_details || stage.implementationDetails}</p>
          </div>
        </div>

        <div className="space-y-3">
          <div className="p-3 rounded-xl bg-black/20 border border-white/5">
            <span className="text-muted/60 uppercase font-bold tracking-wider text-[10px] block mb-1">
              🛡️ {t('research.preprocessing.stage.handles') || 'Handles'}
            </span>
            <div className="flex flex-wrap gap-1.5">
              {stage.handles?.map((handle, idx) => (
                <span key={idx} className="px-2 py-0.5 rounded-full text-[10px] font-medium bg-white/5 text-primary border border-white/10">
                  {t(`research.preprocessing.robustness.handles.${handle}`) || HANDLES_LABELS[handle] || handle.replace(/_/g, ' ')}
                </span>
              ))}
            </div>
          </div>

          <div className="p-3 rounded-xl bg-black/20 border border-white/5 flex flex-col justify-between">
            <div>
              <span className="text-muted/60 uppercase font-bold tracking-wider text-[10px] block mb-1">
                📊 {t('research.preprocessing.stage.status') || 'Status'}
              </span>
              <div className="flex items-center gap-2">
                {getStatusBadge(stage.status, t)}
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  )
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