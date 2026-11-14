import { useMemo } from 'react'
import { motion } from 'framer-motion'
import {
  ResponsiveContainer,
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip as RechartsTooltip,
  Legend,
} from 'recharts'
import { useLanguage } from '../../context/LanguageContext'
import GlassCard from '../../components/common/GlassCard'
import DataSourceBadge from '../../components/common/InfoBanner'
import LoadingSpinner from '../../components/common/LoadingSpinner'
import ErrorBanner from '../../components/common/ErrorBanner'
import EmptyState from '../../components/common/EmptyState'

const MODEL_DISPLAY = {
  randomForest: { nameKey: 'modelEvaluation.models.randomForest', icon: '🌲', color: 'green' },
  xgboost: { nameKey: 'modelEvaluation.models.xgboost', icon: '⚡', color: 'gold' },
  histGradientBoosting: { nameKey: 'modelEvaluation.models.histGradientBoosting', icon: '📊', color: 'sky' },
}

const COLOR_CLASSES = {
  green: { bg: 'bg-green-500/10', border: 'border-green-500/30', text: 'text-green-300', iconBg: 'bg-green-500/20', bar: '#52B788' },
  gold: { bg: 'bg-amber-500/10', border: 'border-amber-500/30', text: 'text-amber-300', iconBg: 'bg-amber-500/20', bar: '#e5b826' },
  sky: { bg: 'bg-sky-500/10', border: 'border-sky-500/30', text: 'text-sky-300', iconBg: 'bg-sky-500/20', bar: '#27a8bc' },
}

