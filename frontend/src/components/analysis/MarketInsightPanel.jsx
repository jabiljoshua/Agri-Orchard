import { DEMAND_COLORS, CATEGORY_ICONS } from '../../utils/constants'

export default function MarketInsightPanel({ data }) {
  if (!data) return null

  const { market, crops, top_recommended } = data

  return (
    <div className="glass-card-gold p-5">
      <p className="section-title">📊 Market Intelligence</p>

      <div className="flex items-center gap-2 mb-4 bg-gold-900/30 rounded-xl px-3 py-2.5 border border-gold-500/15">
        <span className="text-lg">🏪</span>
        <div>
          <p className="text-xs font-bold text-gold-300">{market}</p>
          <p className="text-[10px] text-gold-400/50">Nearest market centre</p>
        </div>
      </div>

      <div className="overflow-x-auto">
        <table className="w-full text-xs">
          <thead>
            <tr className="text-left text-primary/60 border-b border-white/5">
              <th className="pb-2 pr-2 font-semibold">Crop</th>
              <th className="pb-2 px-2 font-semibold">Demand</th>
              <th className="pb-2 px-2 font-semibold">Price Range</th>
              <th className="pb-2 pl-2 font-semibold">Trend</th>
            </tr>
          </thead>
          <tbody>
            {crops.map((crop, i) => {
              const dColors = DEMAND_COLORS[crop.demand] || DEMAND_COLORS.medium
              const icon = CATEGORY_ICONS[crop.category] || '🌾'
              return (
                <tr key={i} className="border-b border-white/3 hover:bg-white/3 transition-colors">
                  <td className="py-2.5 pr-2 font-semibold text-primary/90">
                    <span className="mr-1.5">{icon}</span>{crop.crop}
                  </td>
                  <td className="py-2.5 px-2">
                    <span className={`badge text-[10px] ${dColors.bg} ${dColors.text}`}>{crop.demand}</span>
                  </td>
                  <td className="py-2.5 px-2 text-primary/70">{crop.price_range}</td>
                  <td className="py-2.5 pl-2">
                    <span className={crop.trend === 'up' ? 'text-green-400 font-semibold' : 'text-primary/60'}>
                      {crop.trend === 'up' ? '↑ Rising' : '→ Stable'}
                    </span>
                  </td>
                </tr>
              )
            })}
          </tbody>
        </table>
      </div>

      {top_recommended && top_recommended.length > 0 && (
        <div className="mt-3 bg-green-900/20 rounded-xl p-2.5 border border-green-500/15">
          <p className="text-[10px] text-green-400/60 font-bold mb-1.5 uppercase tracking-wider">Top market picks</p>
          <div className="flex flex-wrap gap-1.5">
            {top_recommended.map((name, i) => (
              <span key={i} className="badge bg-green-900/40 text-green-400 border border-green-500/20">{name}</span>
            ))}
          </div>
        </div>
      )}
    </div>
  )
}
