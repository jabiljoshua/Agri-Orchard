import { useState, useEffect, useMemo } from 'react'
import { motion, AnimatePresence } from 'framer-motion'
import { useLanguage } from '../../context/LanguageContext'
import PipelineAgentNode from '../../components/transparency/PipelineAgentNode'
import QualityWarningBanner from '../../components/common/QualityWarningBanner'

const AGENT_ORDER = ['location', 'suitability', 'yield', 'disease', 'recommendation']

const CONTEXT_DESCRIPTIONS = {
  'location→suitability': 'Enriched location data: climate type, avg temperature, humidity, rainfall, typical season, and regional crop catalog',
  'suitability→yield': 'Per-crop suitability scores (climate, soil, water) plus ML probabilities from XGBoost classifier',
  'yield→disease': 'Yield predictions (t/acre, min/max range), revenue estimates, and cost projections per crop',
  'disease→recommendation': 'Disease risk levels, risk scores, pathogen lists, and preventive measures per crop',
}

function ContextArrow({ fromId, toId, orientation, index, t }) {
  const key = `${fromId}→${toId}`
  const description = CONTEXT_DESCRIPTIONS[key] || t('research.pipeline.visualizer.contextDescription') || 'Outputs passed as context'
  const [showTooltip, setShowTooltip] = useState(false)

  if (orientation === 'vertical') {
    return (
      <div className="flex flex-col items-center py-1 relative group">
        <motion.div
          initial={{ opacity: 0, scaleY: 0 }}
          animate={{ opacity: 1, scaleY: 1 }}
          transition={{ delay: index * 0.1 + 0.3, duration: 0.3 }}
          className="w-0.5 h-8 bg-gradient-to-b from-white/20 to-white/10 relative"
        >
          {/* Arrow head */}
          <div className="absolute -bottom-1 left-1/2 -translate-x-1/2 w-0 h-0 border-l-[4px] border-r-[4px] border-t-[6px] border-l-transparent border-r-transparent border-t-white/20" />
        </motion.div>
        <button
          type="button"
          className="mt-1 px-2 py-0.5 rounded text-[9px] font-mono text-muted/50 bg-white/[0.02] border border-white/5 hover:bg-white/[0.05] hover:text-muted/70 transition-all cursor-help"
          onClick={() => setShowTooltip(!showTooltip)}
          aria-label="Show context passed between agents"
        >
          context →
        </button>
        <AnimatePresence>
          {showTooltip && (
            <motion.div
              initial={{ opacity: 0, y: -5 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -5 }}
              className="absolute top-full mt-1 left-1/2 -translate-x-1/2 w-64 p-3 rounded-xl bg-olive-950/95 border border-white/15 shadow-xl z-30 backdrop-blur-xl"
            >
              <div className="text-[10px] text-gold-400 font-bold uppercase tracking-wider mb-1">Context Passed</div>
              <p className="text-[10px] text-primary/80 leading-relaxed">{description}</p>
              <div className="mt-2 text-[9px] text-muted/40 font-mono">
                {fromId} → {toId}
              </div>
            </motion.div>
          )}
        </AnimatePresence>
      </div>
    )
  }

  // Horizontal arrow
  return (
    <div className="flex items-center relative group mx-1">
      <motion.div
        initial={{ opacity: 0, scaleX: 0 }}
        animate={{ opacity: 1, scaleX: 1 }}
        transition={{ delay: index * 0.1 + 0.3, duration: 0.3 }}
        className="h-0.5 w-8 bg-gradient-to-r from-white/20 to-white/10 relative"
      >
        {/* Arrow head */}
        <div className="absolute -right-1 top-1/2 -translate-y-1/2 w-0 h-0 border-t-[4px] border-b-[4px] border-l-[6px] border-t-transparent border-b-transparent border-l-white/20" />
      </motion.div>
      <button
        type="button"
        className="ml-1 px-1.5 py-0.5 rounded text-[8px] font-mono text-muted/40 hover:text-muted/60 transition-colors cursor-help"
        onClick={() => setShowTooltip(!showTooltip)}
        aria-label="Show context passed between agents"
        title={description}
      >
        ctx
      </button>
      <AnimatePresence>
        {showTooltip && (
          <motion.div
            initial={{ opacity: 0, y: 5 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -5 }}
            className="absolute top-full mt-2 left-1/2 -translate-x-1/2 w-64 p-3 rounded-xl bg-olive-950/95 border border-white/15 shadow-xl z-30 backdrop-blur-xl"
          >
            <div className="text-[10px] text-gold-400 font-bold uppercase tracking-wider mb-1">Context Passed</div>
            <p className="text-[10px] text-primary/80 leading-relaxed">{description}</p>
            <div className="mt-2 text-[9px] text-muted/40 font-mono">
              {fromId} → {toId}
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  )
}

export default function RealTimePipelineVisualizer({ 
  data, 
  agents: propsAgents,
  executionState = 'idle',
  selectedAgentId,
  onAgentSelect,
  t,
}) {
  const [orientation, setOrientation] = useState('horizontal')

  useEffect(() => {
    const checkMobile = () => {
      setOrientation(window.innerWidth < 768 ? 'vertical' : 'horizontal')
    }
    checkMobile()
    window.addEventListener('resize', checkMobile)
    return () => window.removeEventListener('resize', checkMobile)
  }, [])

  const agents = useMemo(() => {
    const sourceAgents = propsAgents || data?.agents || []
    if (!sourceAgents.length) return []
    const agentMap = new Map(sourceAgents.map(a => [a.id, a]))
    return AGENT_ORDER.map(id => agentMap.get(id)).filter(Boolean)
  }, [data, propsAgents])

  const hasData = agents.length > 0
  const hasError = agents.some(a => a.status === 'failed')
  const allCompleted = agents.length === AGENT_ORDER.length && agents.every(a => a.status === 'completed')
  const hasCriticalIssues = agents.some(a => a.status === 'failed' || (a.outputs && a.outputs.some(o => o.risk_level === 'high')))

  const getCurrentAgentIndex = () => {
    if (executionState !== 'running') return -1
    return agents.findIndex(a => a.status === 'running' || a.status === 'pending')
  }

  return (
    <div className={`space-y-6 ${orientation === 'horizontal' ? '' : ''}`} role="region" aria-label="Five-Agent Decision Pipeline">
      <QualityWarningBanner
        visible={hasCriticalIssues && allCompleted}
        message={t('research.pipeline.visualizer.warningBanner') || 'Recommendation confidence is reduced because one or more agents reported issues or high risk factors.'}
      />

      <div className={`overflow-x-auto pb-2 ${orientation === 'horizontal' ? 'min-w-max' : ''}`}>
        <div className={`flex items-center ${orientation === 'horizontal' ? 'min-w-max px-2 py-2' : 'flex-col px-2 py-2'}`}>
          {agents.map((agent, index) => {
            const isCurrent = executionState === 'running' && index === getCurrentAgentIndex()
            const isCompleted = agent.status === 'completed'
            const isPending = agent.status === 'pending' || (executionState === 'running' && index > getCurrentAgentIndex())
            
            let displayStatus = agent.status
            if (executionState === 'running') {
              if (index < getCurrentAgentIndex()) displayStatus = 'completed'
              else if (index === getCurrentAgentIndex()) displayStatus = 'running'
              else displayStatus = 'pending'
            }

            return (
              <div key={agent.id} className={`flex ${orientation === 'horizontal' ? 'items-center' : 'flex-col items-center'}`}>
                <PipelineAgentNode
                  agent={{ ...agent, status: displayStatus }}
                  index={index}
                  totalAgents={agents.length}
                  isSelected={selectedAgentId === agent.id}
                  onSelect={onAgentSelect}
                  orientation={orientation}
                  t={t}
                  isCurrent={isCurrent}
                  isAnimating={executionState === 'running' && index <= getCurrentAgentIndex()}
                />
                {/* Context arrow between agents */}
                {index < agents.length - 1 && (
                  <ContextArrow
                    fromId={agent.id}
                    toId={agents[index + 1].id}
                    orientation={orientation}
                    index={index}
                    t={t}
                  />
                )}
              </div>
            )
          })}
        </div>
      </div>

      {orientation === 'vertical' && (
        <div className="text-center text-xs text-muted/60">
          {t('research.pipeline.visualizer.mobileHint') || 'Vertical layout active on mobile. Rotate device for horizontal pipeline view.'}
        </div>
      )}
    </div>
  )
}