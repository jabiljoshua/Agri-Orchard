import { useLanguage } from '../../context/LanguageContext'

export default function LoadingSpinner({ message, size = 'md' }) {
  const { t } = useLanguage()
  const sizes = {
    sm: 'w-5 h-5 border-2',
    md: 'w-8 h-8 border-[3px]',
    lg: 'w-12 h-12 border-4',
  }

  return (
    <div className="flex flex-col items-center justify-center gap-3 py-8">
      <div className={`${sizes[size]} border-green-800 border-t-green-400 rounded-full animate-spin`} />
      <p className="text-sm text-primary/70 font-medium">{message || t('common.loading')}</p>
    </div>
  )
}
