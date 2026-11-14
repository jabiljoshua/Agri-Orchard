import { useLanguage } from '../../context/LanguageContext'

export default function PipelineSummaryStats({ data, agents, t }) {
  if (!data || !agents?.length) return null

  const allCompleted = agents.length === 5 && agents.every(a => a.status === 'completed')
  const totalDuration = agents.reduce((sum, a) => sum + (a.duration_ms || 0), 0)
  const recommendationsCount = data.recommendations_count || data.recommendations?.length || 0
  const cropsEvaluated = data.total_crops_evaluated || 0
  
  const confidences = agents.map(a => a.confidence?.toLowerCase()).filter(Boolean)
  const overallConfidence = confidences.every(c => c === 'high') ? 'high' : 
                           confidences.some(c => c === 'low') ? 'low' : 'medium'

  const confidenceLabels = {
    high: t('research.pipeline.visualizer.confidence.high') || 'High',
    medium: t('research.pipeline.visualizer.confidence.medium') || 'Medium',
    low: t('research.pipeline.visualizer.confidence.low') || 'Low',
  }

  const confidenceColors = {
    high: 'text-green-400',
    medium: 'text-amber-400',
    low: 'text-rose-400',
  }

  return (
    <div className="grid grid-cols-2 md:grid-cols-5 gap-3 pt-4 border-t border-white/5">
      <div className="p-3 rounded-xl bg-white/[0.02] border border-white/5 text-center">
        <div className="text-2xl font-bold font-mono text-green-400">{totalDuration}ms</div>
        <div className="text-[10px] text-muted/60 uppercase tracking-wider">
          {t('research.pipeline.visualizer.totalDuration') || 'Total Duration'}
        </div>
      </div>
      <div className="p-3 rounded-xl bg-white/[0.02] border border-white/5 text-center">
        <div className="text-2xl font-bold font-mono text-primary">{agents.length}/5</div>
        <div className="text-[10px] text-muted/60 uppercase tracking-wider">
          {t('research.pipeline.visualizer.agentsCompleted') || 'Agents Completed'}
        </div>
      </div>
      <div className="p-3 rounded-xl bg-white/[0.02] border border-white/5 text-center">
        <div className="text-2xl font-bold font-mono text-gold-400">{recommendationsCount}</div>
        <div className="text-[10px] text-muted/60 uppercase tracking-wider">
          {t('research.pipeline.visualizer.recommendationsGenerated') || 'Recommendations'}
        </div>
      </div>
      <div className="p-3 rounded-xl bg-white/[0.02] border border-white/5 text-center">
        <div className="text-2xl font-bold font-mono text-sky-400">{cropsEvaluated}</div>
        <div className="text-[10px] text-muted/60 uppercase tracking-wider">
          {t('research.pipeline.visualizer.cropsEvaluated') || 'Crops Evaluated'}
        </div>
      </div>
      <div className="p-3 rounded-xl bg-white/[0.02] border border-white/5 text-center">
        <div className={`text-2xl font-bold font-mono ${confidenceColors[overallConfidence] || 'text-gold-400'}`}>
          {confidenceLabels[overallConfidence] || overallConfidence}
        </div>
        <div className="text-[10px] text-muted/60 uppercase tracking-wider">
          {t('research.pipeline.visualizer.overallConfidence') || 'Overall Confidence'}
        </div>
      </div>

      {allCompleted && (
        <div className="md:col-span-5 p-3 rounded-xl bg-green-500/10 border border-green-500/30 text-center text-xs text-green-300">
          <span className="font-bold">✅ </span>
          {t('research.pipeline.visualizer.page.summary.note') || 'All agents completed successfully. Pipeline type: Sequential Orchestration Pipeline. Agents execute sequentially in a deterministic pipeline; not autonomous agents.'}
        </div>
      )}
    </div>
  )
}