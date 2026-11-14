import { useState, useMemo } from 'react'
import { motion, AnimatePresence } from 'framer-motion'
import GlassCard from '../common/GlassCard'

const AGENT_META = {
  location: { icon: '📍', label: 'Location & Context', color: 'green', accentBg: 'bg-green-500/15', accentBorder: 'border-green-500/30', accentText: 'text-green-300' },
  suitability: { icon: '🌱', label: 'Crop Suitability', color: 'emerald', accentBg: 'bg-emerald-500/15', accentBorder: 'border-emerald-500/30', accentText: 'text-emerald-300' },
  yield: { icon: '📈', label: 'Yield & Economics', color: 'amber', accentBg: 'bg-amber-500/15', accentBorder: 'border-amber-500/30', accentText: 'text-amber-300' },
  disease: { icon: '🛡️', label: 'Disease & Risk', color: 'rose', accentBg: 'bg-rose-500/15', accentBorder: 'border-rose-500/30', accentText: 'text-rose-300' },
  recommendation: { icon: '🎯', label: 'Recommendation', color: 'sky', accentBg: 'bg-sky-500/15', accentBorder: 'border-sky-500/30', accentText: 'text-sky-300' },
}

function ScoreBar({ value, max = 100, color = 'green', label, sublabel }) {
  const pct = Math.min(100, Math.max(0, (value / max) * 100))
  const barColors = {
    green: 'from-green-500 to-green-400',
    emerald: 'from-emerald-500 to-emerald-400',
    amber: 'from-amber-500 to-amber-400',
    rose: 'from-rose-500 to-rose-400',
    sky: 'from-sky-500 to-sky-400',
  }

  return (
    <div className="space-y-1">
      <div className="flex items-center justify-between text-[11px]">
        <span className="text-primary/80 font-medium">{label}</span>
        <span className="text-primary font-mono font-bold">{typeof value === 'number' ? `${value}%` : value}</span>
      </div>
      {typeof value === 'number' && (
        <div className="h-1.5 rounded-full bg-white/10 overflow-hidden">
          <motion.div
            initial={{ width: 0 }}
            animate={{ width: `${pct}%` }}
            transition={{ duration: 0.6, ease: 'easeOut' }}
            className={`h-full rounded-full bg-gradient-to-r ${barColors[color] || barColors.green}`}
          />
        </div>
      )}
      {sublabel && <span className="text-[10px] text-muted/50">{sublabel}</span>}
    </div>
  )
}

function FactorChip({ label, impact, type }) {
  const isPositive = type === 'positive'
  return (
    <div className={`flex items-center gap-2 px-3 py-2 rounded-xl border text-xs ${
      isPositive
        ? 'bg-green-500/10 border-green-500/20 text-green-300'
        : 'bg-rose-500/10 border-rose-500/20 text-rose-300'
    }`}>
      <span className="text-base" aria-hidden="true">{isPositive ? '↑' : '↓'}</span>
      <span className="flex-1 font-medium">{label}</span>
      {impact && <span className="font-mono font-bold text-[11px]">{impact}</span>}
    </div>
  )
}

