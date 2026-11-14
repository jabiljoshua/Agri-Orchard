import { useState } from 'react'
import { motion, AnimatePresence } from 'framer-motion'
import { useLanguage } from '../../context/LanguageContext'
import { DataSourceBadge } from '../common/InfoBanner'

const AGENT_CONFIG = {
  location: {
    icon: '📍',
    color: 'green',
    shortKey: 'research.pipeline.visualizer.step1Short',
    fullKey: 'research.pipeline.visualizer.step1',
    model: 'Rule Engine + Climatology Lookup',
    accentColor: '#52B788',
  },
  suitability: {
    icon: '🌱',
    color: 'emerald',
    shortKey: 'research.pipeline.visualizer.step2Short',
    fullKey: 'research.pipeline.visualizer.step2',
    model: 'XGBoost (40%) + Multi-Param Rules (60%)',
    accentColor: '#40916C',
  },
  yield: {
    icon: '📈',
    color: 'gold',
    shortKey: 'research.pipeline.visualizer.step3Short',
    fullKey: 'research.pipeline.visualizer.step3',
    model: 'Ridge Regression (70%) + Literature Baselines (30%)',
    accentColor: '#e5b826',
  },
  disease: {
    icon: '🛡️',
    color: 'terracotta',
    shortKey: 'research.pipeline.visualizer.step4Short',
    fullKey: 'research.pipeline.visualizer.step4',
    model: 'Gradient Boosting (40%) + Pathology Profiles (60%)',
    accentColor: '#d4501f',
  },
  recommendation: {
    icon: '🎯',
    color: 'sky',
    shortKey: 'research.pipeline.visualizer.step5Short',
    fullKey: 'research.pipeline.visualizer.step5',
    model: 'Multi-Criteria Constraint Solver & Explainer',
    accentColor: '#27a8bc',
  },
}

const COLOR_CLASSES = {
  green: { bg: 'bg-green-500/20', border: 'border-green-500/40', text: 'text-green-300', ring: 'ring-green-500/40' },
  emerald: { bg: 'bg-emerald-500/20', border: 'border-emerald-500/40', text: 'text-emerald-300', ring: 'ring-emerald-500/40' },
  gold: { bg: 'bg-amber-500/20', border: 'border-amber-500/40', text: 'text-amber-300', ring: 'ring-amber-500/40' },
  terracotta: { bg: 'bg-rose-500/20', border: 'border-rose-500/40', text: 'text-rose-300', ring: 'ring-rose-500/40' },
  sky: { bg: 'bg-sky-500/20', border: 'border-sky-500/40', text: 'text-sky-300', ring: 'ring-sky-500/40' },
}

const STATUS_CONFIG = {
  pending: { bg: 'bg-gray-500/20', text: 'text-gray-400', border: 'border-gray-500/30', icon: '⏳', label: 'research.pipeline.visualizer.status.pending' },
  running: { bg: 'bg-sky-500/20', text: 'text-sky-300', border: 'border-sky-500/30', icon: '⚙️', label: 'research.pipeline.visualizer.status.running' },
  completed: { bg: 'bg-green-500/20', text: 'text-green-300', border: 'border-green-500/30', icon: '✅', label: 'research.pipeline.visualizer.status.completed' },
  failed: { bg: 'bg-rose-500/20', text: 'text-rose-300', border: 'border-rose-500/30', icon: '❌', label: 'research.pipeline.visualizer.status.failed' },
  'not available': { bg: 'bg-gray-500/20', text: 'text-gray-400', border: 'border-gray-500/30', icon: '❓', label: 'research.pipeline.visualizer.status.notAvailable' },
}

function getStatusBadge(status, t) {
  const config = STATUS_CONFIG[status] || STATUS_CONFIG['not available']
  return (
    <span className={`px-1.5 py-0.5 rounded-full text-[10px] font-bold font-mono border ${config.border}`}>
      <span aria-hidden="true">{config.icon} </span>
      {t(config.label) || config.label}
    </span>
  )
}

