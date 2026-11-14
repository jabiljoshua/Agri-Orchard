import { useState, useMemo } from 'react'
import { motion, AnimatePresence } from 'framer-motion'
import GlassCard from '../common/GlassCard'

const AGENT_ORDER = ['location', 'suitability', 'yield', 'disease', 'recommendation']

const AGENT_META = {
  location: { icon: '📍', label: 'Location', color: 'green', accentBg: 'bg-green-500/15', accentBorder: 'border-green-500/30', accentText: 'text-green-300', barColor: 'from-green-500 to-green-400' },
  suitability: { icon: '🌱', label: 'Suitability', color: 'emerald', accentBg: 'bg-emerald-500/15', accentBorder: 'border-emerald-500/30', accentText: 'text-emerald-300', barColor: 'from-emerald-500 to-emerald-400' },
  yield: { icon: '📈', label: 'Yield', color: 'amber', accentBg: 'bg-amber-500/15', accentBorder: 'border-amber-500/30', accentText: 'text-amber-300', barColor: 'from-amber-500 to-amber-400' },
  disease: { icon: '🛡️', label: 'Disease', color: 'rose', accentBg: 'bg-rose-500/15', accentBorder: 'border-rose-500/30', accentText: 'text-rose-300', barColor: 'from-rose-500 to-rose-400' },
  recommendation: { icon: '🎯', label: 'Final', color: 'sky', accentBg: 'bg-sky-500/15', accentBorder: 'border-sky-500/30', accentText: 'text-sky-300', barColor: 'from-sky-500 to-sky-400' },
}

function ComparisonBar({ value, maxValue, color }) {
  if (typeof value !== 'number') return <span className="text-[10px] text-muted/50 font-mono">N/A</span>
  const pct = Math.min(100, Math.max(0, (value / maxValue) * 100))
  return (
    <div className="flex items-center gap-2 w-full">
      <div className="flex-1 h-2 rounded-full bg-white/10 overflow-hidden">
        <motion.div
          initial={{ width: 0 }}
          animate={{ width: `${pct}%` }}
          transition={{ duration: 0.5, ease: 'easeOut' }}
          className={`h-full rounded-full bg-gradient-to-r ${color}`}
        />
      </div>
      <span className="text-xs font-mono font-bold text-primary w-10 text-right">{value}%</span>
    </div>
  )
}

