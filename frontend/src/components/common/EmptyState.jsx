import { useLanguage } from '../../context/LanguageContext'

export default function EmptyState({ icon = '🌾', title, description }) {
  const { t } = useLanguage()
  return (
    <div className="flex flex-col items-center justify-center py-12 text-center">
      <div className="text-5xl mb-4 drop-shadow-lg">{icon}</div>
      <h3 className="text-lg font-extrabold text-primary mb-1">{t(title)}</h3>
      <p className="text-sm text-primary/70 max-w-sm font-medium">{t(description)}</p>
    </div>
  )
}
