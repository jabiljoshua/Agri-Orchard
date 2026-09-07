import { useLanguage } from '../../context/LanguageContext'

export default function Footer() {
  const { t } = useLanguage()
  return (
    <footer className="bg-surface border-t border-white/8 py-5">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 text-center">
        <p className="text-xs text-primary/60 font-medium">
          {t('footer.title')}
        </p>
      </div>
    </footer>
  )
}