function CropTrailCard({ crop, agents, isSelected, onSelect, t }) {
  const [expandedSection, setExpandedSection] = useState(null)

  const toggleSection = (section) => {
    setExpandedSection(prev => prev === section ? null : section)
  }

  // Derive positive and negative factors from agent_scores and agent_reasons
  const { positiveFactors, negativeFactors, scoreCombination } = useMemo(() => {
    const positive = []
    const negative = []
    const combination = []

    if (crop.agent_scores) {
      Object.entries(crop.agent_scores).forEach(([agentId, score]) => {
        const meta = AGENT_META[agentId] || { label: agentId, icon: '🤖' }
        const reason = crop.agent_reasons?.[agentId] || null

        combination.push({
          agentId,
          label: meta.label,
          icon: meta.icon,
          score,
          reason,
          color: meta.color,
        })

        // Classification: score >= 70 is positive, < 50 is negative, between is neutral
        if (typeof score === 'number') {
          if (score >= 70) {
            positive.push({ label: `${meta.icon} ${meta.label}: ${reason || `Score ${score}%`}`, impact: `+${score}%` })
          } else if (score < 50) {
            negative.push({ label: `${meta.icon} ${meta.label}: ${reason || `Score ${score}%`}`, impact: `${score}%` })
          }
        }
      })
    }

    return { positiveFactors: positive, negativeFactors: negative, scoreCombination: combination }
  }, [crop])

  return (
    <motion.div
      initial={{ opacity: 0, y: 5 }}
      animate={{ opacity: 1, y: 0 }}
      className="group"
    >
      {/* Crop Header (always visible) */}
      <button
        type="button"
        onClick={() => onSelect(crop.crop_name)}
        className={`w-full p-4 rounded-2xl border transition-all duration-300 text-left ${
          isSelected
            ? 'bg-green-500/10 border-green-500/30 ring-2 ring-green-500/20 shadow-lg'
            : 'bg-white/[0.03] border-white/10 hover:border-white/25 hover:bg-white/[0.05]'
        }`}
        aria-pressed={isSelected}
        aria-expanded={isSelected}
      >
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className={`w-10 h-10 rounded-xl flex items-center justify-center font-bold font-mono text-lg border-2 ${
              isSelected ? 'bg-green-500/20 border-green-500/40 text-green-300' : 'bg-white/5 border-white/10 text-gold-400'
            }`}>
              #{crop.rank}
            </div>
            <div>
              <h4 className="font-bold text-primary text-sm">{crop.crop_name}</h4>
              <div className="flex items-center gap-2 mt-1">
                <span className="text-[10px] font-mono px-2 py-0.5 rounded-full border bg-gold-500/10 border-gold-500/30 text-gold-400 font-bold">
                  {crop.overall_suitability != null ? `${crop.overall_suitability}%` : (t('research.pipeline.visualizer.notAvailable') || 'N/A')}
                </span>
                <span className={`text-[10px] font-mono px-2 py-0.5 rounded-full border font-bold ${
                  crop.confidence?.toLowerCase() === 'high' ? 'bg-green-500/10 border-green-500/30 text-green-300' :
                  crop.confidence?.toLowerCase() === 'low' ? 'bg-rose-500/10 border-rose-500/30 text-rose-300' :
                  'bg-amber-500/10 border-amber-500/30 text-amber-300'
                }`}>
                  {crop.confidence || (t('research.pipeline.visualizer.notAvailable') || 'N/A')}
                </span>
              </div>
            </div>
          </div>
          <span className={`transition-transform duration-200 text-muted/60 ${isSelected ? 'rotate-180' : ''}`}>▼</span>
        </div>
      </button>

      {/* Expanded Decision Trail */}
      <AnimatePresence>
        {isSelected && (
          <motion.div
            initial={{ opacity: 0, height: 0 }}
            animate={{ opacity: 1, height: 'auto' }}
            exit={{ opacity: 0, height: 0 }}
            transition={{ duration: 0.3 }}
            className="overflow-hidden"
          >
            <div className="mt-3 space-y-4 pl-2 border-l-2 border-dashed border-green-500/20 ml-5">

              {/* Section 1: Agent Score Breakdown */}
              <div className="ml-4">
                <button
                  type="button"
                  onClick={() => toggleSection('scores')}
                  className="w-full flex items-center justify-between py-2 text-left"
                  aria-expanded={expandedSection === 'scores'}
                >
                  <h5 className="text-xs font-bold text-gold-400 uppercase tracking-wider flex items-center gap-2">
                    <span>📊</span>
                    <span>{t('research.pipeline.visualizer.decisionTrail.agentScores') || 'Per-Agent Scores'}</span>
                  </h5>
                  <span className={`text-muted/60 text-xs transition-transform ${expandedSection === 'scores' ? 'rotate-180' : ''}`}>▼</span>
                </button>
                <AnimatePresence>
                  {expandedSection === 'scores' && (
                    <motion.div
                      initial={{ opacity: 0, height: 0 }}
                      animate={{ opacity: 1, height: 'auto' }}
                      exit={{ opacity: 0, height: 0 }}
                      className="overflow-hidden"
                    >
                      <div className="p-4 rounded-xl bg-white/[0.02] border border-white/5 space-y-3 mb-3">
                        {scoreCombination.length > 0 ? scoreCombination.map((item) => (
                          <div key={item.agentId} className="space-y-1">
                            <ScoreBar
                              value={item.score}
                              color={item.color}
                              label={`${item.icon} ${item.label}`}
                            />
                            {item.reason && (
                              <p className="text-[10px] text-muted/60 ml-1 leading-relaxed">{item.reason}</p>
                            )}
                          </div>
                        )) : (
                          <p className="text-xs text-muted/50 font-mono">{t('research.pipeline.visualizer.notAvailable') || 'Not available'}</p>
                        )}
                      </div>
                    </motion.div>
                  )}
                </AnimatePresence>
              </div>

              {/* Section 2: How Scores Were Combined */}
              <div className="ml-4">
                <button
                  type="button"
                  onClick={() => toggleSection('combination')}
                  className="w-full flex items-center justify-between py-2 text-left"
                  aria-expanded={expandedSection === 'combination'}
                >
                  <h5 className="text-xs font-bold text-gold-400 uppercase tracking-wider flex items-center gap-2">
                    <span>⚙️</span>
                    <span>{t('research.pipeline.visualizer.decisionTrail.scoreCombination') || 'How Scores Were Combined'}</span>
                  </h5>
                  <span className={`text-muted/60 text-xs transition-transform ${expandedSection === 'combination' ? 'rotate-180' : ''}`}>▼</span>
                </button>
                <AnimatePresence>
                  {expandedSection === 'combination' && (
                    <motion.div
                      initial={{ opacity: 0, height: 0 }}
                      animate={{ opacity: 1, height: 'auto' }}
                      exit={{ opacity: 0, height: 0 }}
                      className="overflow-hidden"
                    >
                      <div className="p-4 rounded-xl bg-white/[0.02] border border-white/5 space-y-3 mb-3">
                        <div className="text-xs text-primary/80 space-y-2 font-mono">
                          <div className="p-2.5 rounded-lg bg-black/20 border border-white/5">
                            <span className="text-[10px] text-muted/60 uppercase tracking-wider block mb-1">Primary Ranking</span>
                            <span className="text-primary/90">Overall Suitability Score (climate × 35% + soil × 35% + water × 30%)</span>
                          </div>
                          <div className="p-2.5 rounded-lg bg-black/20 border border-white/5">
                            <span className="text-[10px] text-muted/60 uppercase tracking-wider block mb-1">ML Blending</span>
                            <span className="text-primary/90">XGBoost probability × 40% + Rule-based score × 60%</span>
                          </div>
                          <div className="p-2.5 rounded-lg bg-black/20 border border-white/5">
                            <span className="text-[10px] text-muted/60 uppercase tracking-wider block mb-1">Tie-Breaking</span>
                            <span className="text-primary/90">Net Margin (Revenue - Cost) → Lowest Disease Risk</span>
                          </div>
                          <div className="p-2.5 rounded-lg bg-black/20 border border-white/5">
                            <span className="text-[10px] text-muted/60 uppercase tracking-wider block mb-1">Season Modifier</span>
                            <span className="text-primary/90">Match: ×1.0 | Mismatch: ×0.3 penalty</span>
                          </div>
                          <div className="p-2.5 rounded-lg bg-black/20 border border-white/5">
                            <span className="text-[10px] text-muted/60 uppercase tracking-wider block mb-1">Cutoff</span>
                            <span className="text-primary/90">Crops below 5% overall suitability are filtered out</span>
                          </div>
                        </div>
                        <div className="p-2.5 rounded-xl bg-amber-950/20 border border-amber-500/20 text-[10px] text-amber-300">
                          <span className="font-bold">Note:</span> This is a sequential rule-based pipeline with ML blending, not independent autonomous agents. Scores flow sequentially from Agent 1 → Agent 5.
                        </div>
                      </div>
                    </motion.div>
                  )}
                </AnimatePresence>
              </div>

              {/* Section 3: Positive Factors */}
              <div className="ml-4">
                <button
                  type="button"
                  onClick={() => toggleSection('positive')}
                  className="w-full flex items-center justify-between py-2 text-left"
                  aria-expanded={expandedSection === 'positive'}
                >
                  <h5 className="text-xs font-bold text-green-400 uppercase tracking-wider flex items-center gap-2">
                    <span>↑</span>
                    <span>{t('research.pipeline.visualizer.decisionTrail.positiveFactors') || 'Factors That Increased Score'}</span>
                    <span className="text-[10px] font-mono px-1.5 py-0.5 rounded bg-green-500/10 border border-green-500/30 text-green-300">{positiveFactors.length}</span>
                  </h5>
                  <span className={`text-muted/60 text-xs transition-transform ${expandedSection === 'positive' ? 'rotate-180' : ''}`}>▼</span>
                </button>
                <AnimatePresence>
                  {expandedSection === 'positive' && (
                    <motion.div
                      initial={{ opacity: 0, height: 0 }}
                      animate={{ opacity: 1, height: 'auto' }}
                      exit={{ opacity: 0, height: 0 }}
                      className="overflow-hidden"
                    >
                      <div className="space-y-2 mb-3">
                        {positiveFactors.length > 0 ? positiveFactors.map((f, i) => (
                          <FactorChip key={i} label={f.label} impact={f.impact} type="positive" />
                        )) : (
                          <p className="text-xs text-muted/50 font-mono p-3">{t('research.pipeline.visualizer.notAvailable') || 'Not available'}</p>
                        )}
                      </div>
                    </motion.div>
                  )}
                </AnimatePresence>
              </div>

              {/* Section 4: Negative Factors */}
              <div className="ml-4">
                <button
                  type="button"
                  onClick={() => toggleSection('negative')}
                  className="w-full flex items-center justify-between py-2 text-left"
                  aria-expanded={expandedSection === 'negative'}
                >
                  <h5 className="text-xs font-bold text-rose-400 uppercase tracking-wider flex items-center gap-2">
                    <span>↓</span>
                    <span>{t('research.pipeline.visualizer.decisionTrail.negativeFactors') || 'Factors That Reduced Score'}</span>
                    <span className="text-[10px] font-mono px-1.5 py-0.5 rounded bg-rose-500/10 border border-rose-500/30 text-rose-300">{negativeFactors.length}</span>
                  </h5>
                  <span className={`text-muted/60 text-xs transition-transform ${expandedSection === 'negative' ? 'rotate-180' : ''}`}>▼</span>
                </button>
                <AnimatePresence>
                  {expandedSection === 'negative' && (
                    <motion.div
                      initial={{ opacity: 0, height: 0 }}
                      animate={{ opacity: 1, height: 'auto' }}
                      exit={{ opacity: 0, height: 0 }}
                      className="overflow-hidden"
                    >
                      <div className="space-y-2 mb-3">
                        {negativeFactors.length > 0 ? negativeFactors.map((f, i) => (
                          <FactorChip key={i} label={f.label} impact={f.impact} type="negative" />
                        )) : (
                          <div className="p-3 rounded-xl bg-green-500/5 border border-green-500/20 text-xs text-green-300 font-medium">
                            ✅ {t('research.pipeline.visualizer.decisionTrail.noNegativeFactors') || 'No significant negative factors detected for this crop.'}
                          </div>
                        )}
                      </div>
                    </motion.div>
                  )}
                </AnimatePresence>
              </div>

              {/* Section 5: Input Influence */}
              <div className="ml-4">
                <button
                  type="button"
                  onClick={() => toggleSection('inputs')}
                  className="w-full flex items-center justify-between py-2 text-left"
                  aria-expanded={expandedSection === 'inputs'}
                >
                  <h5 className="text-xs font-bold text-gold-400 uppercase tracking-wider flex items-center gap-2">
                    <span>📥</span>
                    <span>{t('research.pipeline.visualizer.decisionTrail.inputInfluence') || 'Inputs That Influenced This Recommendation'}</span>
                  </h5>
                  <span className={`text-muted/60 text-xs transition-transform ${expandedSection === 'inputs' ? 'rotate-180' : ''}`}>▼</span>
                </button>
                <AnimatePresence>
                  {expandedSection === 'inputs' && (
                    <motion.div
                      initial={{ opacity: 0, height: 0 }}
                      animate={{ opacity: 1, height: 'auto' }}
                      exit={{ opacity: 0, height: 0 }}
                      className="overflow-hidden"
                    >
                      <div className="p-4 rounded-xl bg-white/[0.02] border border-white/5 space-y-2 mb-3">
                        {agents && agents.length > 0 ? agents.map((agent) => {
                          const meta = AGENT_META[agent.id] || { icon: '🤖', label: agent.id }
                          return (
                            <div key={agent.id} className="space-y-1">
                              <div className="flex items-center gap-2 text-[11px]">
                                <span aria-hidden="true">{meta.icon}</span>
                                <span className="font-bold text-primary/80">{meta.label}</span>
                              </div>
                              <div className="ml-6 text-[10px] text-muted/60 font-mono max-h-20 overflow-y-auto">
                                {(agent.inputs || []).map((inp, i) => (
                                  <div key={i} className="mb-0.5">{inp}</div>
                                ))}
                                {(!agent.inputs || agent.inputs.length === 0) && (
                                  <span>{t('research.pipeline.visualizer.notAvailable') || 'Not available'}</span>
                                )}
                              </div>
                            </div>
                          )
                        }) : (
                          <p className="text-xs text-muted/50 font-mono">{t('research.pipeline.visualizer.notAvailable') || 'Not available'}</p>
                        )}
                      </div>
                    </motion.div>
                  )}
                </AnimatePresence>
              </div>

              {/* Final Explanation */}
              {crop.explanation && (
                <div className="ml-4 p-4 rounded-xl bg-green-500/10 border border-green-500/20">
                  <div className="flex items-center gap-2 text-green-300 font-bold text-xs mb-2">
                    <span>📝</span>
                    <span>{t('research.pipeline.visualizer.decisionTrail.explanation') || 'Natural Language Explanation'}</span>
                  </div>
                  <p className="text-xs text-primary/80 leading-relaxed">{crop.explanation}</p>
                </div>
              )}
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </motion.div>
  )
}


export default function EnhancedDecisionTrailPanel({ data, agents, crops, selectedCrop, onCropSelect, t }) {
  const recommendations = useMemo(() => {
    if (crops && crops.length > 0) return crops
    if (!data?.recommendations) return []
    return data.recommendations.map((rec, idx) => ({ ...rec, rank: idx + 1 }))
  }, [data, crops])

  // Try to extract recommendations from the last agent's output if structured
  const enrichedCrops = useMemo(() => {
    if (recommendations.length > 0 && recommendations[0].agent_scores) {
      return recommendations
    }
    // Try to pull from recommendation agent output
    const recAgent = (agents || []).find(a => a.id === 'recommendation')
    if (recAgent?.outputs?.[0]?.recommendations) {
      return recAgent.outputs[0].recommendations.map((rec, idx) => ({ ...rec, rank: idx + 1 }))
    }
    return recommendations
  }, [recommendations, agents])

  if (!enrichedCrops.length) {
    return (
      <GlassCard className="p-6 text-center">
        <span className="text-3xl mb-2 block" aria-hidden="true">🔍</span>
        <h4 className="font-bold text-primary mb-2 text-sm">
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
      {/* Header */}
      <div className="flex items-center gap-3 border-b border-white/5 pb-3">
        <span className="w-10 h-10 rounded-xl bg-gold-500/15 text-gold-400 flex items-center justify-center text-xl border border-gold-500/30">
          🎯
        </span>
        <div>
          <h3 className="font-bold text-primary text-sm">
            {t('research.pipeline.visualizer.decisionTrail.title') || 'Decision Trail'}
          </h3>
          <p className="text-[11px] text-muted/60">
            {t('research.pipeline.visualizer.decisionTrail.subtitle') || 'Trace how each agent contributed to the final recommendation. Expand a crop to see its per-agent breakdown, score combination, and factor analysis.'}
          </p>
        </div>
      </div>

      {/* Crop List */}
      <div className="space-y-3">
        {enrichedCrops.map((crop) => (
          <CropTrailCard
            key={crop.crop_name}
            crop={crop}
            agents={agents}
            isSelected={selectedCrop === crop.crop_name}
            onSelect={onCropSelect}
            t={t}
          />
        ))}
      </div>
    </div>
  )
}