export default function PipelineAgentNode({ 
  agent, 
  index, 
  totalAgents, 
  isSelected, 
  onSelect, 
  orientation = 'horizontal',
  t,
  isCurrent = false,
  isAnimating = false,
}) {
  const config = AGENT_CONFIG[agent.id] || { icon: '🤖', color: 'gold', shortKey: agent.id, fullKey: agent.id, model: 'Unknown' }
  const colors = COLOR_CLASSES[config.color] || COLOR_CLASSES.gold
  const [expanded, setExpanded] = useState(false)

  // Compute a display score from outputs if available
  const getDisplayScore = () => {
    if (agent.outputs && Array.isArray(agent.outputs) && agent.outputs.length > 0) {
      const firstOutput = agent.outputs[0]
      if (firstOutput.overall_score !== undefined) return `${firstOutput.overall_score}%`
      if (firstOutput.suitability !== undefined) return `${firstOutput.suitability}%`
      if (firstOutput.predicted_yield !== undefined) return `${firstOutput.predicted_yield} t/acre`
      if (firstOutput.risk_score !== undefined) return `Risk: ${firstOutput.risk_score}`
    }
    return t('research.pipeline.visualizer.notAvailable') || 'Not available'
  }

  const getConfidenceDisplay = () => {
    const conf = agent.confidence?.toLowerCase()
    if (!conf || conf === 'n/a') return t('research.pipeline.visualizer.notAvailable')
    const labels = {
      high: 'research.pipeline.visualizer.confidence.high',
      medium: 'research.pipeline.visualizer.confidence.medium',
      low: 'research.pipeline.visualizer.confidence.low',
    }
    return t(labels[conf] || conf)
  }

  const handleClick = () => {
    setExpanded(!expanded)
    if (!isSelected) onSelect(agent.id)
  }

  if (orientation === 'vertical') {
    return (
      <motion.div
        key={agent.id}
        initial={{ opacity: 0, y: 10 }}
        animate={{ opacity: 1, y: 0 }}
        className={`group ${isSelected ? 'ring-2 ring-gold-500/50' : ''} ${isCurrent ? 'ring-2 ring-sky-500/50' : ''}`}
      >
        <button
          type="button"
          onClick={handleClick}
          className={`w-full p-4 rounded-2xl border transition-all duration-300 flex items-center gap-4 ${
            isSelected
              ? `${colors.bg} ${colors.border} shadow-lg`
              : isCurrent
              ? `${colors.bg} ${colors.border} ring-2 ring-sky-500/50 animate-pulse`
              : 'bg-white/5 border-white/10 hover:border-white/30'
          }`}
          aria-pressed={isSelected}
          aria-expanded={expanded}
        >
          <div className={`w-12 h-12 rounded-xl flex items-center justify-center text-xl border-2 flex-shrink-0 ${
            isSelected ? `${colors.bg} ${colors.border}` : isCurrent ? `${colors.bg} ${colors.border} ring-2 ring-sky-500/50` : 'bg-white/5 border-white/10'
          }`}>
            <span aria-hidden="true" className={isAnimating && isCurrent ? 'animate-bounce' : ''}>{config.icon}</span>
          </div>
          <div className="flex-1 min-w-0 text-left">
            <div className="flex items-center gap-2 flex-wrap">
              <span className="text-xs uppercase tracking-wider font-bold text-gold-400 font-mono">
                {t('research.pipeline.visualizer.agentLabel') || 'Agent'} {index + 1}
              </span>
              <span className={`text-[10px] px-2 py-0.5 rounded-full border font-mono ${colors.bg} ${colors.border} ${colors.text}`}>
                {t(config.shortKey) || config.shortKey}
              </span>
              {isCurrent && (
                <span className="text-[10px] px-2 py-0.5 rounded-full border font-mono bg-sky-500/20 border-sky-500/40 text-sky-300 animate-pulse">
                  {t('research.pipeline.visualizer.status.running') || 'Running'}
                </span>
              )}
            </div>
            <h3 className="font-bold text-primary truncate mt-1">
              {t(config.fullKey) || config.fullKey}
            </h3>
            <div className="flex items-center gap-3 mt-2 text-[11px]">
              <span className="flex items-center gap-1 text-muted/70">
                <span>⏱️</span>
                {agent.duration_ms}ms
              </span>
              <span className="flex items-center gap-1">
                {getStatusBadge(agent.status, t)}
              </span>
            </div>
          </div>
          <div className="flex items-center gap-2 flex-shrink-0">
            <span className="text-primary font-mono text-sm">{getDisplayScore()}</span>
            <span className={`text-[10px] px-1.5 py-0.5 rounded border font-mono ${colors.bg} ${colors.border} ${colors.text}`}>
              {getConfidenceDisplay()}
            </span>
            <span className="text-muted/60 transition-transform duration-200" style={{ transform: expanded ? 'rotate(180deg)' : 'rotate(0deg)' }}>
              ▼
            </span>
          </div>
        </button>

        <AnimatePresence>
          {expanded && (
            <motion.div
              initial={{ opacity: 0, height: 0 }}
              animate={{ opacity: 1, height: 'auto' }}
              exit={{ opacity: 0, height: 0 }}
              className="mt-3 p-4 rounded-xl border bg-white/[0.02] animate-fade-in"
            >
              <AgentDetailPanel agent={agent} config={config} colors={colors} t={t} />
            </motion.div>
          )}
        </AnimatePresence>
      </motion.div>
    )
  }

  // Horizontal orientation
  return (
    <motion.div
      key={agent.id}
      initial={{ opacity: 0, y: 10 }}
      animate={{ opacity: 1, y: 0 }}
      className="relative flex flex-col items-center group"
    >
      <button
        type="button"
        onClick={handleClick}
        className={`relative z-10 w-20 h-20 rounded-2xl flex flex-col items-center justify-center transition-all duration-300 border-2 ${
          isSelected
            ? `${colors.bg} ${colors.border} scale-110 shadow-lg ring-2 ${colors.ring}`
            : isCurrent
            ? `${colors.bg} ${colors.border} scale-110 ring-2 ring-sky-500/50 animate-pulse`
            : 'bg-white/5 border-white/10 hover:border-white/30'
        }`}
        aria-pressed={isSelected}
        aria-expanded={expanded}
        aria-label={`Agent ${index + 1}: ${t(config.fullKey) || config.fullKey}`}
      >
        <span className="text-2xl mb-1" aria-hidden="true">{config.icon}</span>
        <span className="text-[10px] font-bold text-center text-primary group-hover:text-gold-400 transition-colors max-w-[70px] truncate">
          {t(config.shortKey) || config.shortKey}
        </span>
        <span className="text-[9px] text-muted/60 font-mono">Agent 0{index + 1}</span>
        {isCurrent && (
          <span className="absolute -top-2 right-2 text-[8px] px-1.5 py-0.5 rounded bg-sky-500/20 border border-sky-500/40 text-sky-300 animate-pulse">
            {t('research.pipeline.visualizer.status.running') || 'Running'}
          </span>
        )}
      </button>

      <div className="mt-2 flex items-center gap-1.5">
        <span className="text-primary font-mono text-xs">{getDisplayScore()}</span>
        {getStatusBadge(agent.status, t)}
      </div>

      {/* Connecting line (except last) */}
      {index < totalAgents - 1 && (
        <div className="absolute top-1/2 left-full right-0 -translate-y-1/2 h-0.5 bg-gradient-to-r from-white/10 to-white/20 z-0 w-[calc(100%+1rem)] ml-[0.5rem]" />
      )}

<AnimatePresence>
        {expanded && (
          <motion.div
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -10 }}
            transition={{ duration: 0.2 }}
            className="absolute top-full left-1/2 -translate-x-1/2 mt-4 w-[320px] z-20"
          >
            <div className="p-4 rounded-2xl border bg-white/[0.02] glass-card shadow-xl">
              <AgentDetailPanel agent={agent} config={config} colors={colors} t={t} />
            </div>
          </motion.div>
        )}
        </AnimatePresence>
      </motion.div>
    )
  }

