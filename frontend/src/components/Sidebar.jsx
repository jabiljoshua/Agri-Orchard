import { NavLink } from 'react-router-dom'
import { useAuth } from '../context/AuthContext'
import { useLanguage } from '../context/LanguageContext'

const NAV_ITEMS = [
  { to: '/', key: 'nav.dashboard', icon: '📊' },
  { to: '/farm-profile', key: 'nav.farmProfile', icon: '🌾' },
  { to: '/recommendations', key: 'nav.recommendations', icon: '🌟' },
  { to: '/analytics', key: 'nav.analytics', icon: '📈' },
  { to: '/disease-risk', key: 'nav.diseaseRisk', icon: '🛡️' },
  { to: '/settings', key: 'nav.settings', icon: '⚙️' },
]

export default function Sidebar() {
  const { user, isAuthenticated } = useAuth()
  const { t } = useLanguage()

  const items = [...NAV_ITEMS]
  if (isAuthenticated) {
    items.push({ to: '/profile', key: 'nav.profile', icon: '👤' })
    if (user?.role === 'Admin') {
      items.push({ to: '/users', key: 'nav.users', icon: '👥' })
    }
  }

  return (
    <aside className="app-sidebar w-56 backdrop-blur-xl border-r flex flex-col shrink-0 h-screen sticky top-0">
      <div className="flex items-center gap-2.5 px-5 py-4 border-b border-white/5">
        <div className="brand-mark" />
        <div className="min-w-0">
          <span className="block text-[13px] font-extrabold text-primary uppercase tracking-[0.14em] leading-tight">
            Agri<span className="text-gold-400">Orchard</span>
          </span>
          <span className="block text-[9px] text-muted/60 uppercase tracking-[0.22em] font-medium">
            {t('nav.smartAgriculture')}
          </span>
        </div>
      </div>
      <nav className="flex-1 py-3 px-2 space-y-0.5 overflow-y-auto">
        {items.map((item) => (
          <NavLink
            key={item.to}
            to={item.to}
            end={item.to === '/'}
            className={({ isActive }) =>
              `flex items-center gap-3 px-3 py-2.5 rounded-lg font-medium transition-all duration-200 ${
                isActive
                  ? 'bg-green-700/30 text-green-300 border border-green-600/20'
                  : 'text-muted/70 hover:text-green-400 hover:bg-white/5'
              }`
            }
          >
            <span className="text-base">{item.icon}</span>
            <span className="text-[11px] uppercase tracking-[0.14em]">{t(item.key)}</span>
          </NavLink>
        ))}
      </nav>
      <div className="px-4 py-3 border-t border-white/5">
        <div className="text-[10px] text-muted/70 font-medium tracking-wider uppercase">AgriOrchard AI v2.0</div>
      </div>
    </aside>
  )
}
