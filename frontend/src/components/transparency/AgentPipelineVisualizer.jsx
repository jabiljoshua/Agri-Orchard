import { useState, useEffect, useMemo } from 'react'
import { motion } from 'framer-motion'
import { useLanguage } from '../../context/LanguageContext'
import { DataSourceBadge } from '../common/InfoBanner'
import PipelineAgentNode from './PipelineAgentNode'
import DecisionTrailPanel from './DecisionTrailPanel'
import QualityWarningBanner from '../common/QualityWarningBanner'
import LoadingSpinner from '../common/LoadingSpinner'
import ErrorBanner from '../common/ErrorBanner'

const AGENT_ORDER = ['location', 'suitability', 'yield', 'disease', 'recommendation']

export default function AgentPipelineVisualizer({ 
  data, 
  farmId,
  onFarmSelect,
  availableFarms,
  error: externalError,
  loading: externalLoading = false,
  className = '' 
}) {
  const { t } = useLanguage()
  const [selectedAgentId, setSelectedAgentId] = useState(null)
  const [orientation, setOrientation] = useState('horizontal')
  const [decisionTrailCrop, setDecisionTrailCrop] = useState(null)
  const [isLoading, setIsLoading] = useState(false)
  const [error, setError] = useState(null)
  const displayError = externalError || error
  const showLoading = isLoading || externalLoading

  // Check if mobile
  useEffect(() => {
    const checkMobile = () => {
      setOrientation(window.innerWidth < 768 ? 'vertical' : 'horizontal')
    }
    checkMobile()
    window.addEventListener('resize', checkMobile)
    return () => window.removeEventListener('resize', checkMobile)
  }, [])

  const agents = useMemo(() => {
    if (!data?.agents) return []
    // Ensure agents are in correct order
    const agentMap = new Map(data.agents.map(a => [a.id, a]))
    return AGENT_ORDER.map(id => agentMap.get(id)).filter(Boolean)
  }, [data])

  const hasData = agents.length > 0
  const hasError = agents.some(a => a.status === 'failed')
  const allCompleted = agents.length === AGENT_ORDER.length && agents.every(a => a.status === 'completed')

  const handleRefresh = async () => {
    if (!farmId) return
    setIsLoading(true)
    setError(null)
    try {
      // In a real implementation, this would call the API
      // For now, we'll just trigger a re-fetch from parent
      if (onFarmSelect) onFarmSelect(farmId)
    } catch (err) {
      setError(err.message)
    } finally {
      setIsLoading(false)
    }
  }

  const hasCriticalIssues = agents.some(a => a.status === 'failed' || (a.outputs && a.outputs.some(o => o.risk_level === 'high')))

  return (
    <div className={`space-y-6 ${className}`} role="region" aria-label="Five-Agent Decision Pipeline">
      {/* Header & Controls */}
      <GlassCard className="p-5 space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4 border-b border-white/5 pb-4">
          <div>
            <h3 className="font-bold text-primary text-base flex items-center gap-2">
              <span>🤖</span>
              <span>{t('research.pipeline.visualizer.title') || 'Five-Agent Decision Pipeline'}</span>
            </h3>
            <p className="text-xs text-muted/70 mt-1">
              {t('research.pipeline.visualizer.subtitle') || 'Interactive visualization of the sequential decision pipeline from sensor data to crop recommendation'}
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            {/* Farm Selector */}
            {availableFarms && availableFarms.length > 0 && (
              <select
                value={farmId || ''}
                onChange={(e) => onFarmSelect?.(e.target.value || null)}
                className="input-field text-xs py-1.5 px-2.5 w-auto min-w-[180px]"
              >
                <option value="">{t('research.pipeline.visualizer.selectFarm') || 'Select a farm...'}</option>
                {availableFarms.map(farm => (
                  <option key={farm.farm_id} value={farm.farm_id}>
                    {farm.farm_name || farm.farm_id}
                  </option>
                ))}
              </select>
            )}
            
            <button
              type="button"
              onClick={handleRefresh}
              disabled={showLoading || !farmId}
              className="px-3 py-1.5 rounded-xl text-xs font-semibold bg-white/10 hover:bg-white/15 text-primary border border-white/10 transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
            >
              {showLoading ? t('research.pipeline.visualizer.loading') : (t('research.pipeline.visualizer.refresh') || 'Refresh')}
            </button>
            
            <DataSourceBadge type="simulated" size="sm" />
          </div>
        </div>

        {data?.is_demo && data?.fallback_reason && (
          <div role="status" className="p-3 rounded-xl bg-amber-950/30 border border-amber-500/30 text-xs text-amber-300">
            <span className="font-bold">⚠️ {t('research.pipeline.visualizer.demoData') || 'Demonstration data'}: </span>
            {data.fallback_reason}
          </div>
        )}

        {/* Pipeline Architecture Note */}
        <div className="p-3 rounded-xl bg-amber-950/30 border border-amber-500/30 text-xs text-amber-300">
          <span className="font-bold">⚠️ {t('research.pipeline.visualizer.architectureNote') || 'Architecture Note'}: </span>
          {t('research.pipeline.visualizer.architectureDescription') || 'This is a sequential orchestration pipeline, not independent autonomous agents. Each agent executes in order, passing outputs as context to the next. The pipeline is deterministic and rule-based with ML blending.'}
        </div>
      </GlassCard>

      {/* Quality Warning Banner */}
      <QualityWarningBanner
        visible={hasCriticalIssues && allCompleted}
        message={t('research.pipeline.visualizer.warningBanner') || 'Recommendation confidence is reduced because one or more agents reported issues or high risk factors.'}
      />

      {/* Pipeline Visualization */}
      <GlassCard className="p-5 space-y-4">
        {showLoading && (
          <div className="flex flex-col items-center justify-center min-h-[200px] p-6 space-y-4">
            <LoadingSpinner message={t('research.pipeline.visualizer.loadingPipeline')} size="lg" />
            <p className="text-xs text-muted/60 font-mono">Executing pipeline trace...</p>
          </div>
        )}

        {displayError && (
          <ErrorBanner message={displayError} onRetry={handleRefresh} />
        )}

        {!showLoading && !displayError && !hasData && (
          <div className="flex flex-col items-center justify-center min-h-[200px] p-6 space-y-4 text-center">
            <span className="text-4xl">🤖</span>
            <h4 className="font-bold text-primary">{t('research.pipeline.visualizer.noData') || 'No Pipeline Data'}</h4>
            <p className="text-xs text-muted/60 max-w-md">
              {t('research.pipeline.visualizer.noDataDescription') || 'Select a farm from the dropdown above to see the pipeline execution trace with per-agent timing, inputs, outputs, and confidence scores.'}
            </p>
          </div>
        )}

        {!showLoading && !displayError && hasData && (
          <>
            {/* Pipeline Flow */}
            <div className={`overflow-x-auto pb-2 ${orientation === 'horizontal' ? 'min-w-max' : ''}`}>
              <div className={`flex items-center gap-2 ${orientation === 'horizontal' ? 'min-w-max' : 'flex-col'} px-2 py-2`}>
                {agents.map((agent, index) => (
                  <PipelineAgentNode
                    key={agent.id}
                    agent={agent}
                    index={index}
                    totalAgents={agents.length}
                    isSelected={selectedAgentId === agent.id}
                    onSelect={setSelectedAgentId}
                    orientation={orientation}
                    t={t}
                  />
                ))}
              </div>
            </div>

            {/* Pipeline Summary Stats */}
            {allCompleted && (
              <div className="grid grid-cols-2 md:grid-cols-5 gap-3 pt-4 border-t border-white/5">
                <div className="p-3 rounded-xl bg-white/[0.02] border border-white/5 text-center">
                  <div className="text-2xl font-bold font-mono text-green-400">{agents.reduce((sum, a) => sum + a.duration_ms, 0)}ms</div>
                  <div className="text-[10px] text-muted/60 uppercase tracking-wider">{t('research.pipeline.visualizer.totalDuration') || 'Total Duration'}</div>
                </div>
                <div className="p-3 rounded-xl bg-white/[0.02] border border-white/5 text-center">
                  <div className="text-2xl font-bold font-mono text-primary">{agents.length}/5</div>
                  <div className="text-[10px] text-muted/60 uppercase tracking-wider">{t('research.pipeline.visualizer.agentsCompleted') || 'Agents Completed'}</div>
                </div>
                <div className="p-3 rounded-xl bg-white/[0.02] border border-white/5 text-center">
                  <div className="text-2xl font-bold font-mono text-gold-400">{data.recommendations_count || 0}</div>
                  <div className="text-[10px] text-muted/60 uppercase tracking-wider">{t('research.pipeline.visualizer.recommendationsGenerated') || 'Recommendations'}</div>
                </div>
                <div className="p-3 rounded-xl bg-white/[0.02] border border-white/5 text-center">
                  <div className="text-2xl font-bold font-mono text-sky-400">{data.total_crops_evaluated || 0}</div>
                  <div className="text-[10px] text-muted/60 uppercase tracking-wider">{t('research.pipeline.visualizer.cropsEvaluated') || 'Crops Evaluated'}</div>
                </div>
                <div className="p-3 rounded-xl bg-white/[0.02] border border-white/5 text-center">
                  <div className="text-2xl font-bold font-mono text-emerald-400">
                    {agents.every(a => a.confidence === 'high') ? 'High' : agents.some(a => a.confidence === 'low') ? 'Low' : 'Medium'}
                  </div>
                  <div className="text-[10px] text-muted/60 uppercase tracking-wider">{t('research.pipeline.visualizer.overallConfidence') || 'Overall Confidence'}</div>
                </div>
              </div>
            )}

            {/* Decision Trail Panel */}
            <DecisionTrailPanel
              data={data}
              agents={agents}
              selectedCrop={decisionTrailCrop}
              onCropSelect={setDecisionTrailCrop}
              t={t}
            />
          </>
        )}
      </GlassCard>

      {/* Mobile Orientation Toggle */}
      {orientation === 'vertical' && (
        <div className="text-center text-xs text-muted/60">
          {t('research.pipeline.visualizer.mobileHint') || 'Vertical layout active on mobile. Rotate device for horizontal pipeline view.'}
        </div>
      )}
    </div>
  )
}

// Simple GlassCard inline for this component
function GlassCard({ children, className = '' }) {
  return (
    <div className={`rounded-2xl backdrop-blur-xl border border-white/5 bg-white/[0.02] ${className}`}>
      {children}
    </div>
  )
}