const AGENT_PURPOSES = {
  location: 'Validates farm coordinates and enriches soil/climate data from weather climatology and dataset priors. Provides the environmental context needed by all downstream agents.',
  suitability: 'Scores fruit crops against soil, climate, and water parameters using agronomic rules blended with XGBoost class probabilities. Determines which crops can physically grow on this farm.',
  yield: 'Predicts expected yield and estimates gross revenue / establishment cost using Ridge regression blended with state literature averages.',
  disease: 'Assesses crop disease and pest outbreak susceptibility based on thermal/moisture risk factors and historical threat profiles.',
  recommendation: 'Resolves conflicts between agent signals, ranks top candidates, and produces natural-language actionable reasoning.',
}

const PROCESSING_STATES = {
  pending: { label: 'Awaiting execution', color: 'text-gray-400', bg: 'bg-gray-500/10', dot: 'bg-gray-400' },
  running: { label: 'Processing...', color: 'text-sky-300', bg: 'bg-sky-500/10', dot: 'bg-sky-400 animate-pulse' },
  completed: { label: 'Completed successfully', color: 'text-green-300', bg: 'bg-green-500/10', dot: 'bg-green-400' },
  failed: { label: 'Execution failed', color: 'text-rose-300', bg: 'bg-rose-500/10', dot: 'bg-rose-400' },
}

