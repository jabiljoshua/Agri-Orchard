import { useLanguage } from '../../context/LanguageContext'

export default function ClimateStatusCard({ data }) {
  const { t } = useLanguage()
  if (!data) return null

  const { trend, alert, summary } = data

  const trendConfig = {
    stable: { bg: 'bg-green-800/30', border: 'border-green-500/20', text: 'text-green-400', icon: '📊', label: t('climateTrend.stable') },
    wet: { bg: 'bg-teal-800/30', border: 'border-teal-500/20', text: 'text-teal-400', icon: '🌧️', label: t('climateTrend.wet') },
    dry: { bg: 'bg-gold-800/30', border: 'border-gold-500/20', text: 'text-gold-400', icon: '☀️', label: t('climateTrend.dry') },
    volatile: { bg: 'bg-terracotta-800/30', border: 'border-terracotta-500/20', text: 'text-terracotta-400', icon: '⚡', label: t('climateTrend.volatile') },
  }

  const config = trendConfig[trend] || trendConfig.stable

  return (
    <div className="glass-card p-5">
      <p className="section-title">{t('climate.title')}</p>

      <div className="flex items-center gap-3 mb-4">
        <span className="text-2xl drop-shadow-lg">{config.icon}</span>
        <div>
          <span className={`badge ${config.bg} ${config.text} border ${config.border}`}>{config.label}</span>
          <p className="text-xs text-primary/60 mt-1 font-medium">{t('climate.trend7day')}</p>
        </div>
      </div>

      {summary && (
        <div className="grid grid-cols-3 gap-2 mb-4">
          <div className="bg-white/5 rounded-xl p-2.5 text-center border border-white/5">
            <p className="text-[10px] text-primary/60 font-medium">{t('climate.avgTemp')}</p>
            <p className="text-sm font-bold text-primary/90">{summary.avg_temp_7day}°C</p>
          </div>
          <div className="bg-white/5 rounded-xl p-2.5 text-center border border-white/5">
            <p className="text-[10px] text-primary/60 font-medium">{t('climate.rainProb')}</p>
            <p className="text-sm font-bold text-teal-400">{summary.avg_rain_prob_7day}%</p>
          </div>
          <div className="bg-white/5 rounded-xl p-2.5 text-center border border-white/5">
            <p className="text-[10px] text-primary/60 font-medium">{t('climate.tempRange')}</p>
            <p className="text-sm font-bold text-terracotta-400">{summary.temp_range}°C</p>
          </div>
        </div>
      )}