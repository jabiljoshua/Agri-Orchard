import { motion } from 'framer-motion'

export default function Settings() {
  return (
    <motion.div initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }} className="max-w-xl space-y-5">
      <h1 className="text-lg font-extrabold text-primary">Settings</h1>

      <div className="glass-card p-5 space-y-4">
        <div>
          <div className="text-xs font-bold uppercase tracking-widest text-muted/60 mb-2">About</div>
          <div className="space-y-2 text-xs text-muted/80">
            <p><strong className="text-primary">AgriOrchard AI</strong> — v2.0.0</p>
            <p>AI-powered precision fruit crop selection and monitoring system.</p>
            <p className="text-muted/60">Built for smart agriculture decision support.</p>
          </div>
        </div>
      </div>

      <div className="glass-card p-5 space-y-3">
        <div className="text-xs font-bold uppercase tracking-widest text-muted/60 mb-1">Multi-Agent Pipeline</div>
        <div className="space-y-1.5">
          {['Location & Context Agent', 'Crop Suitability Agent', 'Yield & Economics Agent', 'Disease & Risk Agent', 'Recommendation Agent'].map((agent) => (
            <div key={agent} className="flex items-center gap-2 text-xs text-muted/70">
              <span className="w-1.5 h-1.5 rounded-full bg-green-500/50" />
              {agent}
            </div>
          ))}
        </div>
      </div>
    </motion.div>
  )
}