function renderOutputValue(value, depth = 0) {
  if (value === null || value === undefined) return <span className="text-muted/40">null</span>
  if (typeof value === 'boolean') return <span className={value ? 'text-green-300' : 'text-rose-300'}>{String(value)}</span>
  if (typeof value === 'number') return <span className="text-sky-300">{value}</span>
  if (typeof value === 'string') return <span className="text-primary/90">{value}</span>
  if (Array.isArray(value)) {
    if (value.length === 0) return <span className="text-muted/40">[]</span>
    if (depth > 1) return <span className="text-muted/60">[{value.length} items]</span>
    return (
      <div className="ml-2 space-y-0.5">
        {value.slice(0, 5).map((item, i) => (
          <div key={i} className="flex items-start gap-1">
            <span className="text-muted/30 flex-shrink-0">•</span>
            {renderOutputValue(item, depth + 1)}
          </div>
        ))}
        {value.length > 5 && <span className="text-muted/40 text-[9px]">... +{value.length - 5} more</span>}
      </div>
    )
  }
  if (typeof value === 'object') {
    if (depth > 1) return <span className="text-muted/60">{'{...}'}</span>
    const entries = Object.entries(value)
    return (
      <div className={`${depth > 0 ? 'ml-2' : ''} space-y-0.5`}>
        {entries.slice(0, 8).map(([k, v]) => (
          <div key={k} className="flex items-start gap-1.5">
            <span className="text-gold-400/70 flex-shrink-0">{k}:</span>
            {renderOutputValue(v, depth + 1)}
          </div>
        ))}
        {entries.length > 8 && <span className="text-muted/40 text-[9px]">... +{entries.length - 8} more fields</span>}
      </div>
    )
  }
  return <span>{String(value)}</span>
}

