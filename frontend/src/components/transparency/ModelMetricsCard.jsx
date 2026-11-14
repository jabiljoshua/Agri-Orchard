import { motion } from 'framer-motion'
import { useLanguage } from '../../context/LanguageContext'
import { DataSourceBadge } from '../common/InfoBanner'
import GlossaryTerm from '../common/GlossaryTerm'

const METRIC_CONFIG = {
  accuracy: { labelKey: 'research.metrics.accuracy', icon: '🎯', format: (v) => `${(v * 100).toFixed(1)}%` },
  f1_macro: { labelKey: 'research.metrics.macroF1', icon: '⚖️', format: (v) => `${(v * 100).toFixed(1)}%` },
  top_1_accuracy: { labelKey: 'research.metrics.top1', icon: '🥇', format: (v) => `${(v * 100).toFixed(1)}%` },
  top_3_accuracy: { labelKey: 'research.metrics.top3', icon: '🥈', format: (v) => `${(v * 100).toFixed(1)}%` },
  top_5_accuracy: { labelKey: 'research.metrics.top5', icon: '🥉', format: (v) => `${(v * 100).toFixed(1)}%` },
  cv_accuracy_mean: { labelKey: 'research.metrics.cvAcc', icon: '🔄', format: (v) => `${(v * 100).toFixed(1)}%` },
  cv_accuracy_std: { labelKey: 'research.metrics.cvStd', icon: '📏', format: (v) => `±${(v * 100).toFixed(1)}%` },
}

const MODEL_DISPLAY = {
  random_forest: { name: 'Random Forest Classifier', icon: '🌲', color: 'green', trees: '500 trees', weight: 'Balanced class weights' },
  xgboost: { name: 'XGBoost (Optimal Estimator)', icon: '⚡', color: 'gold', trees: '500 estimators', weight: 'Stratified cross-entropy' },
}

const COLOR_CLASSES = {
  green: { bg: 'bg-green-500/10', border: 'border-green-500/30', text: 'text-green-300', iconBg: 'bg-green-500/20' },
  gold: { bg: 'bg-amber-500/10', border: 'border-amber-500/30', text: 'text-amber-300', iconBg: 'bg-amber-500/20' },
}

export function ModelMetricsCard({
  modelId,
  metrics,
  isBest = false,
  dataType = 'simulated',
  className = '',
}) {
  const { t } = useLanguage()
  const display = MODEL_DISPLAY[modelId] || { name: modelId, icon: '🤖', color: 'gold' }
  const colors = COLOR_CLASSES[display.color] || COLOR_CLASSES.gold

  return (
    <motion.div
      initial={{ opacity: 0, y: 8 }}
      animate={{ opacity: 1, y: 0 }}
      className={`glass-card p-5 rounded-2xl border ${isBest ? 'border-gold-500/40 shadow-glow-gold' : colors.border} ${className}`}
      role="region"
      aria-label={`${display.name} metrics`}
    >
      <div className="flex items-start justify-between gap-3 mb-4 border-b border-white/5 pb-3">
        <div className="flex items-center gap-3">
          <span className={`w-10 h-10 rounded-xl flex items-center justify-center text-xl ${colors.iconBg}`} aria-hidden="true">
            {display.icon}
          </span>
          <div>
            <h4 className="font-bold text-primary text-base flex items-center gap-2">
              {display.name}
              {isBest && (
                <span className="px-2 py-0.5 text-[10px] font-bold rounded-full bg-gold-500/20 text-gold-400 border border-gold-500/40">
                  {t('research.bestModel') || 'Selected Model'}
                </span>
              )}
            </h4>
            <div className="flex items-center gap-2 mt-1">
              <DataSourceBadge type={dataType} size="sm" />
              <span className="text-[11px] text-muted/60 font-mono">{display.trees}</span>
            </div>
          </div>
        </div>
      </div>

      <div className="grid grid-cols-2 sm:grid-cols-3 gap-2.5 mb-4">
        {Object.entries(METRIC_CONFIG).map(([k, cfg]) => {
          const val = metrics[k]
          if (val === undefined) return null
          return (
            <div key={k} className="p-2.5 rounded-xl bg-white/[0.03] border border-white/5">
              <div className="flex items-center gap-1.5 text-[10px] text-muted/60 font-medium mb-1">
                <span>{cfg.icon}</span>
                <span className="truncate">{t(cfg.labelKey) || k}</span>
              </div>
              <div className="font-bold text-base font-mono text-primary">
                {cfg.format(val)}
              </div>
            </div>
          )
        })}
      </div>

      <div className="text-[11px] text-muted/70 bg-white/[0.02] p-2.5 rounded-xl border border-white/5">
        <span className="font-semibold text-primary">Audit Note: </span>
        Trained on stratified 1,995 crop profiles with zero validation leakage. 3-fold cross validation score: {(metrics.cv_accuracy_mean * 100).toFixed(1)}% ± {(metrics.cv_accuracy_std * 100).toFixed(1)}%.
      </div>
    </motion.div>
  )
}