export default function AgentComparisonView({ data, agents, crops: propsCrops, selectedCrops, onCropsChange, t }) {
  const [showDetails, setShowDetails] = useState(false)

  // Get enriched crops with agent_scores
  const allCrops = useMemo(() => {
    if (propsCrops && propsCrops.length > 0 && propsCrops[0].agent_scores) {
      return propsCrops
    }
    const recAgent = (agents || []).find(a => a.id === 'recommendation')
    if (recAgent?.outputs?.[0]?.recommendations) {
      return recAgent.outputs[0].recommendations.map((rec, idx) => ({ ...rec, rank: idx + 1 }))
    }
    if (data?.recommendations) {
      return data.recommendations.map((rec, idx) => ({ ...rec, rank: idx + 1 }))
    }
    return []
  }, [data, agents, propsCrops])

  const comparedCrops = useMemo(() => {
    if (!selectedCrops || selectedCrops.length === 0) return allCrops.slice(0, 2)
    return selectedCrops
      .map(name => allCrops.find(c => c.crop_name === name))
      .filter(Boolean)
  }, [selectedCrops, allCrops])

  const toggleCropSelection = (cropName) => {
    if (!onCropsChange) return
    const current = selectedCrops || []
    if (current.includes(cropName)) {
      onCropsChange(current.filter(c => c !== cropName))
    } else {
      onCropsChange([...current, cropName])
    }
  }

  if (allCrops.length === 0) {
    return null
  }

  // Find max scores for visual scaling
  const maxOverall = Math.max(...allCrops.map(c => c.overall_suitability || 0), 100)

  // Crop color assignment for comparison
  const CROP_COLORS = ['text-green-300', 'text-sky-300', 'text-amber-300', 'text-rose-300', 'text-violet-300']
  const CROP_BORDER_COLORS = ['border-green-500/30', 'border-sky-500/30', 'border-amber-500/30', 'border-rose-500/30', 'border-violet-500/30']
  const CROP_BG_COLORS = ['bg-green-500/10', 'bg-sky-500/10', 'bg-amber-500/10', 'bg-rose-500/10', 'bg-violet-500/10']

  return (
    <div className="space-y-4">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3 border-b border-white/5 pb-3">
        <div className="flex items-center gap-3">
          <span className="w-10 h-10 rounded-xl bg-sky-500/15 text-sky-400 flex items-center justify-center text-xl border border-sky-500/30">
            📊
          </span>
          <div>
            <h3 className="font-bold text-primary text-sm">
              {t('research.pipeline.visualizer.comparison.title') || 'Agent Score Comparison'}
            </h3>
            <p className="text-[11px] text-muted/60">
              {t('research.pipeline.visualizer.comparison.subtitle') || 'Compare how different crops scored across each agent in the sequential pipeline.'}
            </p>
          </div>
        </div>
        <button
          type="button"
          onClick={() => setShowDetails(!showDetails)}
          className="text-[11px] px-3 py-1.5 rounded-xl border border-white/10 bg-white/5 hover:bg-white/10 text-primary transition-colors font-medium"
          aria-pressed={showDetails}
        >
          {showDetails ? '🔽 Hide Details' : '🔼 Show Details'}
        </button>
      </div>

      {/* Crop Selector */}
      <div className="flex flex-wrap gap-2">
        {allCrops.map((crop, idx) => {
          const isSelected = (selectedCrops || []).includes(crop.crop_name) ||
            (!selectedCrops?.length && idx < 2)
          return (
            <button
              key={crop.crop_name}
              type="button"
              onClick={() => toggleCropSelection(crop.crop_name)}
              className={`px-3 py-1.5 rounded-xl border text-xs font-medium transition-all duration-200 ${
                isSelected
                  ? `${CROP_BG_COLORS[idx % CROP_BG_COLORS.length]} ${CROP_BORDER_COLORS[idx % CROP_BORDER_COLORS.length]} ${CROP_COLORS[idx % CROP_COLORS.length]} ring-1 ring-white/10`
                  : 'bg-white/5 border-white/10 text-muted/70 hover:border-white/25'
              }`}
              aria-pressed={isSelected}
            >
              #{crop.rank} {crop.crop_name}
            </button>
          )
        })}
      </div>

      {/* Comparison Table */}
      {comparedCrops.length > 0 && (
        <div className="overflow-x-auto">
          <table className="w-full min-w-[600px] text-xs" role="table" aria-label={t('research.pipeline.visualizer.comparison.title') || 'Agent Score Comparison'}>
            <thead>
              <tr className="border-b border-white/10">
                <th scope="col" className="text-left py-3 px-3 text-muted/60 uppercase tracking-wider text-[10px] font-mono w-32">
                  {t('research.pipeline.visualizer.comparison.agent') || 'Agent'}
                </th>
                {comparedCrops.map((crop, idx) => (
                  <th key={crop.crop_name} scope="col" className={`text-left py-3 px-3 font-bold ${CROP_COLORS[idx % CROP_COLORS.length]}`}>
                    <div className="flex items-center gap-2">
                      <span className="font-mono text-[10px] opacity-60">#{crop.rank}</span>
                      <span>{crop.crop_name}</span>
                    </div>
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {/* Overall Suitability row */}
              <tr className="border-b border-white/5 bg-white/[0.02]">
                <td className="py-3 px-3">
                  <div className="flex items-center gap-2">
                    <span className="text-base" aria-hidden="true">⭐</span>
                    <span className="font-bold text-gold-400 uppercase tracking-wider text-[10px]">Overall</span>
                  </div>
                </td>
                {comparedCrops.map((crop, idx) => (
                  <td key={crop.crop_name} className="py-3 px-3">
                    <ComparisonBar
                      value={crop.overall_suitability}
                      maxValue={maxOverall}
                      color={AGENT_META.recommendation.barColor}
                    />
                  </td>
                ))}
              </tr>

              {/* Per-agent rows */}
              {AGENT_ORDER.map((agentId) => {
                const meta = AGENT_META[agentId]
                return (
                  <tr key={agentId} className="border-b border-white/5 hover:bg-white/[0.02] transition-colors">
                    <td className="py-3 px-3">
                      <div className="flex items-center gap-2">
                        <span className="text-base" aria-hidden="true">{meta.icon}</span>
                        <span className="font-medium text-primary/80">{meta.label}</span>
                      </div>
                    </td>
                    {comparedCrops.map((crop) => {
                      const score = crop.agent_scores?.[agentId]
                      return (
                        <td key={crop.crop_name} className="py-3 px-3">
                          {score != null ? (
                            <ComparisonBar
                              value={score}
                              maxValue={100}
                              color={meta.barColor}
                            />
                          ) : (
                            <span className="text-muted/40 font-mono text-[10px]">{t('research.pipeline.visualizer.notAvailable') || 'N/A'}</span>
                          )}
                        </td>
                      )
                    })}
                  </tr>
                )
              })}

              {/* Confidence row */}
              <tr className="border-b border-white/5">
                <td className="py-3 px-3">
                  <div className="flex items-center gap-2">
                    <span className="text-base" aria-hidden="true">📊</span>
                    <span className="font-medium text-primary/80">Confidence</span>
                  </div>
                </td>
                {comparedCrops.map((crop) => (
                  <td key={crop.crop_name} className="py-3 px-3">
                    <span className={`text-[11px] font-mono px-2 py-0.5 rounded-full border font-bold ${
                      crop.confidence?.toLowerCase() === 'high' ? 'bg-green-500/10 border-green-500/30 text-green-300' :
                      crop.confidence?.toLowerCase() === 'low' ? 'bg-rose-500/10 border-rose-500/30 text-rose-300' :
                      'bg-amber-500/10 border-amber-500/30 text-amber-300'
                    }`}>
                      {crop.confidence || (t('research.pipeline.visualizer.notAvailable') || 'N/A')}
                    </span>
                  </td>
                ))}
              </tr>

              {/* Yield row */}
              <tr className="border-b border-white/5">
                <td className="py-3 px-3">
                  <div className="flex items-center gap-2">
                    <span className="text-base" aria-hidden="true">🌾</span>
                    <span className="font-medium text-primary/80">Yield</span>
                  </div>
                </td>
                {comparedCrops.map((crop) => (
                  <td key={crop.crop_name} className="py-3 px-3">
                    <span className="text-xs text-primary font-mono font-bold">
                      {crop.predicted_yield != null ? `${crop.predicted_yield} t/acre` : (t('research.pipeline.visualizer.notAvailable') || 'N/A')}
                    </span>
                  </td>
                ))}
              </tr>
            </tbody>
          </table>
        </div>
      )}

      {/* Detailed Agent Reasoning (collapsible) */}
      <AnimatePresence>
        {showDetails && comparedCrops.length > 0 && (
          <motion.div
            initial={{ opacity: 0, height: 0 }}
            animate={{ opacity: 1, height: 'auto' }}
            exit={{ opacity: 0, height: 0 }}
            className="overflow-hidden"
          >
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-3 pt-3">
              {comparedCrops.map((crop, idx) => (
                <div
                  key={crop.crop_name}
                  className={`p-4 rounded-xl border ${CROP_BORDER_COLORS[idx % CROP_BORDER_COLORS.length]} ${CROP_BG_COLORS[idx % CROP_BG_COLORS.length]} space-y-3`}
                >
                  <h4 className={`font-bold text-sm ${CROP_COLORS[idx % CROP_COLORS.length]}`}>
                    #{crop.rank} {crop.crop_name}
                  </h4>
                  {AGENT_ORDER.map((agentId) => {
                    const reason = crop.agent_reasons?.[agentId]
                    const meta = AGENT_META[agentId]
                    return (
                      <div key={agentId} className="space-y-1">
                        <div className="flex items-center gap-1.5 text-[11px]">
                          <span aria-hidden="true">{meta.icon}</span>
                          <span className="font-bold text-primary/80">{meta.label}</span>
                          <span className="ml-auto font-mono text-primary/60">
                            {crop.agent_scores?.[agentId] != null ? `${crop.agent_scores[agentId]}%` : 'N/A'}
                          </span>
                        </div>
                        <p className="text-[10px] text-muted/60 leading-relaxed ml-5">
                          {reason || (t('research.pipeline.visualizer.notAvailable') || 'Not available')}
                        </p>
                      </div>
                    )
                  })}
                  {crop.explanation && (
                    <div className="pt-2 border-t border-white/10">
                      <p className="text-[10px] text-primary/70 leading-relaxed italic">"{crop.explanation}"</p>
                    </div>
                  )}
                </div>
              ))}
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  )
}