function AgentDetailPanel({ agent, config, colors, t }) {
  const purpose = AGENT_PURPOSES[agent.id] || t('research.pipeline.visualizer.notAvailable') || 'Not available'
  const processingState = PROCESSING_STATES[agent.status] || PROCESSING_STATES.pending

  return (
    <div className="space-y-3">
      <div className="flex items-center justify-between border-b border-white/10 pb-3">
        <div className="flex items-center gap-3">
          <span className="w-10 h-10 rounded-xl bg-white/10 flex items-center justify-center text-2xl border border-white/10">
            {config.icon}
          </span>
          <div>
            <h3 className="font-bold text-primary">
              {t(config.fullKey) || config.fullKey}
            </h3>
            <div className="flex items-center gap-2 mt-1">
              <span className={`text-[10px] px-2 py-0.5 rounded-full border font-mono ${colors.bg} ${colors.border} ${colors.text}`}>
                {t(config.shortKey) || config.shortKey}
              </span>
              {getStatusBadge(agent.status, t)}
            </div>
          </div>
        </div>
        <span className={`text-[10px] px-2 py-0.5 rounded-full border font-mono ${colors.bg} ${colors.border} ${colors.text}`}>
          {config.model}
        </span>
      </div>

      {/* Purpose */}
      <div className="p-3 rounded-xl bg-white/[0.02] border border-white/5">
        <span className="text-muted/60 uppercase font-bold tracking-wider text-[10px] block mb-1">
          🎯 {t('research.pipeline.visualizer.purpose') || 'Purpose'}
        </span>
        <p className="text-xs text-primary/80 leading-relaxed">{purpose}</p>
      </div>

      {/* Processing State & Metrics */}
      <div className="grid grid-cols-3 gap-3 text-xs">
        <div className="p-3 rounded-xl bg-black/20 border border-white/5">
          <span className="text-muted/60 uppercase font-bold tracking-wider text-[10px] block mb-1">
            ⏱️ {t('research.pipeline.visualizer.duration') || 'Duration'}
          </span>
          <p className="text-primary font-mono">{agent.duration_ms != null ? `${agent.duration_ms}ms` : (t('research.pipeline.visualizer.notAvailable') || 'N/A')}</p>
        </div>
        <div className="p-3 rounded-xl bg-black/20 border border-white/5">
          <span className="text-muted/60 uppercase font-bold tracking-wider text-[10px] block mb-1">
            📊 {t('research.pipeline.visualizer.confidence') || 'Confidence'}
          </span>
          <p className="text-primary font-mono">{getConfidenceDisplay()}</p>
        </div>
        <div className={`p-3 rounded-xl border border-white/5 ${processingState.bg}`}>
          <span className="text-muted/60 uppercase font-bold tracking-wider text-[10px] block mb-1">
            ⚡ {t('research.pipeline.visualizer.processingState') || 'State'}
          </span>
          <div className="flex items-center gap-1.5">
            <span className={`w-2 h-2 rounded-full flex-shrink-0 ${processingState.dot}`} />
            <p className={`font-mono text-[11px] ${processingState.color}`}>{processingState.label}</p>
          </div>
        </div>
      </div>

      {agent.error && (
        <div className="p-3 rounded-xl bg-rose-950/30 border border-rose-500/30 text-xs text-rose-300">
          <span className="font-bold">❌ {t('research.pipeline.visualizer.error') || 'Error'}: </span>
          {agent.error}
        </div>
      )}

      <div className="space-y-2 pt-2 border-t border-white/5">
        <h4 className="text-xs font-bold text-gold-400 uppercase tracking-wider">
          📥 {t('research.pipeline.visualizer.inputs') || 'Input Data'}
        </h4>
        <div className="text-[11px] text-primary/90 max-h-32 overflow-y-auto font-mono p-2 rounded-lg bg-black/10">
          {(agent.inputs || []).length > 0 ? agent.inputs.map((inp, i) => (
            <div key={i} className="mb-1 flex items-start gap-1.5">
              <span className="text-muted/30 flex-shrink-0">→</span>
              <span>{inp}</span>
            </div>
          )) : (
            <span className="text-muted/40">{t('research.pipeline.visualizer.notAvailable') || 'Not available'}</span>
          )}
        </div>
      </div>

      <div className="space-y-2">
        <h4 className="text-xs font-bold text-gold-400 uppercase tracking-wider">
          📤 {t('research.pipeline.visualizer.outputs') || 'Output Data'}
        </h4>
        <div className="text-[11px] text-primary/90 max-h-48 overflow-y-auto font-mono p-2 rounded-lg bg-black/10">
          {(agent.outputs || []).length > 0 ? agent.outputs.map((out, i) => (
            <div key={i} className="mb-2 pb-2 border-b border-white/5 last:border-0 last:mb-0 last:pb-0">
              {typeof out === 'object' ? renderOutputValue(out) : <span>{out}</span>}
            </div>
          )) : (
            <span className="text-muted/40">{t('research.pipeline.visualizer.notAvailable') || 'Not available'}</span>
          )}
        </div>
      </div>

      <div className="pt-2 border-t border-white/5">
        <h4 className="text-xs font-bold text-gold-400 uppercase tracking-wider">
          🔗 {t('research.pipeline.visualizer.contextPassed') || 'Context Passed to Next Agent'}
        </h4>
        <p className="text-xs text-muted/70 mt-1">
          {t('research.pipeline.visualizer.contextDescription') || 'The outputs above are passed as context to the next agent in the sequential pipeline. Each agent builds on the enrichment from previous agents.'}
        </p>
      </div>
    </div>
  )
}