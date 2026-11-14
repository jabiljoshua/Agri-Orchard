import { useLanguage } from '../../context/LanguageContext'

export default function ErrorBanner({ message, onRetry }) {
  const { t } = useLanguage()
  return (
    <div className="glass-card-terracotta p-5 text-center" role="alert">
      <div className="text-3xl mb-2" aria-hidden="true">⚠️</div>
      <p className="text-red-400 font-bold text-sm mb-1">{t('common.errorTitle')}</p>
      <p className="text-primary/70 text-xs mb-3">{message}</p>
      {onRetry && (
        <button
          onClick={onRetry}
          className="bg-red-600 hover:bg-red-500 text-white text-xs font-semibold py-2 px-5 rounded-xl transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-red-400/60"
        >
          {t('common.tryAgain')}
        </button>
      )}
    </div>
  )
}
