import { useLanguage } from '../../context/LanguageContext'

export default function PipelineExecutionController({ 
  executionState, 
  onRun, 
  onReRun, 
  selectedFarmId, 
  availableFarms,
  t,
  pipelineData,
}) {
  const isIdle = executionState === 'idle'
  const isRunning = executionState === 'running'
  const isCompleted = executionState === 'completed'
  const isFailed = executionState === 'failed'
  const hasFarm = selectedFarmId && availableFarms.length > 0

  if (isIdle && !pipelineData) {
    return (
      <div className="flex flex-col sm:flex-row items-center justify-between gap-3 p-4 rounded-xl bg-white/5 border border-white/10">
        <div className="flex items-center gap-3">
          <span className="text-2xl">🚀</span>
          <div>
            <h3 className="font-bold text-primary text-sm">{t('research.pipeline.visualizer.page.controls.runPipeline') || 'Run Pipeline'}</h3>
            <p className="text-xs text-muted/60">
              {t('research.pipeline.visualizer.page.description') || 'Watch the sequential pipeline execute live. See how each agent processes your farm data and contributes to the final recommendation.'}
            </p>
          </div>
        </div>
        <button
          type="button"
          onClick={() => onRun(selectedFarmId)}
          disabled={!hasFarm}
          className="px-4 py-2 rounded-xl font-semibold bg-green-600 hover:bg-green-500 text-white transition-colors disabled:opacity-50 disabled:cursor-not-allowed flex items-center gap-2"
        >
          <span>▶️</span>
          <span>{t('research.pipeline.visualizer.page.controls.runPipeline') || 'Run Pipeline'}</span>
        </button>
      </div>
    )
  }

  if (isRunning) {
    return (
      <div className="p-4 rounded-xl bg-sky-500/10 border border-sky-500/30">
        <div className="flex items-center gap-3 mb-3">
          <span className="text-2xl animate-bounce">⚙️</span>
          <div>
            <h3 className="font-bold text-sky-300 text-sm">{t('research.pipeline.visualizer.page.execution.starting') || 'Pipeline Running...'}</h3>
            <p className="text-xs text-muted/60">Agents executing sequentially...</p>
          </div>
        </div>
        <div className="h-2 bg-white/10 rounded-full overflow-hidden">
          <motion.div
            className="h-full bg-gradient-to-r from-sky-500 to-green-500 rounded-full"
            animate={{ width: '100%' }}
            transition={{ duration: 2, ease: 'easeInOut' }}
            style={{ width: '0%' }}
          />
        </div>
        <p className="text-xs text-sky-400 mt-2 text-center font-mono">
          {t('research.pipeline.visualizer.page.execution.agentRunning', { n: '...' }) || 'Processing agents...'}
        </p>
      </div>
    )
  }

  if (isCompleted || isFailed || pipelineData) {
    return (
      <div className="flex flex-wrap items-center justify-between gap-3 p-4 rounded-xl bg-white/5 border border-white/10">
        <div className="flex items-center gap-3">
          <span className="text-2xl">{isFailed ? '❌' : '✅'}</span>
          <div>
            <h3 className="font-bold text-sm">
              {isFailed 
                ? (t('research.pipeline.visualizer.page.execution.failed') || 'Pipeline Failed')
                : (t('research.pipeline.visualizer.page.execution.completed') || 'Pipeline Completed')}
            </h3>
            <p className="text-xs text-muted/60">
              {pipelineData?.total_duration_ms 
                ? t('research.pipeline.visualizer.page.execution.completed', { total: pipelineData.total_duration_ms })?.replace('{total}', pipelineData.total_duration_ms)
                : `${pipelineData?.agents?.reduce((sum, a) => sum + a.duration_ms, 0) || 0}ms total`}
            </p>
          </div>
        </div>
        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={onReRun}
            className="px-3 py-1.5 rounded-xl text-xs font-semibold bg-white/10 hover:bg-white/15 text-primary border border-white/10 transition-colors flex items-center gap-1"
          >
            <span>🔄</span>
            <span>{t('research.pipeline.visualizer.page.controls.reRun') || 'Re-run'}</span>
          </button>
        </div>
      </div>
    )
  }

  return null
}