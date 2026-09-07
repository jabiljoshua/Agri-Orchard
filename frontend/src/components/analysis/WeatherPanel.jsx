import { CONDITION_ICONS } from '../../utils/constants'
import { useLanguage } from '../../context/LanguageContext'

export default function WeatherPanel({ data }) {
  const { t } = useLanguage()
  if (!data) return null

  const { current, forecast_7day } = data
  const icon = CONDITION_ICONS[current.condition] || '🌤️'

  return (
    <div className="glass-card-sky p-5">
      <p className="section-title">{t('weather.title')}</p>

      <div className="flex items-center gap-4 mb-4">
        <div className="text-4xl drop-shadow-lg">{icon}</div>
        <div>
          <p className="text-3xl font-extrabold text-primary text-glow-green">{current.temp}°C</p>
          <p className="text-xs text-primary/70 capitalize font-medium">{current.condition}</p>
        </div>
      </div>

      <div className="grid grid-cols-3 gap-2 mb-4">
        <div className="bg-teal-700/30 rounded-xl p-2.5 text-center border border-teal-500/10">
          <p className="text-[10px] text-teal-300/60 font-medium">{t('weather.humidity')}</p>
          <p className="text-sm font-bold text-teal-300">{current.humidity}%</p>
        </div>
        <div className="bg-teal-700/30 rounded-xl p-2.5 text-center border border-teal-500/10">
          <p className="text-[10px] text-teal-300/60 font-medium">{t('weather.rainfall')}</p>
          <p className="text-sm font-bold text-teal-300">{current.rainfall_mm}mm</p>
        </div>
        <div className="bg-teal-700/30 rounded-xl p-2.5 text-center border border-teal-500/10">
          <p className="text-[10px] text-teal-300/60 font-medium">{t('weather.wind')}</p>
          <p className="text-sm font-bold text-teal-300">{current.wind_speed_kmh} km/h</p>
        </div>
      </div>

      {forecast_7day && forecast_7day.length > 0 && (
        <div>
          <p className="text-[10px] text-primary/60 uppercase tracking-widest mb-2 font-bold">{t('weather.outlook')}</p>
          <div className="flex gap-1.5 overflow-x-auto pb-1">
            {forecast_7day.slice(0, 7).map((day, i) => (
              <div key={i} className="flex-shrink-0 bg-white/5 rounded-xl p-2 text-center min-w-[54px] border border-white/5">
                <p className="text-[9px] text-primary/60 font-semibold">
                  {new Date(day.date).toLocaleDateString('en', { weekday: 'short' })}
                </p>
                <p className="text-[10px] font-bold text-primary/90">{day.temp_high}°</p>
                <p className="text-[9px] text-primary/60">{day.temp_low}°</p>
                <div className="mt-1.5 bg-teal-900/50 rounded-full h-1">
                  <div className="bg-teal-400 h-1 rounded-full" style={{ width: `${day.rain_prob}%` }} />
                </div>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  )
}