function ModelEvaluationPanel({ data, t, loading = false, error = '', onRetry }) {
  // Paper-reported results (conference paper Table I; benchmark data not in repo)
  const paperResults = useMemo(() => ({
    randomForest: {
      accuracy: 0.8822,
      macroF1: 0.8902,
      weightedF1: 0.8809,
      top3Accuracy: 0.9967,
      trainingTime: 212.8,
      inferenceTime: null,
      datasetSplit: '70/15/15',
    },
    xgboost: {
      accuracy: 0.9112,
      macroF1: 0.9155,
      weightedF1: 0.9105,
      top3Accuracy: 0.9988,
      trainingTime: 58.5,
      inferenceTime: null,
      datasetSplit: '70/15/15',
    },
    histGradientBoosting: {
      accuracy: 0.9147,
      macroF1: 0.9182,
      weightedF1: 0.9143,
      top3Accuracy: 0.9993,
      trainingTime: 15.6,
      inferenceTime: null,
      datasetSplit: '70/15/15',
    },
  }), [])

  // Deployed evaluation data from the backend report
  const evalModels = data?.evaluation_report?.models || {}
  const liveModelsData = useMemo(() => {
    const entries = Object.entries(evalModels)
    if (entries.length === 0) return []

    const bestKey = data?.evaluation_report?.best_model || entries.reduce((best, [key, value]) => {
      if (!best) return key
      return (value.f1_macro ?? 0) > (evalModels[best]?.f1_macro ?? 0) ? key : best
    }, null)

    return entries.map(([key, metrics]) => {
      const displayId = { random_forest: 'randomForest', xgboost: 'xgboost', hist_gradient_boosting: 'histGradientBoosting' }[key] || key
      const displayKey = MODEL_DISPLAY[displayId]?.nameKey
      return {
        id: key,
        display: displayKey ? t(displayKey) : (metrics.model || key),
        icon: { randomForest: '🌲', xgboost: '⚡', histGradientBoosting: '📊' }[displayId] || '🤖',
        isBest: key === bestKey,
        metrics,
      }
    })
  }, [evalModels, data?.evaluation_report?.best_model, t])

  const paperModelsData = [
    { id: 'randomForest', key: 'randomForest', isBest: false },
    { id: 'xgboost', key: 'xgboost', isBest: false },
    { id: 'histGradientBoosting', key: 'histGradientBoosting', isBest: true },
  ].map((model) => {
    const displayKey = MODEL_DISPLAY[model.id]?.nameKey
    return {
      id: model.id,
      display: displayKey ? t(displayKey) : model.id,
      icon: { randomForest: '🌲', xgboost: '⚡', histGradientBoosting: '📊' }[model.id] || '🤖',
      isBest: model.isBest,
      metrics: paperResults[model.key],
    }
  })

  const NA_LABEL = t('modelEvaluation.table.notAvailable')

  if (error) {
    return (
      <div className="p-4">
        <ErrorBanner message={error || t('modelEvaluation.status.error')} onRetry={onRetry} />
      </div>
    )
  }

  if (loading && !data) {
    return (
      <div className="flex flex-col items-center justify-center min-h-[40vh] p-6 space-y-4">
        <LoadingSpinner message={t('modelEvaluation.status.loading')} size="lg" />
      </div>
    )
  }

  const chartMetrics = [
    { key: 'accuracy', label: t('modelEvaluation.table.accuracy') + ' (%)', color: '#52B788', multiplier: 100 },
    { key: 'macroF1', label: t('modelEvaluation.table.macroF1'), color: '#27a8bc', multiplier: 100 },
    { key: 'top3Accuracy', label: t('modelEvaluation.table.top3Accuracy') + ' (%)', color: '#e5b826', multiplier: 100 },
    { key: 'trainingTime', label: t('modelEvaluation.table.trainingTime') + ' (s)', color: '#d4501f', multiplier: 1, invert: true },
  ]

  const chartData = paperModelsData.map(model => {
    const m = model.metrics
    const entry = { model: model.display }
    chartMetrics.forEach(cm => {
      const val = m[cm.key]
      if (val !== null && val !== undefined) {
        entry[cm.key] = cm.invert ? val : Math.round(val * cm.multiplier * 10) / 10
      } else {
        entry[cm.key] = null
      }
    })
    return entry
  })

  return (
    <div className="space-y-6">
      {/* Critical Audit Callout */}
      <motion.div
        initial={{ opacity: 0, y: 8 }}
        animate={{ opacity: 1, y: 0 }}
        className="p-4 rounded-xl border border-amber-500/30 bg-amber-950/30 space-y-2"
        role="note"
      >
        <div className="flex items-center gap-2 text-amber-400 font-bold text-sm">
          <span aria-hidden="true">🔍</span>
          <span>{t('modelEvaluation.leakage.title')}</span>
        </div>
        <p className="text-xs text-primary/90 leading-relaxed">{t('modelEvaluation.leakage.body1')}</p>
        <p className="text-xs text-primary/90 leading-relaxed">{t('modelEvaluation.leakage.body2')}</p>
      </motion.div>

      {/* Deployed Model Evaluation Table */}
      <GlassCard className="p-5 space-y-4">
        <div className="flex items-center justify-between gap-3 border-b border-white/5 pb-3">
          <div>
            <h3 className="font-bold text-primary text-base">{t('modelEvaluation.live.title')}</h3>
            <p className="text-xs text-muted/70">{t('modelEvaluation.live.subtitle')}</p>
          </div>
          <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-green-500/15 text-green-300 border border-green-500/30 whitespace-nowrap">
            {t('modelEvaluation.live.badge')}
          </span>
        </div>

        {liveModelsData.length > 0 ? (
          <>
            <div className="overflow-x-auto">
              <table className="w-full min-w-[900px] text-xs text-left border-collapse" aria-label={t('modelEvaluation.live.title')}>
                <thead>
                  <tr className="border-b border-white/10 bg-white/5 text-muted/70 font-semibold uppercase tracking-wider text-[11px]">
                    <th scope="col" className="px-4 py-3">{t('modelEvaluation.table.model')}</th>
                    <th scope="col" className="px-3 py-3 text-center">{t('modelEvaluation.table.accuracy')}</th>
                    <th scope="col" className="px-3 py-3 text-center">{t('modelEvaluation.table.precisionMacro')}</th>
                    <th scope="col" className="px-3 py-3 text-center">{t('modelEvaluation.table.recallMacro')}</th>
                    <th scope="col" className="px-3 py-3 text-center">{t('modelEvaluation.table.macroF1')}</th>
                    <th scope="col" className="px-3 py-3 text-center">{t('modelEvaluation.table.weightedF1')}</th>
                    <th scope="col" className="px-3 py-3 text-center">{t('modelEvaluation.table.top3Accuracy')}</th>
                    <th scope="col" className="px-3 py-3 text-center">{t('modelEvaluation.table.top5Accuracy')}</th>
                    <th scope="col" className="px-3 py-3 text-center">{t('modelEvaluation.table.cvAccuracy')}</th>
                    <th scope="col" className="px-3 py-3 text-center">{t('modelEvaluation.table.status')}</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-white/5">
                  {liveModelsData.map((model) => (
                    <tr key={model.id} className={`hover:bg-white/[0.02] transition-colors ${model.isBest ? 'bg-green-500/[0.06]' : ''}`}>
                      <td className="px-4 py-3 font-semibold text-primary whitespace-nowrap">
                        <span className="flex items-center gap-2">
                          <span aria-hidden="true">{model.icon}</span>
                          <span>{model.display}</span>
                        </span>
                      </td>
                      <td className="px-3 py-3 text-center font-mono font-medium text-primary">
                        {model.metrics.accuracy != null ? `${(model.metrics.accuracy * 100).toFixed(2)}%` : NA_LABEL}
                      </td>
                      <td className="px-3 py-3 text-center font-mono font-medium text-primary">
                        {model.metrics.precision_macro != null ? model.metrics.precision_macro.toFixed(4) : NA_LABEL}
                      </td>
                      <td className="px-3 py-3 text-center font-mono font-medium text-primary">
                        {model.metrics.recall_macro != null ? model.metrics.recall_macro.toFixed(4) : NA_LABEL}
                      </td>
                      <td className="px-3 py-3 text-center font-mono font-medium text-primary">
                        {model.metrics.f1_macro != null ? model.metrics.f1_macro.toFixed(4) : NA_LABEL}
                      </td>
                      <td className="px-3 py-3 text-center font-mono font-medium text-primary">
                        {model.metrics.f1_weighted != null ? model.metrics.f1_weighted.toFixed(4) : NA_LABEL}
                      </td>
                      <td className="px-3 py-3 text-center font-mono font-medium text-primary">
                        {model.metrics.top_3_accuracy != null ? `${(model.metrics.top_3_accuracy * 100).toFixed(2)}%` : NA_LABEL}
                      </td>
                      <td className="px-3 py-3 text-center font-mono font-medium text-primary">
                        {model.metrics.top_5_accuracy != null ? `${(model.metrics.top_5_accuracy * 100).toFixed(2)}%` : NA_LABEL}
                      </td>
                      <td className="px-3 py-3 text-center font-mono font-medium text-primary whitespace-nowrap">
                        {model.metrics.cv_accuracy_mean != null
                          ? `${(model.metrics.cv_accuracy_mean * 100).toFixed(1)}% ± ${((model.metrics.cv_accuracy_std || 0) * 100).toFixed(1)}%`
                          : NA_LABEL}
                      </td>
                      <td className="px-3 py-3 text-center">
                        {model.isBest ? (
                          <span className="px-1.5 py-0.5 text-[9px] font-bold rounded bg-green-500/20 text-green-300 border border-green-500/30">
                            {t('modelEvaluation.live.selected')}
                          </span>
                        ) : (
                          <span className="text-[10px] text-muted/60">—</span>
                        )}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
            <p className="text-xs text-muted/60 italic">{t('modelEvaluation.live.sourceNote')}</p>
          </>
        ) : (
          <EmptyState
            icon="📊"
            title={t('modelEvaluation.status.empty')}
            description={t('modelEvaluation.live.sourceNote')}
          />
        )}
      </GlassCard>

      {/* Conference Paper Benchmark Table */}
      <GlassCard className="p-5 space-y-4">
        <div className="flex items-center justify-between gap-3 border-b border-white/5 pb-3">
          <div>
            <h3 className="font-bold text-primary text-base">{t('modelEvaluation.paper.title')}</h3>
            <p className="text-xs text-muted/70">{t('modelEvaluation.paper.subtitle')}</p>
          </div>
          <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-amber-500/15 text-amber-300 border border-amber-500/30 whitespace-nowrap">
            {t('modelEvaluation.paper.badge')}
          </span>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full min-w-[860px] text-xs text-left border-collapse" aria-label={t('modelEvaluation.paper.title')}>
            <thead>
              <tr className="border-b border-white/10 bg-white/5 text-muted/70 font-semibold uppercase tracking-wider text-[11px]">
                <th scope="col" className="px-4 py-3">{t('modelEvaluation.table.model')}</th>
                <th scope="col" className="px-3 py-3 text-center">{t('modelEvaluation.table.accuracy')}</th>
                <th scope="col" className="px-3 py-3 text-center">{t('modelEvaluation.table.macroF1')}</th>
                <th scope="col" className="px-3 py-3 text-center">{t('modelEvaluation.table.weightedF1')}</th>
                <th scope="col" className="px-3 py-3 text-center">{t('modelEvaluation.table.top3Accuracy')}</th>
                <th scope="col" className="px-3 py-3 text-center">{t('modelEvaluation.table.trainingTime')}</th>
                <th scope="col" className="px-3 py-3 text-center">{t('modelEvaluation.table.datasetSplit')}</th>
                <th scope="col" className="px-3 py-3 text-center">{t('modelEvaluation.table.status')}</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-white/5">
              {paperModelsData.map((model) => (
                <tr key={model.id} className={`hover:bg-white/[0.02] transition-colors ${model.isBest ? 'bg-amber-500/[0.06]' : ''}`}>
                  <td className="px-4 py-3 font-semibold text-primary whitespace-nowrap">
                    <span className="flex items-center gap-2">
                      <span aria-hidden="true">{model.icon}</span>
                      <span>{model.display}</span>
                    </span>
                  </td>
                  <td className="px-3 py-3 text-center font-mono font-medium text-primary">
                    {model.metrics.accuracy != null ? `${(model.metrics.accuracy * 100).toFixed(2)}%` : NA_LABEL}
                  </td>
                  <td className="px-3 py-3 text-center font-mono font-medium text-primary">
                    {model.metrics.macroF1 != null ? model.metrics.macroF1.toFixed(4) : NA_LABEL}
                  </td>
                  <td className="px-3 py-3 text-center font-mono font-medium text-primary">
                    {model.metrics.weightedF1 != null ? model.metrics.weightedF1.toFixed(4) : NA_LABEL}
                  </td>
                  <td className="px-3 py-3 text-center font-mono font-medium text-primary">
                    {model.metrics.top3Accuracy != null ? `${(model.metrics.top3Accuracy * 100).toFixed(2)}%` : NA_LABEL}
                  </td>
                  <td className="px-3 py-3 text-center font-mono font-medium text-primary">
                    {model.metrics.trainingTime != null ? `${model.metrics.trainingTime.toFixed(1)} s` : NA_LABEL}
                  </td>
                  <td className="px-3 py-3 text-center font-mono font-medium text-primary">
                    {model.metrics.datasetSplit || NA_LABEL}
                  </td>
                  <td className="px-3 py-3 text-center">
                    {model.isBest ? (
                      <span className="px-1.5 py-0.5 text-[9px] font-bold rounded bg-amber-500/20 text-amber-300 border border-amber-500/30">
                        {t('modelEvaluation.paper.selected')}
                      </span>
                    ) : (
                      <span className="text-[10px] text-muted/60">—</span>
                    )}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>

        <p className="text-xs text-muted/60 italic">{t('modelEvaluation.notReportedNote')}</p>
        <p className="text-xs text-muted/60 italic">{t('modelEvaluation.paper.sourceNote')}</p>
      </GlassCard>

      {/* Bar Chart Comparison */}
      <GlassCard className="p-5 space-y-4">
        <div className="flex items-center justify-between border-b border-white/5 pb-3">
          <div>
            <h3 className="font-bold text-primary text-base">{t('modelEvaluation.paper.chartTitle')}</h3>
            <p className="text-xs text-muted/70">{t('modelEvaluation.paper.chartSubtitle')}</p>
          </div>
          <DataSourceBadge type="simulated" size="sm" />
        </div>

        <div
          className="h-80 w-full"
          role="img"
          aria-label={`${t('modelEvaluation.paper.chartTitle')}: ${chartData.map((d) => `${d.model} (${chartMetrics.map((cm) => `${cm.label} ${d[cm.key] ?? 'N/A'}`).join(', ')})`).join('; ')}`}
        >
          <ResponsiveContainer width="100%" height="100%">
            <BarChart data={chartData} margin={{ top: 10, right: 30, left: 0, bottom: 20 }}>
              <CartesianGrid strokeDasharray="3 3" stroke="rgba(255,255,255,0.06)" />
              <XAxis dataKey="model" stroke="#c0b8a8" tick={{ fill: '#c0b8a8', fontSize: 11 }} />
              <YAxis stroke="#c0b8a8" tick={{ fill: '#c0b8a8', fontSize: 11 }} domain={['auto', 'auto']} />
              <RechartsTooltip
                contentStyle={{
                  backgroundColor: '#0f1a0f',
                  borderColor: 'rgba(255,255,255,0.1)',
                  borderRadius: '0.75rem',
                  color: '#f0e8dc',
                  fontSize: '12px',
                }}
              />
              <Legend wrapperStyle={{ fontSize: '12px', paddingTop: '10px' }} />
              {chartMetrics.map((metric) => (
                <Bar
                  key={metric.key}
                  dataKey={metric.key}
                  name={metric.label}
                  fill={metric.color}
                  radius={[4, 4, 0, 0]}
                />
              ))}
            </BarChart>
          </ResponsiveContainer>
        </div>
      </GlassCard>

      {/* Selection Explanation */}
      <GlassCard variant="green" className="p-5 space-y-3">
        <div className="flex items-center gap-2 text-green-300 font-bold text-sm">
          <span aria-hidden="true">✅</span>
          <span>{t('modelEvaluation.selectionExplanationTitle')}</span>
        </div>
        <p className="text-xs text-primary/90 leading-relaxed">{t('modelEvaluation.selectionExplanation')}</p>
      </GlassCard>

      {/* Caveat Note */}
      <GlassCard variant="bright" className="p-5 space-y-3">
        <div className="flex items-center gap-2 text-amber-400 font-bold text-sm">
          <span aria-hidden="true">⚠️</span>
          <span>{t('modelEvaluation.caveatTitle')}</span>
        </div>
        <p className="text-xs text-primary/80 leading-relaxed">{t('modelEvaluation.caveatNote')}</p>
        <p className="text-xs text-muted/60 italic">{t('modelEvaluation.paper.sourceNote')}</p>
      </GlassCard>

      {/* Dataset Type Badge */}
      <div className="p-3 rounded-xl bg-white/5 border border-white/10 text-xs text-muted/60 flex flex-wrap items-center justify-between gap-2">
        <span>{t('modelEvaluation.datasetType.title')}: </span>
        <span className="font-mono text-primary">{t('modelEvaluation.datasetType.combined')}</span>
        <DataSourceBadge type="simulated" size="xs" />
      </div>
    </div>
  )
}

export default ModelEvaluationPanel