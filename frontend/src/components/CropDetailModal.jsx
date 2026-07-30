import { motion, AnimatePresence } from 'framer-motion'

export default function CropDetailModal({ crop, onClose }) {
  if (!crop) return null

  const y = crop.yield_prediction || {}
  const d = crop.disease_risk || {}

  return (
    <AnimatePresence>
      <motion.div
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        exit={{ opacity: 0 }}
        className="fixed inset-0 z-50 flex items-center justify-center p-4"
        style={{ background: 'rgba(0,0,0,0.6)', backdropFilter: 'blur(8px)' }}
        onClick={onClose}
      >
        <motion.div
          initial={{ scale: 0.95, opacity: 0 }}
          animate={{ scale: 1, opacity: 1 }}
          exit={{ scale: 0.95, opacity: 0 }}
          className="glass-card max-w-lg w-full max-h-[85vh] overflow-y-auto"
          onClick={(e) => e.stopPropagation()}
        >
          <div className="p-5">
            <div className="flex items-start justify-between mb-4">
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 rounded-xl bg-green-800/30 flex items-center justify-center text-xl border border-green-500/10">
                  🍎
                </div>
                <div>
                  <div className="text-lg font-extrabold text-cream-100">{crop.crop_name}</div>
                  <div className="text-xs text-cream-300/40 font-medium">{crop.crop_id}</div>
                </div>
              </div>
              <button onClick={onClose} className="text-cream-300/30 hover:text-cream-100 text-xl leading-none">&times;</button>
            </div>

            <div className="flex items-center gap-3 mb-4 p-3 rounded-xl bg-white/5">
              <span className={`text-2xl font-extrabold ${crop.suitability_pct >= 75 ? 'text-green-400' : crop.suitability_pct >= 50 ? 'text-gold-400' : 'text-terracotta-400'}`}>
                {crop.suitability_pct}%
              </span>
              <span className="text-sm text-cream-300/60">Overall Suitability</span>
            </div>

            <Section title="Score Breakdown">
              <div className="grid grid-cols-3 gap-2">
                <ScoreBox label="Climate" value={Math.round(crop.score_breakdown?.climate || 0)} />
                <ScoreBox label="Soil" value={Math.round(crop.score_breakdown?.soil || 0)} />
                <ScoreBox label="Water" value={Math.round(crop.score_breakdown?.water || 0)} />
              </div>
            </Section>

            {y.predicted_yield_tons_per_acre && (
              <Section title="Yield Prediction">
                <div className="grid grid-cols-3 gap-2">
                  <div className="text-center p-2 rounded-lg bg-white/5">
                    <div className="text-sm font-bold text-cream-100">{y.predicted_yield_tons_per_acre}</div>
                    <div className="text-[9px] text-cream-300/30 uppercase">Expected (t/acre)</div>
                  </div>
                  <div className="text-center p-2 rounded-lg bg-white/5">
                    <div className="text-sm font-bold text-cream-100">{y.min_expected_tons || '-'}</div>
                    <div className="text-[9px] text-cream-300/30 uppercase">Min (t/acre)</div>
                  </div>
                  <div className="text-center p-2 rounded-lg bg-white/5">
                    <div className="text-sm font-bold text-cream-100">{y.max_expected_tons || '-'}</div>
                    <div className="text-[9px] text-cream-300/30 uppercase">Max (t/acre)</div>
                  </div>
                </div>
                {y.revenue_estimate_per_acre && (
                  <div className="mt-2 text-xs text-green-400 font-semibold">
                    Est. Revenue: ₹{Number(y.revenue_estimate_per_acre).toLocaleString()}/acre
                  </div>
                )}
              </Section>
            )}

            {d.risk_level && (
              <Section title="Disease Risk Assessment">
                <div className="flex items-center gap-2 mb-2">
                  <span className={`text-xs font-bold px-2 py-0.5 rounded-full ${
                    d.risk_level === 'low' ? 'bg-green-600/20 text-green-400' :
                    d.risk_level === 'moderate' ? 'bg-gold-500/20 text-gold-400' :
                    'bg-terracotta-500/20 text-terracotta-400'
                  }`}>
                    {d.risk_level.toUpperCase()}
                  </span>
                  <span className="text-xs text-cream-300/40">Risk Score: {d.risk_score}</span>
                </div>
                {d.common_diseases && d.common_diseases.length > 0 && (
                  <div className="text-xs text-cream-300/60">
                    <span className="font-semibold">Common diseases: </span>
                    {d.common_diseases.join(', ')}
                  </div>
                )}
              </Section>
            )}

            {crop.explanation && (
              <Section title="AI Explanation">
                <p className="text-xs text-cream-300/60 leading-relaxed">{crop.explanation}</p>
              </Section>
            )}
          </div>
        </motion.div>
      </motion.div>
    </AnimatePresence>
  )
}

function Section({ title, children }) {
  return (
    <div className="mb-4">
      <div className="text-[10px] font-bold uppercase tracking-widest text-cream-300/30 mb-2">{title}</div>
      {children}
    </div>
  )
}

function ScoreBox({ label, value }) {
  const color = value >= 75 ? 'text-green-400' : value >= 50 ? 'text-gold-400' : 'text-terracotta-400'
  return (
    <div className="text-center p-2 rounded-lg bg-white/5">
      <div className={`text-sm font-bold ${color}`}>{value}</div>
      <div className="text-[9px] text-cream-300/30 uppercase">{label}</div>
    </div>
  )
}
