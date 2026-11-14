import { NavLink } from 'react-router-dom'
import { useAuth } from '../context/AuthContext'
import { useLanguage } from '../context/LanguageContext'
import { getNavigationForRole, isAdmin } from '../config/access'

export default function Sidebar({ open = false, onClose = () => {} }) {
  const { user } = useAuth()
  const { t } = useLanguage()
  const groups = getNavigationForRole(user)
  const showGroupLabels = isAdmin(user)

  return (
    <aside
      id="app-sidebar"
      aria-label={t('nav.primary')}
      className={`app-sidebar w-56 backdrop-blur-xl border-r flex flex-col shrink-0 h-screen fixed inset-y-0 left-0 z-50 transition-transform duration-200 ease-out lg:sticky lg:translate-x-0 lg:z-30 ${
        open ? 'translate-x-0 shadow-2xl' : '-translate-x-full'
      }`}
    >
      <div className="flex items-center justify-between gap-2.5 px-5 py-4 border-b border-white/5">
        <div className="flex items-center gap-2.5 min-w-0">
          <div className="brand-mark" />
          <div className="min-w-0">
            <span className="block text-[13px] font-extrabold text-primary uppercase tracking-[0.14em] leading-tight">
              Agri<span className="text-green-400">Orchard</span>
            </span>
            <span className="block text-[9px] text-muted/60 uppercase tracking-[0.22em] font-medium">
              {t('nav.smartAgriculture')}
            </span>
          </div>
        </div>
        <button
          type="button"
          onClick={onClose}
          className="lg:hidden p-1.5 rounded-lg text-muted/70 hover:text-primary hover:bg-green-500/10 transition-colors duration-200 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-green-500/50"
          aria-label={t('nav.closeMenu')}
        >
          <span aria-hidden="true">✕</span>
        </button>
      </div>
      <nav className="flex-1 py-3 px-2 space-y-4 overflow-y-auto">
        {groups.map((group) => (
          <div key={group.id} className="space-y-0.5">
            {showGroupLabels && group.labelKey && (
              <p className="px-3 pb-1.5 pt-2 text-[9px] font-semibold uppercase tracking-[0.2em] text-muted/45">
                {t(group.labelKey)}
              </p>
            )}
            {group.items.map((item) => (
              <NavLink
                key={item.to}
                to={item.to}
                end={item.to === '/'}
                onClick={onClose}
                className={({ isActive }) =>
                  `relative flex items-center gap-3 px-3 py-2.5 rounded-lg font-medium transition-all duration-200 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-green-500/50 ${
                    isActive
                      ? 'bg-green-700/30 text-green-300 border border-green-600/20'
                      : 'text-muted/70 hover:text-green-400 hover:bg-green-500/10'
                  }`
                }
              >
                {({ isActive }) => (
                  <>
                    {isActive && (
                      <span
                        className="absolute left-0 top-1/2 h-5 w-0.5 -translate-y-1/2 rounded-full bg-green-400"
                        aria-hidden="true"
                      />
                    )}
                    <span className="text-base" aria-hidden="true">{item.icon}</span>
                    <span className="text-[11px] uppercase tracking-[0.14em]">{t(item.key)}</span>
                  </>
                )}
              </NavLink>
            ))}
          </div>
        ))}
      </nav>
      <div className="px-4 py-3 border-t border-white/5">
        <div className="text-[10px] text-muted/70 font-medium tracking-wider uppercase">AgriOrchard AI v2.0.0</div>
      </div>
    </aside>
  )
}
