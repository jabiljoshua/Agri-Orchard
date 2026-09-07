import { useLanguage } from '../../context/LanguageContext'
import { SEASON_KEYS } from '../../i18n/translations'

export default function LandConditionCard({ landDetails }) {
  const { t } = useLanguage()
  if (!landDetails) return null

  const soilType = landDetails.soilType
  const seasonRaw = landDetails.season || 'Any'
  const seasonKey = SEASON_KEYS[seasonRaw] || SEASON_KEYS[seasonRaw.charAt(0).toUpperCase() + seasonRaw.slice(1)]

  const items = [
    { label: t('land.latitude'), value: landDetails.lat ? `${landDetails.lat.toFixed(4)}°` : '—' },
    { label: t('land.longitude'), value: landDetails.lon ? `${landDetails.lon.toFixed(4)}°` : '—' },
    { label: t('land.state'), value: landDetails.state || '—' },
    { label: t('land.district'), value: landDetails.district || '—' },
    { label: t('land.village'), value: landDetails.village || '—' },
    { label: t('land.soilType'), value: soilType ? t(`soilType.${soilType.toLowerCase()}`) : '—' },
    { label: t('land.soilPh'), value: landDetails.soilPh || '—' },
    { label: t('land.moisture'), value: landDetails.moisture ? `${landDetails.moisture}%` : '—' },
    { label: t('land.season'), value: seasonRaw === 'Any' ? t('land.any') : seasonKey ? t(seasonKey) : seasonRaw },
  ]

  return (
    <div className="glass-card-green p-5">
      <p className="section-title">{t('land.title')}</p>
      <div className="space-y-2">
        {items.map((item, i) => (
          <div key={i} className="flex justify-between items-center py-1.5 border-b border-white/5 last:border-0">
            <span className="text-xs text-primary/70 font-medium">{item.label}</span>
            <span className="text-xs font-bold text-primary/90">{item.value}</span>
          </div>
        ))}
      </div>
    </div>
  )
}
