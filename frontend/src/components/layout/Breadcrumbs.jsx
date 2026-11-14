import { Link, useLocation } from 'react-router-dom'
import { useLanguage } from '../../context/LanguageContext'
import { getRouteMeta } from '../../config/pageMeta'

export default function Breadcrumbs() {
  const { t } = useLanguage()
  const { pathname } = useLocation()
  const meta = getRouteMeta(pathname)
  const label = meta ? t(meta.titleKey) : t('nav.dashboard')
  const isHome = pathname === '/'

  return (
    <nav aria-label={t('breadcrumbs.label')} className="mb-4 min-h-[1.25rem]">
      <ol className="flex flex-wrap items-center gap-1.5 text-[11px] font-medium text-muted/60">
        <li className="flex items-center gap-1.5">
          <Link
            to="/"
            className="hover:text-green-400 transition-colors duration-200 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-green-500/50 rounded px-0.5"
            aria-current={isHome ? 'page' : undefined}
          >
            {t('breadcrumbs.home')}
          </Link>
        </li>
        {!isHome && (
          <li className="flex items-center gap-1.5" aria-current="page">
            <span aria-hidden="true" className="text-muted/40">
              /
            </span>
            <span className="text-primary/80">{label}</span>
          </li>
        )}
      </ol>
    </nav>
  )
}
