import { useLanguage } from '../../context/LanguageContext'

export default function MapSkeleton({ className = '' }) {
  const { t } = useLanguage()

  return (
    <div className={`flex flex-col items-center justify-center h-full min-h-[400px] bg-olive-950/50 border border-white/5 rounded-xl p-6 ${className}`}>
      <div className="animate-pulse space-y-4 w-full max-w-md">
        <div className="h-8 bg-white/10 rounded-lg" />
        <div className="h-6 bg-white/10 rounded w-3/4" />
        <div className="h-6 bg-white/10 rounded w-1/2" />
        <div className="h-64 bg-white/5 rounded-lg border border-white/5" />
        <div className="h-10 bg-white/10 rounded-lg" />
        <div className="h-10 bg-white/10 rounded-lg w-1/3" />
      </div>
      <p className="text-xs text-muted/50 mt-4 text-center">
        {t('farmProfile.loadingMap') || 'Loading map...'}
      </p>
    </div>
  )
}