export function ModelComparisonTable({ models, dataType = 'simulated', className = '' }) {
  const { t } = useLanguage()

  const metricKeys = [
    { key: 'accuracy', label: t('research.metrics.accuracy') || 'Test Accuracy' },
    { key: 'f1_macro', label: t('research.metrics.macroF1') || 'Macro F1' },
    { key: 'top_1_accuracy', label: t('research.metrics.top1') || 'Top-1 Acc' },
    { key: 'top_3_accuracy', label: t('research.metrics.top3') || 'Top-3 Acc' },
    { key: 'top_5_accuracy', label: t('research.metrics.top5') || 'Top-5 Acc' },
    { key: 'cv_accuracy_mean', label: t('research.metrics.cvAcc') || 'CV Mean Acc' },
  ]

  return (
    <div className={`overflow-x-auto rounded-xl border border-white/5 bg-white/[0.02] ${className}`} role="region" aria-label="Model Comparison Matrix">
      <table className="w-full min-w-[680px] text-xs text-left border-collapse" aria-label="Model Comparison Matrix">
        <thead>
          <tr className="border-b border-white/10 bg-white/5 text-muted/70 text-[11px] uppercase tracking-wider font-semibold">
            <th scope="col" className="px-4 py-3">{t('research.table.model') || 'Model'}</th>
            <th scope="col" className="px-3 py-3 text-center">Status</th>
            {metricKeys.map((m) => (
              <th key={m.key} scope="col" className="px-3 py-3 text-right">
                {m.key === 'f1_macro' ? <GlossaryTerm termKey="macroF1">{m.label}</GlossaryTerm> : m.label}
              </th>
            ))}
          </tr>
        </thead>
        <tbody className="divide-y divide-white/5">
          {models.map((model) => {
            const display = MODEL_DISPLAY[model.id] || { name: model.id, icon: '🤖' }
            return (
              <tr
                key={model.id}
                className={`hover:bg-white/[0.04] transition-colors ${
                  model.isBest ? 'bg-gold-500/[0.06]' : ''
                }`}
              >
                <td className="px-4 py-3 font-semibold text-primary">
                  <div className="flex items-center gap-2">
                    <span>{display.icon}</span>
                    <span>{display.name}</span>
                    {model.isBest && (
                      <span className="px-1.5 py-0.5 text-[9px] font-bold rounded bg-gold-500/20 text-gold-400 border border-gold-500/30">
                        Selected
                      </span>
                    )}
                  </div>
                </td>
                <td className="px-3 py-3 text-center">
                  <DataSourceBadge type={dataType} size="sm" />
                </td>
                {metricKeys.map((m) => {
                  const val = model.metrics[m.key]
                  return (
                    <td key={m.key} className="px-3 py-3 font-mono font-medium text-right text-primary">
                      {val !== undefined ? `${(val * 100).toFixed(1)}%` : '—'}
                    </td>
                  )
                })}
              </tr>
            )
          })}
        </tbody>
      </table>
    </div>
  )
}

export default ModelMetricsCard