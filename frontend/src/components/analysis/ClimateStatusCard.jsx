export default function ClimateStatusCard({ data }) {
  if (!data) return null

  const { trend, alert, summary } = data

  const trendConfig = {
    stable: { bg: 'bg-green-800/30', border: 'border-green-500/20', text: 'text-green-400', icon: '📊', label: 'Stable' },
    wet: { bg: 'bg-teal-800/30', border: 'border-teal-500/20', text: 'text-teal-400', icon: '🌧️', label: 'Wet Period' },
    dry: { bg: 'bg-gold-800/30', border: 'border-gold-500/20', text: 'text-gold-400', icon: '☀️', label: 'Dry Spell' },
    volatile: { bg: 'bg-terracotta-800/30', border: 'border-terracotta-500/20', text: 'text-terracotta-400', icon: '⚡', label: 'Volatile' },
  }

  const config = trendConfig[trend] || trendConfig.stable

  return (
    <div className="glass-card p-5">
      <p className="section-title">🌦️ Climate Status</p>

      <div className="flex items-center gap-3 mb-4">
        <span className="text-2xl drop-shadow-lg">{config.icon}</span>
        <div>
          <span className={`badge ${config.bg} ${config.text} border ${config.border}`}>{config.label}</span>
          <p className="text-xs text-primary/60 mt-1 font-medium">7-day trend</p>
        </div>
      </div>

      {summary && (
        <div className="grid grid-cols-3 gap-2 mb-4">
          <div className="bg-white/5 rounded-xl p-2.5 text-center border border-white/5">
            <p className="text-[10px] text-primary/60 font-medium">Avg Temp</p>
            <p className="text-sm font-bold text-primary/90">{summary.avg_temp_7day}°C</p>
          </div>
          <div className="bg-white/5 rounded-xl p-2.5 text-center border border-white/5">
            <p className="text-[10px] text-primary/60 font-medium">Rain Prob</p>
            <p className="text-sm font-bold text-teal-400">{summary.avg_rain_prob_7day}%</p>
          </div>
          <div className="bg-white/5 rounded-xl p-2.5 text-center border border-white/5">
            <p className="text-[10px] text-primary/60 font-medium">Temp Range</p>
            <p className="text-sm font-bold text-terracotta-400">{summary.temp_range}°C</p>
          </div>
        </div>
      )}

      <div className={`rounded-xl p-3 text-xs font-medium ${
        alert.includes('No extreme')
          ? 'bg-green-900/30 text-green-400 border border-green-500/20'
          : 'bg-gold-900/30 text-gold-400 border border-gold-500/20'
      }`}>
        {alert}
      </div>
    </div>
  )
}
