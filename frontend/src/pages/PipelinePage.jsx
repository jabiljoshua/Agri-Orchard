import { useState, useEffect, useCallback, useMemo, useRef } from 'react'
import { motion, AnimatePresence } from 'framer-motion'
import { useLanguage } from '../context/LanguageContext'
import { fetchPipelineExecution } from '../services/transparencyService'
import { getMyFarms } from '../services/farmApi'
import GlassCard from '../components/common/GlassCard'
import LoadingSpinner from '../components/common/LoadingSpinner'
import ErrorBanner from '../components/common/ErrorBanner'
import EmptyState from '../components/common/EmptyState'
import RealTimePipelineVisualizer from '../components/pipeline/RealTimePipelineVisualizer'
import EnhancedDecisionTrailPanel from '../components/pipeline/EnhancedDecisionTrailPanel'
import AgentComparisonView from '../components/pipeline/AgentComparisonView'
import PipelineExecutionController from '../components/pipeline/PipelineExecutionController'
import PipelineSummaryStats from '../components/pipeline/PipelineSummaryStats'

export default function PipelinePage({ farmId: initialFarmId }) {
  const { t } = useLanguage()
  const [pipelineData, setPipelineData] = useState(null)
  const [availableFarms, setAvailableFarms] = useState([])
  const [selectedFarmId, setSelectedFarmId] = useState(initialFarmId || null)
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState(null)
  const [executionState, setExecutionState] = useState('idle')
  const [selectedCrop, setSelectedCrop] = useState(null)
  const [selectedCropsForComparison, setSelectedCropsForComparison] = useState([])
  const [activeSection, setActiveSection] = useState('pipeline') // pipeline | trail | comparison
  const runIdRef = useRef(0)

  useEffect(() => () => {
    runIdRef.current += 1
  }, [])

  const loadFarms = useCallback(async () => {
    try {
      const res = await getMyFarms()
      const list = res.farms || res.data || res || []
      setAvailableFarms(list)
      setSelectedFarmId((current) => {
        if (current && list.some((farm) => farm.farm_id === current)) return current
        const activeFarm = list.find(f => f.is_active === true)
        return activeFarm ? activeFarm.farm_id : list[0]?.farm_id || null
      })
    } catch (err) {
      console.error('Failed to load farms:', err)
    }
  }, [])

  useEffect(() => {
    loadFarms()
  }, [loadFarms])

  useEffect(() => {
    if (initialFarmId) setSelectedFarmId(initialFarmId)
  }, [initialFarmId])

  const runPipeline = async (farmId) => {
    if (!farmId) {
      setError(t('research.pipeline.visualizer.page.controls.farmRequired') || 'Please select a farm')
      return
    }
    const runId = ++runIdRef.current
    setExecutionState('running')
    setError(null)
    setPipelineData(null)
    try {
      const data = await fetchPipelineExecution(farmId)
      if (runId !== runIdRef.current) return
      if (data?.error) throw new Error(data.error)
      setPipelineData(data)
      setExecutionState('completed')
      // Auto-select first crop and first two crops for comparison
      const recs = extractRecommendations(data)
      if (recs.length > 0) {
        setSelectedCrop(recs[0].crop_name)
        setSelectedCropsForComparison(recs.slice(0, 2).map(r => r.crop_name))
      }
    } catch (err) {
      if (runId !== runIdRef.current) return
      console.error('Pipeline execution failed:', err)
      setError(err.message || 'Pipeline execution failed')
      setExecutionState('failed')
    }
  }

  const handleFarmChange = (farmId) => {
    setSelectedFarmId(farmId)
    setPipelineData(null)
    setExecutionState('idle')
    setSelectedCrop(null)
    setSelectedCropsForComparison([])
  }

  const handleReRun = () => {
    if (selectedFarmId) {
      runPipeline(selectedFarmId)
    }
  }

  // Extract recommendations from pipeline data — handles multiple response shapes
  const extractRecommendations = (data) => {
    if (data?.recommendations?.length > 0) return data.recommendations.map((rec, idx) => ({ ...rec, rank: idx + 1 }))
    const recAgent = data?.agents?.find(a => a.id === 'recommendation')
    if (recAgent?.outputs?.[0]?.recommendations) {
      return recAgent.outputs[0].recommendations.map((rec, idx) => ({ ...rec, rank: idx + 1 }))
    }
    return []
  }

  const hasData = pipelineData?.agents?.length > 0
  const hasError = pipelineData?.agents?.some(a => a.status === 'failed')
  const allCompleted = pipelineData?.agents?.length === 5 && pipelineData?.agents?.every(a => a.status === 'completed')
  const isPartial = hasData && !allCompleted && executionState !== 'running'

  const crops = useMemo(() => {
    if (!pipelineData) return []
    return extractRecommendations(pipelineData)
  }, [pipelineData])

  const isRunning = executionState === 'running'

  const SECTION_TABS = [
    { id: 'pipeline', label: t('research.pipeline.visualizer.tabs.pipeline') || 'Pipeline View', icon: '🔗' },
    { id: 'trail', label: t('research.pipeline.visualizer.tabs.trail') || 'Decision Trail', icon: '🎯' },
    { id: 'comparison', label: t('research.pipeline.visualizer.tabs.comparison') || 'Crop Comparison', icon: '📊' },
  ]

  return (
    <div className="space-y-6" role="region" aria-label="Five-Agent Decision Pipeline">
      {/* Page Header */}
      <motion.div initial={{ opacity: 0, y: -10 }} animate={{ opacity: 1, y: 0 }} className="space-y-4">
        <GlassCard className="p-5 space-y-4">
          <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4 border-b border-white/5 pb-4">
            <div>
              <h1 className="font-bold text-primary text-lg flex items-center gap-2">
                <span>🤖</span>
                <span>{t('research.pipeline.visualizer.page.title') || 'Five-Agent Decision Pipeline'}</span>
              </h1>
              <p className="text-xs text-muted/70 mt-1">
                {t('research.pipeline.visualizer.page.subtitle') || 'Real-time execution trace with per-agent scores, decision trails, and crop comparison'}
              </p>
            </div>
            <div className="flex flex-wrap items-center gap-2">
              {availableFarms.length > 0 && (
                <select
                  value={selectedFarmId || ''}
                  onChange={(e) => handleFarmChange(e.target.value || null)}
                  disabled={isRunning}
                  className="input-field text-xs py-1.5 px-2.5 w-auto min-w-[180px] disabled:opacity-50"
                  aria-label={t('research.pipeline.visualizer.page.controls.selectFarm') || 'Select Farm'}
                >
                  <option value="">{t('research.pipeline.visualizer.page.controls.selectFarm') || 'Select a farm...'}</option>
                  {availableFarms.map(farm => (
                    <option key={farm.farm_id} value={farm.farm_id}>
                      {farm.farm_name || farm.farm_id}
                    </option>
                  ))}
                </select>
              )}
            </div>
          </div>

          <div className="p-3 rounded-xl bg-amber-950/30 border border-amber-500/30 text-xs text-amber-300">
            <span className="font-bold">⚠️ {t('research.pipeline.visualizer.architectureNote') || 'Architecture Note'}: </span>
            {t('research.pipeline.visualizer.architectureDescription') || 'This is a sequential orchestration pipeline, not independent autonomous agents. Each agent executes in order, passing outputs as context to the next. The pipeline is deterministic and rule-based with ML blending.'}
          </div>
        </GlassCard>

        {/* Execution Controller */}
        <PipelineExecutionController
          executionState={executionState}
          onRun={runPipeline}
          onReRun={handleReRun}
          selectedFarmId={selectedFarmId}
          availableFarms={availableFarms}
          t={t}
          pipelineData={pipelineData}
        />

        {error && (
          <ErrorBanner message={error} onRetry={handleReRun} />
        )}

        {pipelineData?.is_demo && (
          <div role="status" className="p-3 rounded-xl bg-amber-950/20 border border-amber-500/20 text-xs text-amber-300 flex items-center gap-2">
            <span className="text-base">⚠️</span>
            <span>{pipelineData.fallback_reason || 'Live pipeline data unavailable; showing demonstration data.'}</span>
          </div>
        )}

        {/* Partial completion warning */}
        {isPartial && (
          <div className="p-3 rounded-xl bg-amber-950/20 border border-amber-500/20 text-xs text-amber-300 flex items-center gap-2">
            <span className="text-base">⚡</span>
            <span>
              <strong>Partial Results:</strong> Only {pipelineData.agents.filter(a => a.status === 'completed').length} of 5 agents completed successfully.
              {hasError && ' One or more agents encountered errors.'} Results shown are based on available data.
            </span>
          </div>
        )}

        {/* Pipeline Visualization */}
        <GlassCard className="p-5 space-y-4">
          {!hasData && executionState === 'idle' && (
            <EmptyState
              icon="🤖"
              title={t('research.pipeline.visualizer.noData') || 'No Pipeline Data'}
              description={t('research.pipeline.visualizer.noDataDescription') || 'Select a farm and click Run Pipeline to see the execution trace with per-agent timing, inputs, outputs, and confidence scores.'}
              actionLabel={t('research.pipeline.visualizer.page.controls.runPipeline') || 'Run Pipeline'}
              onAction={handleReRun}
              disabled={!selectedFarmId}
            />
          )}

          {executionState === 'running' && !hasData && (
            <div className="flex flex-col items-center justify-center min-h-[200px] p-6 space-y-4">
              <LoadingSpinner message={t('research.pipeline.visualizer.page.execution.starting') || 'Starting pipeline execution...'} size="lg" />
              <p className="text-xs text-muted/60 font-mono">Initializing agents...</p>
            </div>
          )}

          {hasData && (
            <>
              {/* Section Tabs */}
              <div className="flex items-center gap-2 border-b border-white/10 pb-3">
                {SECTION_TABS.map(tab => (
                  <button
                    key={tab.id}
                    type="button"
                    onClick={() => setActiveSection(tab.id)}
                    className={`px-3 py-1.5 rounded-xl text-xs font-medium transition-all duration-200 flex items-center gap-1.5 ${
                      activeSection === tab.id
                        ? 'bg-green-500/20 border border-green-500/30 text-green-300 ring-1 ring-green-500/20'
                        : 'bg-white/5 border border-white/10 text-muted/70 hover:text-primary hover:border-white/25'
                    }`}
                    aria-pressed={activeSection === tab.id}
                  >
                    <span aria-hidden="true">{tab.icon}</span>
                    <span>{tab.label}</span>
                  </button>
                ))}
              </div>

              {/* Active Section Content */}
              <AnimatePresence mode="wait">
                {activeSection === 'pipeline' && (
                  <motion.div
                    key="pipeline"
                    initial={{ opacity: 0, y: 5 }}
                    animate={{ opacity: 1, y: 0 }}
                    exit={{ opacity: 0, y: -5 }}
                    transition={{ duration: 0.2 }}
                    className="space-y-4"
                  >
                    <RealTimePipelineVisualizer
                      data={pipelineData}
                      agents={pipelineData.agents}
                      executionState={executionState}
                      selectedAgentId={null}
                      onAgentSelect={() => {}}
                      t={t}
                    />

                    <PipelineSummaryStats
                      data={pipelineData}
                      agents={pipelineData.agents}
                      t={t}
                    />
                  </motion.div>
                )}

                {activeSection === 'trail' && (
                  <motion.div
                    key="trail"
                    initial={{ opacity: 0, y: 5 }}
                    animate={{ opacity: 1, y: 0 }}
                    exit={{ opacity: 0, y: -5 }}
                    transition={{ duration: 0.2 }}
                  >
                    <EnhancedDecisionTrailPanel
                      data={pipelineData}
                      agents={pipelineData.agents}
                      crops={crops}
                      selectedCrop={selectedCrop}
                      onCropSelect={setSelectedCrop}
                      t={t}
                    />
                  </motion.div>
                )}

                {activeSection === 'comparison' && (
                  <motion.div
                    key="comparison"
                    initial={{ opacity: 0, y: 5 }}
                    animate={{ opacity: 1, y: 0 }}
                    exit={{ opacity: 0, y: -5 }}
                    transition={{ duration: 0.2 }}
                  >
                    <AgentComparisonView
                      data={pipelineData}
                      agents={pipelineData.agents}
                      crops={crops}
                      selectedCrops={selectedCropsForComparison}
                      onCropsChange={setSelectedCropsForComparison}
                      t={t}
                    />
                  </motion.div>
                )}
              </AnimatePresence>
            </>
          )}
        </GlassCard>
      </motion.div>
    </div>
  )
}