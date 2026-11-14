import { useState, useMemo } from 'react'
import { motion, AnimatePresence } from 'framer-motion'
import { useLanguage } from '../../context/LanguageContext'
import GlassCard from '../common/GlassCard'

const AGENT_LABELS = {
  location: 'research.pipeline.visualizer.step1Short',
  suitability: 'research.pipeline.visualizer.step2Short',
  yield: 'research.pipeline.visualizer.step3Short',
  disease: 'research.pipeline.visualizer.step4Short',
  recommendation: 'research.pipeline.visualizer.step5Short',
}

export default function DecisionTrailPanel({ data, agents, selectedCrop, onCropSelect, t }) {
  const [expandedAgent, setExpandedAgent] = useState(null)

  const crops = useMemo(() => {
    if (!data?.recommendations) return []
    return data.recommendations.map((rec, idx) => ({
      ...rec,
      rank: idx + 1,
    }))
  }, [data])

  const getCropScore = (crop, agentId) => {
    if (!crop.agent_scores) return null
    const score = crop.agent_scores[agentId]
    if (score === undefined) return null
    return typeof score === 'number' ? `${score}%` : score
  }

  const getCropReason = (crop, agentId) => {
    if (!crop.agent_reasons) return null
    return crop.agent_reasons[agentId] || null
  }

  const getCropConfidence = (crop) => {
    if (!crop.confidence) return 'N/A'
    return t(`common.conf.${crop.confidence.toLowerCase()}`) || crop.confidence
  }

  if (!crops.length) {
    return (
      <GlassCard className="p-6 text-center">
        <span className="text-3xl mb-2 block">🔍</span>
        <h4 className="font-bold text-primary mb-2">
          {t('research.pipeline.visualizer.decisionTrail.noCrops') || 'No Recommendations to Trace'}
        </h4>
        <p className="text-xs text-muted/60">
          {t('research.pipeline.visualizer.decisionTrail.noCropsDesc') || 'Run a pipeline execution for a farm to see the decision trail for each recommended crop.'}
        </p>
      </GlassCard>
    )
  }

  return (
    <div className="space-y-4">
      {/* Crop Selector */}
      <GlassCard className="p-4">
        <h4 className="font-bold text-primary text-sm mb-3 flex items-center gap-2">
          <span>🎯</span>
          <span>{t('research.pipeline.visualizer.decisionTrail.selectCrop') || 'Select Crop to Trace Decision Trail'}</span>
        </h4>
        <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 gap-2">
          {crops.map((crop) => (
            <button
              key={crop.crop_name}
              type="button"
              onClick={() => onCropSelect(crop.crop_name)}
              className={`p-3 rounded-xl border transition-all duration-200 text-left ${
                selectedCrop === crop.crop_name
                  ? 'bg-green-500/20 border-green-500/40 ring-2 ring-green-500/30'
                  : 'bg-white/5 border-white/10 hover:border-white/30'
              }`}
              aria-pressed={selectedCrop === crop.crop_name}
            >
              <div className="flex items-center justify-between mb-1">
                <span className="font-bold text-primary text-xs">#{crop.rank}</span>
                <span className="text-[10px] font-bold text-gold-400 px-1.5 py-0.5 rounded border border-gold-500/30 bg-gold-500/10">
                  {crop.overall_suitability}%
                </span>
              </div>
              <div className="font-medium text-primary/90 truncate text-sm">{crop.crop_name}</div>
              <div className="text-[10px] text-muted/60 mt-1">
                {t('common.conf.' + (crop.confidence?.toLowerCase() || 'medium')) || crop.confidence}
              </div>
            </button>
          ))}
        </div>
      </GlassCard>

      {/* Selected Crop Decision Trail */}
      {selectedCrop && (
        <AnimatePresence mode="wait">
          <motion.div
            key={selectedCrop}
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -10 }}
            transition={{ duration: 0.2 }}
          >
            <GlassCard className="p-5 space-y-4">
              <div className="flex items-center justify-between border-b border-white/5 pb-3">
                <div className="flex items-center gap-3">
                  <span className="w-10 h-10 rounded-xl bg-green-500/20 text-green-400 flex items-center justify-center text-xl border border-green-500/30">
                    🎯
                  </span>
                  <div>
                    <h4 className="font-bold text-primary">
                      {t('research.pipeline.visualizer.decisionTrail.trailFor') || 'Decision Trail for'}
                      <span className="text-gold-400 ml-2">"{selectedCrop}"</span>
                    </h4>
                    <p className="text-xs text-muted/60">
                      {t('research.pipeline.visualizer.decisionTrail.traceDescription') || 'Step-by-step breakdown of how each agent contributed to this recommendation'}
                    </p>
                  </div>
                </div>
                <div className="text-right">
                  <div className="text-lg font-bold font-mono text-gold-400">
                    {crops.find(c => c.crop_name === selectedCrop)?.overall_suitability || 'N/A'}%
                  </div>
                  <div className="text-[10px] text-muted/60 uppercase tracking-wider">
                    {t('research.pipeline.visualizer.overallSuitability') || 'Overall Suitability'}
                  </div>
                </div>
              </div>

              {/* Agent Trail Steps */}
              <div className="space-y-3">
                {agents.map((agent, index) => {
                  const config = {
                    location: { icon: '📍', color: 'green', accentColor: '#52B788' },
                    suitability: { icon: '🌱', color: 'emerald', accentColor: '#40916C' },
                    yield: { icon: '📈', color: 'gold', accentColor: '#e5b826' },
                    disease: { icon: '🛡️', color: 'terracotta', accentColor: '#d4501f' },
                    recommendation: { icon: '🎯', color: 'sky', accentColor: '#27a8bc' },
                  }[agent.id] || { icon: '🤖', color: 'gold', accentColor: '#e5b826' }

                  const score = getCropScore(crops.find(c => c.crop_name === selectedCrop), agent.id)
                  const reason = getCropReason(crops.find(c => c.crop_name === selectedCrop), agent.id)
                  const isSelected = expandedAgent === agent.id

                  return (
                    <motion.div
                      key={agent.id}
                      initial={{ opacity: 0, x: -10 }}
                      animate={{ opacity: 1, x: 0 }}
                      transition={{ delay: index * 0.05 }}
                      className="group"
                    >
                      <button
                        type="button"
                        onClick={() => setExpandedAgent(isSelected ? null : agent.id)}
                        className={`w-full p-4 rounded-xl border transition-all duration-300 flex items-start gap-4 ${
                          isSelected
                            ? `bg-white/[0.02] border-${config.color}-500/40 ring-1 ring-${config.color}-500/30`
                            : 'bg-white/5 border-white/10 hover:border-white/30'
                        }`}
                        aria-expanded={isSelected}
                      >
                        <div className={`w-10 h-10 rounded-xl flex items-center justify-center text-lg border-2 flex-shrink-0 ${
                          isSelected ? `bg-${config.color}-500/20 border-${config.color}-500/40` : 'bg-white/5 border-white/10'
                        }`}>
                          <span aria-hidden="true">{config.icon}</span>
                        </div>
                        <div className="flex-1 min-w-0">
                          <div className="flex items-center gap-2 flex-wrap">
                            <span className="text-xs uppercase tracking-wider font-bold text-gold-400 font-mono">
                              {t('research.pipeline.visualizer.agentLabel') || 'Agent'} {index + 1}
                            </span>
                            <span className={`text-[10px] px-2 py-0.5 rounded-full border font-mono bg-${config.color}-500/20 border-${config.color}-500/40 text-${config.color}-300`}>
                              {t(AGENT_LABELS[agent.id]) || agent.id}
                            </span>
                            {score && (
                              <span className="text-primary font-mono text-sm ml-auto">
                                {score}
                              </span>
                            )}
                          </div>
                          <h5 className="font-bold text-primary truncate mt-1">
                            {t(`research.pipeline.visualizer.step${index + 1}`) || config.icon + ' ' + agent.id}
                          </h5>
                          {reason && !isSelected && (
                            <p className="text-xs text-primary/70 mt-1 truncate" title={reason}>
                              {reason}
                            </p>
                          )}
                          <div className="flex items-center gap-3 mt-2 text-[11px]">
                            <span className="flex items-center gap-1 text-muted/70">
                              <span>⏱️</span>
                              {agent.duration_ms}ms
                            </span>
                            <span className={`px-1.5 py-0.5 rounded-full text-[10px] font-bold font-mono border bg-${config.color}-500/20 border-${config.color}-500/40 text-${config.color}-300`}>
                              {t(`research.pipeline.visualizer.status.${agent.status}`) || agent.status}
                            </span>
                          </div>
                        </div>
                        <span className="text-muted/60 transition-transform duration-200 flex-shrink-0" style={{ transform: isSelected ? 'rotate(180deg)' : 'rotate(0deg)' }}>
                          ▼
                        </span>
                      </button>

                      <AnimatePresence>
                        {isSelected && (
                          <motion.div
                            initial={{ opacity: 0, height: 0 }}
                            animate={{ opacity: 1, height: 'auto' }}
                            exit={{ opacity: 0, height: 0 }}
                            className="mt-3 ml-14 pr-4 border-l-2 border-dashed border-white/10 animate-fade-in"
                          >
                            <div className="space-y-3 pt-2">
                              {reason && (
                                <div className="p-3 rounded-xl bg-white/[0.02] border border-white/5">
                                  <div className="flex items-center gap-2 text-xs mb-2">
                                    <span className="font-bold text-gold-400">💭</span>
                                    <span className="text-muted/60 uppercase tracking-wider font-mono text-[10px]">
                                      {t('research.pipeline.visualizer.decisionTrail.reasoning') || 'Agent Reasoning'}
                                    </span>
                                  </div>
                                  <p className="text-xs text-primary/90 font-mono whitespace-pre-wrap">{reason}</p>
                                </div>
                              )}

                              <div className="grid grid-cols-2 gap-3 text-xs">
                                <div className="p-3 rounded-xl bg-black/20 border border-white/5">
                                  <span className="text-muted/60 uppercase font-bold tracking-wider text-[10px] block mb-1">
                                    ⏱️ {t('research.pipeline.visualizer.duration') || 'Duration'}
                                  </span>
                                  <p className="text-primary font-mono">{agent.duration_ms}ms</p>
                                </div>
                                <div className="p-3 rounded-xl bg-black/20 border border-white/5">
                                  <span className="text-muted/60 uppercase font-bold tracking-wider text-[10px] block mb-1">
                                    📊 {t('research.pipeline.visualizer.confidence') || 'Confidence'}
                                  </span>
                                  <p className="text-primary font-mono">
                                    {agent.confidence ? t(`research.pipeline.visualizer.confidence.${agent.confidence.toLowerCase()}`) || agent.confidence : t('research.pipeline.visualizer.notAvailable')}
                                  </p>
                                </div>
                              </div>

                              {agent.error && (
                                <div className="p-3 rounded-xl bg-rose-950/30 border border-rose-500/30 text-xs text-rose-300">
                                  <span className="font-bold">❌ {t('research.pipeline.visualizer.error') || 'Error'}: </span>
                                  {agent.error}
                                </div>
                              )}

                              <div className="space-y-2 pt-2 border-t border-white/5">
                                <h5 className="text-xs font-bold text-gold-400 uppercase tracking-wider">
                                  📥 {t('research.pipeline.visualizer.inputs') || 'Inputs'}
                                </h5>
                                <div className="text-xs text-primary/90 max-h-24 overflow-y-auto font-mono">
                                  {(agent.inputs || []).map((inp, i) => (
                                    <div key={i} className="mb-1">{inp}</div>
                                  ))}
                                </div>
                              </div>

                              <div className="space-y-2">
                                <h5 className="text-xs font-bold text-gold-400 uppercase tracking-wider">
                                  📤 {t('research.pipeline.visualizer.outputs') || 'Outputs'}
                                </h5>
                                <div className="text-xs text-primary/90 max-h-32 overflow-y-auto font-mono">
                                  {(agent.outputs || []).map((out, i) => (
                                    <div key={i} className="mb-1">
                                      {typeof out === 'object' ? JSON.stringify(out) : out}
                                    </div>
                                  ))}
                                </div>
                              </div>
                            </div>
                          </motion.div>
                        )}
                      </AnimatePresence>
                    </motion.div>
                  )
                })}

                {/* Final Recommendation Summary */}
                <motion.div
                  initial={{ opacity: 0, y: 10 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ delay: agents.length * 0.05 }}
                  className="p-4 rounded-xl bg-green-500/10 border border-green-500/30"
                >
                  <div className="flex items-center gap-2 text-green-300 font-bold text-sm mb-2">
                    <span>✅</span>
                    <span>{t('research.pipeline.visualizer.decisionTrail.finalRecommendation') || 'Final Recommendation'}</span>
                  </div>
                  <div className="grid grid-cols-2 md:grid-cols-4 gap-3 text-xs">
                    <div className="p-2 rounded bg-black/30">
                      <div className="text-muted/60 uppercase tracking-wider text-[10px]">
                        {t('research.pipeline.visualizer.decisionTrail.rank') || 'Rank'}
                      </div>
                      <div className="text-green-400 font-mono font-bold">
                        #{crops.find(c => c.crop_name === selectedCrop)?.rank || 'N/A'}
                      </div>
                    </div>
                    <div className="p-2 rounded bg-black/30">
                      <div className="text-muted/60 uppercase tracking-wider text-[10px]">
                        {t('research.pipeline.visualizer.decisionTrail.suitability') || 'Suitability'}
                      </div>
                      <div className="text-green-400 font-mono font-bold">
                        {crops.find(c => c.crop_name === selectedCrop)?.overall_suitability || 'N/A'}%
                      </div>
                    </div>
                    <div className="p-2 rounded bg-black/30">
                      <div className="text-muted/60 uppercase tracking-wider text-[10px]">
                        {t('research.pipeline.visualizer.decisionTrail.confidence') || 'Confidence'}
                      </div>
                      <div className="text-green-400 font-mono font-bold">
                        {getCropConfidence(crops.find(c => c.crop_name === selectedCrop))}
                      </div>
                    </div>
                    <div className="p-2 rounded bg-black/30">
                      <div className="text-muted/60 uppercase tracking-wider text-[10px]">
                        {t('research.pipeline.visualizer.decisionTrail.yield') || 'Yield'}
                      </div>
                      <div className="text-green-400 font-mono font-bold">
                        {crops.find(c => c.crop_name === selectedCrop)?.predicted_yield || 'N/A'} t/acre
                      </div>
                    </div>
                  </div>
                  {crops.find(c => c.crop_name === selectedCrop)?.explanation && (
                    <div className="mt-3 p-3 rounded bg-white/[0.02] border border-white/5">
                      <div className="text-xs font-bold text-gold-400 uppercase tracking-wider mb-1">
                        📝 {t('research.pipeline.visualizer.decisionTrail.explanation') || 'Explanation'}
                      </div>
                      <p className="text-xs text-primary/80 leading-relaxed">
                        {crops.find(c => c.crop_name === selectedCrop)?.explanation}
                      </p>
                    </div>
                  )}
                </motion.div>
              </div>
            </GlassCard>
          </motion.div>
        </AnimatePresence>
      )}
    </div>
  )
}