import { useLanguage } from '../../context/LanguageContext'
import { seasonLabel } from '../../i18n/translations'

export default function FarmCard({
  farm,
  onView,
  onEdit,
  onDelete,
  onUseForRecommendation,
  isDeleting = false,
}) {
  const { t } = useLanguage()

  const locationParts = [
    farm.village,
    farm.district,
    farm.state,
  ].filter(Boolean)

  const areaUnitLabel = {
    acres: t('farmProfile.areaUnitAcres'),
    hectares: t('farmProfile.areaUnitHectares'),
    sq_m: t('farmProfile.areaUnitSqM'),
    sq_meters: t('farmProfile.areaUnitSqM'),
  }[farm.area_unit] || farm.area_unit || t('farmProfile.areaUnitAcres')

  const formatDate = (dateStr) => {
    if (!dateStr) return ''
    try {
      return new Date(dateStr).toLocaleDateString()
    } catch {
      return dateStr
    }
  }

  return (
    <div className="glass-card p-5 hover:border-gold-500/30 transition-colors duration-200 group">
      <div className="flex items-start justify-between gap-3 mb-3">
        <div className="min-w-0 flex-1">
          <h3 className="text-base font-extrabold text-primary truncate group-hover:text-gold-400 transition-colors">
            {farm.farm_name || farm.name || 'Unnamed Farm'}
          </h3>
          {locationParts.length > 0 && (
            <p className="text-xs text-muted/70 truncate mt-0.5">
              {locationParts.join(', ')}
            </p>
          )}
        </div>
        {farm.is_active && (
          <span className="badge text-[9px] text-green-400 border border-green-500/30 bg-green-600/10 shrink-0">
            {t('farmProfile.active')}
          </span>
        )}
      </div>

      <div className="grid grid-cols-2 gap-2 mb-4 text-xs">
        <div>
          <span className="text-muted/60">{t('farmProfile.landArea')}: </span>
          <span className="text-primary font-medium">
            {farm.land_area ? `${Number(farm.land_area).toLocaleString()} ${areaUnitLabel}` : '—'}
          </span>
        </div>
        <div>
          <span className="text-muted/60">{t('farmProfile.soilType')}: </span>
          <span className="text-primary font-medium">
            {farm.soil_type ? t(`soilType.${farm.soil_type}`) || farm.soil_type : '—'}
          </span>
        </div>
        <div>
          <span className="text-muted/60">{t('farmProfile.preferredSeason')}: </span>
          <span className="text-primary font-medium">
            {farm.preferred_season ? seasonLabel(t, farm.preferred_season) : '—'}
          </span>
        </div>
        <div>
          <span className="text-muted/60">{t('farmProfile.lastUpdated')}: </span>
          <span className="text-primary font-medium">
            {farm.updated_at ? formatDate(farm.updated_at) : '—'}
          </span>
        </div>
      </div>

      <div className="flex items-center gap-2 flex-wrap">
        <button
          onClick={() => onView?.(farm)}
          disabled={isDeleting}
          className="flex-1 sm:flex-initial text-[10px] font-semibold py-2 px-3 rounded-lg bg-green-700/30 border border-green-600/20 text-primary hover:bg-green-700/50 transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
          title={t('farmProfile.viewFarm')}
        >
          {t('farmProfile.view')}
        </button>
        <button
          onClick={() => onEdit?.(farm)}
          disabled={isDeleting}
          className="flex-1 sm:flex-initial text-[10px] font-semibold py-2 px-3 rounded-lg bg-sky-500/10 border border-sky-500/20 text-sky-400 hover:bg-sky-500/20 transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
          title={t('farmProfile.editFarm')}
        >
          {t('farmProfile.edit')}
        </button>
        <button
          onClick={() => onUseForRecommendation?.(farm)}
          disabled={isDeleting}
          className="flex-1 sm:flex-initial text-[10px] font-semibold py-2 px-3 rounded-lg bg-gold-500/10 border border-gold-500/20 text-gold-400 hover:bg-gold-500/20 transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
          title={t('farmProfile.useForRecommendation')}
        >
          {t('farmProfile.useForRecommendation')}
        </button>
        <button
          onClick={() => onDelete?.(farm)}
          disabled={isDeleting}
          className="flex-1 sm:flex-initial text-[10px] font-semibold py-2 px-3 rounded-lg bg-terracotta-500/10 border border-terracotta-500/20 text-terracotta-400 hover:bg-terracotta-500/20 transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
          title={t('farmProfile.deleteFarmBtn')}
        >
          {isDeleting ? '...' : t('farmProfile.deleteFarm')}
        </button>
      </div>
    </div>
  )
}