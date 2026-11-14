import { Fragment, useState, useEffect } from 'react'
import { useLanguage } from '../../context/LanguageContext'
import { getForecastActions } from '../../services/api'
import LoadingSpinner from '../common/LoadingSpinner'
import EmptyState from '../common/EmptyState'
import ErrorBanner from '../common/ErrorBanner'

export default function ActionLogicPanel({ cropId, nodeId = 'orchard_01', forecastData, onClose }) {
  const { t } = useLanguage()
  const [actions, setActions] = useState([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState(null)
  const [expandedRows, setExpandedRows] = useState(new Set())

  // Fetch actions from backend if cropId and nodeId provided
  useEffect(() => {
    if (!cropId || !nodeId) {
      // If forecast data is passed directly, compute locally
      if (forecastData) {
        computeActionsLocally(forecastData)
      } else {
        setLoading(false)
        setActions([])
      }
      return
    }

    fetchActions()
  }, [cropId, nodeId, forecastData])

  const fetchActions = async () => {
    setLoading(true)
    setError(null)
    try {
      const response = await getForecastActions({
        node_id: nodeId,
        crop_id: cropId,
        steps: 168,
      })
      setActions(response.actions || [])
    } catch (e) {
      setError(e.message || 'Failed to load action logic')
      console.error('Action logic fetch error:', e)
    } finally {
      setLoading(false)
    }
  }

  const computeActionsLocally = (data) => {
    // Simple local computation for demo when backend not available
    // In production, this would call the backend
    setLoading(false)
    setActions([
      {
        variable: 'Soil Moisture',
        forecast_value: 35,
        threshold: '40–60 %',
        status: 'attention_required',
        explanation: 'Forecast 35% is approaching minimum threshold 40%. Monitor closely and prepare mitigation.',
        confidence: 0.75,
        source: 'arima_forecast',
      },
      {
        variable: 'Min Temperature (Frost Risk)',
        forecast_value: 3,
        threshold: '>5.0 °C (crop-specific frost threshold)',
        status: 'high_risk',
        explanation: 'Forecast minimum temperature 3.0°C is at or below frost threshold 5.0°C. Frost protection review required.',
        confidence: 0.9,
        source: 'arima_forecast',
      },
    ])
  }

  const toggleRow = (index) => {
    setExpandedRows(prev => {
      const next = new Set(prev)
      if (next.has(index)) next.delete(index)
      else next.add(index)
      return next
    })
  }

  const getStatusConfig = (status) => {
    switch (status) {
      case 'normal':
        return { label: t('actionLogic.status.normal'), color: 'text-green-400', bg: 'bg-green-500/20 border-green-500/30', icon: '✅' }
      case 'attention_required':
        return { label: t('actionLogic.status.attentionRequired'), color: 'text-amber-400', bg: 'bg-amber-500/20 border-amber-500/30', icon: '⚠️' }
      case 'high_risk':
        return { label: t('actionLogic.status.highRisk'), color: 'text-rose-400', bg: 'bg-rose-500/20 border-rose-500/30', icon: '🔴' }
      case 'insufficient_data':
        return { label: t('actionLogic.status.insufficientData'), color: 'text-muted/60', bg: 'bg-white/5 border-white/10', icon: '⚪' }
      default:
        return { label: status, color: 'text-muted/60', bg: 'bg-white/5 border-white/10', icon: '❓' }
    }
  }

  if (loading) {
    return (
      <div className="flex flex-col items-center justify-center h-32">
        <LoadingSpinner size="sm" />
        <p className="text-xs text-muted/60 mt-2">{t('actionLogic.loading')}</p>
      </div>
    )
  }

  if (error) {
    return <ErrorBanner message={error} onRetry={cropId && nodeId ? fetchActions : undefined} />
  }

  if (!actions.length) {
    return <EmptyState icon="⚙️" title={t('actionLogic.title')} description={t('actionLogic.noActions')} />
  }

  return (
    <div className="space-y-4">
      {/* Prototype Notice */}
      <div className="p-3 rounded-xl bg-amber-950/30 border border-amber-500/30 text-xs text-amber-300 space-y-1">
        <div className="flex items-center gap-1.5 font-bold">⚠️ {t('actionLogic.prototypeNotice')}</div>
        <div className="text-amber-400">{t('actionLogic.thresholdValidation')}</div>
      </div>

      {/* Explanation */}
      <p className="text-xs text-muted/70 italic">{t('actionLogic.explanation')}</p>

      {/* Actions Table */}
      <div className="overflow-x-auto">
        <table className="w-full min-w-[840px] text-xs border-collapse" aria-label={t('actionLogic.title')}>
          <thead>
            <tr className="border-b border-white/10 text-muted/60 font-semibold uppercase tracking-wider text-left">
              <th scope="col" className="px-3 py-2 w-8"><span className="sr-only">{t('actionLogic.table.status')}</span></th>
              <th scope="col" className="px-3 py-2">{t('actionLogic.table.variable')}</th>
              <th scope="col" className="px-3 py-2 text-center">{t('actionLogic.table.forecastValue')}</th>
              <th scope="col" className="px-3 py-2">{t('actionLogic.table.threshold')}</th>
              <th scope="col" className="px-3 py-2">{t('actionLogic.table.status')}</th>
              <th scope="col" className="px-3 py-2">{t('actionLogic.table.explanation')}</th>
              <th scope="col" className="px-3 py-2 text-center">{t('actionLogic.table.confidence')}</th>
              <th scope="col" className="px-3 py-2">{t('actionLogic.table.source')}</th>
              <th scope="col" className="px-3 py-2">{t('actionLogic.table.crop')}</th>
            </tr>
          </thead>
          <tbody>
            {actions.map((action, index) => {
              const statusConfig = getStatusConfig(action.status)
              const isExpanded = expandedRows.has(index)
              const forecastVal = action.forecast_value !== null && action.forecast_value !== undefined
                ? `${action.forecast_value} ${action.threshold?.match(/[°%C]/) ? '' : ''}`
                : '—'

              return (
                <Fragment key={`${action.variable}-${index}`}>
                  <tr
                    onClick={() => toggleRow(index)}
                    className={`border-b border-white/5 cursor-pointer hover:bg-white/[0.02] ${isExpanded ? 'bg-white/[0.03]' : ''}`}
                    style={{ userSelect: 'none' }}
                  >
                    <td className="px-3 py-2.5 text-center text-muted/60">
                      <button
                        type="button"
                        onClick={(event) => {
                          event.stopPropagation()
                          toggleRow(index)
                        }}
                        aria-expanded={isExpanded}
                        aria-controls={`action-detail-${index}`}
                        aria-label={`${isExpanded ? t('actionLogic.table.collapseRow') : t('actionLogic.table.expandRow')}: ${action.variable}`}
                        className="w-6 h-6 rounded-md hover:bg-white/10 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-green-500/60"
                      >
                        <span aria-hidden="true">{isExpanded ? '▼' : '▶'}</span>
                      </button>
                    </td>
                    <td className="px-3 py-2.5 font-mono text-primary">{action.variable}</td>
                    <td className="px-3 py-2.5 text-center font-mono text-primary">
                      {action.forecast_value !== null && action.forecast_value !== undefined
                        ? action.forecast_value.toFixed(1)
                        : '—'}
                    </td>
                    <td className="px-3 py-2.5 text-muted/70 font-mono">{action.threshold}</td>
                    <td className="px-3 py-2.5">
                      <span className={`px-2 py-0.5 rounded text-[10px] font-mono ${statusConfig.bg} ${statusConfig.color}`}>
                        {statusConfig.icon} {statusConfig.label}
                      </span>
                    </td>
                    <td className="px-3 py-2.5 text-muted/80 max-w-xs truncate" title={action.explanation}>
                      {action.explanation}
                    </td>
                    <td className="px-3 py-2.5 text-center font-mono">
                      {(action.confidence * 100).toFixed(0)}%
                    </td>
                    <td className="px-3 py-2.5 text-muted/60 text-[10px] uppercase">{action.source?.replace('_', ' ')}</td>
                    <td className="px-3 py-2.5 font-medium text-primary">
                      {action.crop_name || action.crop_id || '—'}
                    </td>
                  </tr>
                  {isExpanded && (
                    <tr id={`action-detail-${index}`} className="bg-white/[0.01] border-b border-white/5">
                      <td colSpan={9} className="px-6 py-3">
                        <div className="space-y-2 text-xs text-muted/80">
                          <div className="flex gap-4 text-[10px]">
                            <span className="font-semibold text-muted/60">{t('actionLogic.table.variable')}: </span>
                            <span className="font-mono">{action.variable}</span>
                            <span className="font-semibold text-muted/60">{t('actionLogic.table.forecastValue')}: </span>
                            <span className="font-mono">{action.forecast_value !== null ? action.forecast_value.toFixed(1) : 'N/A'}</span>
                            <span className="font-semibold text-muted/60">{t('actionLogic.table.threshold')}: </span>
                            <span className="font-mono">{action.threshold}</span>
                          </div>
                          <div className="p-2 rounded bg-black/20 border border-white/5">
                            <span className="font-semibold text-gold-400">{t('actionLogic.table.explanation')}: </span>
                            <span>{action.explanation}</span>
                          </div>
                          <div className="flex gap-6 text-[10px]">
                            <span><span className="font-semibold text-muted/60">Confidence: </span><span className="font-mono">{(action.confidence * 100).toFixed(0)}%</span></span>
                            <span><span className="font-semibold text-muted/60">Source: </span><span className="font-mono">{action.source?.replace('_', ' ')}</span></span>
                            <span><span className="font-semibold text-muted/60">Crop: </span><span>{action.crop_name || action.crop_id || 'N/A'}</span></span>
                          </div>
                        </div>
                      </td>
                    </tr>
                  )}
                </Fragment>
              )
            })}
          </tbody>
        </table>
      </div>
    </div>
  )
}