import { useLanguage } from '../../context/LanguageContext'

export default function ErrorBanner({ message, onRetry }) {
  const { t } = useLanguage()
  return (
    <div className="glass-card-terracotta p-5 text-center">
      <div className="text-3xl mb-2">⚠️</div>
      <p className="text-terracotta-400 font-bold text-sm mb-1">{t('common.errorTitle')}</p>
      <p className="text-primary/70 text-xs mb-3">{message}</p>
      {onRetry && (
        <button
          onClick={onRetry}
          className="bg-terracotta-600 hover:bg-terracotta-500 text-white text-xs font-semibold py-2 px-5 rounded-xl transition-colors"
        >
          {t('common.tryAgain')}
        </button>
      )}
    </div>
  )
}
