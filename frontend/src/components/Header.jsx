import { useState, useEffect, useRef } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { useAuth } from '../context/AuthContext'
import { useLanguage } from '../context/LanguageContext'
import { isAdmin } from '../config/access'

export default function Header({ farmName, location, farmList, selectedFarmId, onFarmChange, sidebarOpen, onToggleSidebar }) {
  const { user, isAuthenticated, logout } = useAuth()
  const { t } = useLanguage()
  const navigate = useNavigate()
  const [menuOpen, setMenuOpen] = useState(false)
  const menuButtonRef = useRef(null)
  const menuRef = useRef(null)

  // Close the account menu on Escape and support roving keyboard navigation
  useEffect(() => {
    if (!menuOpen) return
    const items = () => Array.from(menuRef.current?.querySelectorAll('[role="menuitem"]') || [])
    items()[0]?.focus()

    const onKey = (e) => {
      const menuItems = items()
      const currentIndex = menuItems.indexOf(document.activeElement)
      if (e.key === 'Escape') {
        setMenuOpen(false)
        menuButtonRef.current?.focus()
      } else if (e.key === 'ArrowDown') {
        e.preventDefault()
        menuItems[(currentIndex + 1) % menuItems.length]?.focus()
      } else if (e.key === 'ArrowUp') {
        e.preventDefault()
        menuItems[(currentIndex - 1 + menuItems.length) % menuItems.length]?.focus()
      } else if (e.key === 'Home') {
        e.preventDefault()
        menuItems[0]?.focus()
      } else if (e.key === 'End') {
        e.preventDefault()
        menuItems[menuItems.length - 1]?.focus()
      } else if (e.key === 'Tab' && menuRef.current?.contains(document.activeElement)) {
        setMenuOpen(false)
      }
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [menuOpen])

  return (
    <header className="app-header h-14 backdrop-blur-xl border-b flex items-center justify-between gap-3 px-4 sm:px-6 sticky top-0 z-40">
      <div className="flex items-center gap-3 min-w-0">
        {onToggleSidebar && (
          <button
            type="button"
            onClick={onToggleSidebar}
            className="lg:hidden p-2 -ml-1 rounded-lg text-muted/70 hover:text-primary hover:bg-green-500/10 transition-colors duration-200 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-green-500/50"
            aria-label={sidebarOpen ? t('nav.closeMenu') : t('nav.openMenu')}
            aria-expanded={sidebarOpen}
            aria-controls="app-sidebar"
          >
            <span aria-hidden="true" className="text-base leading-none">☰</span>
          </button>
        )}
        <div className="min-w-0 flex items-center gap-3">
          {farmName ? (
            <>
              <span className="text-sm font-bold text-primary truncate max-w-[40vw] sm:max-w-none">{farmName}</span>
              {location && (
                <span className="text-xs text-muted/70 font-medium hidden sm:inline">
                  {location}
                </span>
              )}
            </>
          ) : (
            <Link to="/farm-profile" className="text-xs text-green-300/80 hover:text-green-200 font-medium focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-green-500/50 rounded">
              {t('header.setupFarm')}
            </Link>
          )}
        </div>
      </div>

      <div className="flex items-center gap-3">
        {farmList && farmList.length > 1 && (
          <label className="sr-only" htmlFor="farm-switcher">
            {t('header.selectFarm')}
          </label>
        )}
        {farmList && farmList.length > 1 && (
          <select
            id="farm-switcher"
            value={selectedFarmId || ''}
            onChange={(e) => onFarmChange?.(e.target.value)}
            className="input-field text-xs py-1.5 px-2.5 w-auto max-w-[160px]"
          >
            {farmList.map((f) => {
              const isActive = f.is_active === true
              return (
                <option key={f.farm_id} value={f.farm_id}>
                  {isActive ? '⭐ ' : ''}{f.farm_name || f.farmer_name || f.farm_id} {t('common.separator')} {f.district || f.location?.district || ''}
                </option>
              )
            })}
          </select>
        )}

        {isAuthenticated ? (
          <div className="relative">
            <button
              ref={menuButtonRef}
              onClick={() => setMenuOpen((o) => !o)}
              className="w-8 h-8 rounded-full bg-green-700/50 flex items-center justify-center text-xs text-white font-bold border border-green-500/20 hover:border-green-500/50 transition-all duration-200 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-green-500/60"
              title={user?.name}
              aria-label={t('header.userMenu')}
              aria-haspopup="menu"
              aria-expanded={menuOpen}
              aria-controls="account-menu"
            >
              {(user?.name || '?').charAt(0).toUpperCase()}
            </button>
            {menuOpen && (
              <>
                <div className="fixed inset-0 z-40" onClick={() => setMenuOpen(false)} aria-hidden="true" />
                <div ref={menuRef} id="account-menu" role="menu" className="absolute right-0 top-10 z-50 w-44 glass-card p-1.5 space-y-0.5">
                  <div className="px-3 py-2 border-b border-white/5 mb-1">
                    <div className="text-xs font-bold text-primary truncate">{user?.name}</div>
                    <div className="text-[10px] text-muted/60 truncate">{user?.email}</div>
                  </div>
                  <button
                    role="menuitem"
                    onClick={() => { setMenuOpen(false); navigate('/profile') }}
                    className="w-full text-left flex items-center gap-2 px-3 py-2 rounded-lg text-xs text-muted/80 hover:text-primary hover:bg-green-500/10 transition-all duration-200 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-green-500/50"
                  >
                    {t('header.myProfile')}
                  </button>
                  {isAdmin(user) && (
                    <button
                      role="menuitem"
                      onClick={() => { setMenuOpen(false); navigate('/users') }}
                    className="w-full text-left flex items-center gap-2 px-3 py-2 rounded-lg text-xs text-muted/80 hover:text-primary hover:bg-green-500/10 transition-all duration-200 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-green-500/50"
                    >
                      {t('header.users')}
                    </button>
                  )}
                  <button
                    role="menuitem"
                    onClick={() => { setMenuOpen(false); logout(); navigate('/') }}
                    className="w-full text-left flex items-center gap-2 px-3 py-2 rounded-lg text-xs text-red-400 hover:bg-red-500/10 transition-all duration-200 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-red-500/50"
                  >
                    {t('header.logOut')}
                  </button>
                </div>
              </>
            )}
          </div>
        ) : (
          <button
            onClick={() => navigate('/login')}
            className="text-xs font-bold uppercase tracking-widest px-3 py-1.5 rounded-lg bg-green-700/40 text-green-300 border border-green-500/20 hover:bg-green-700/60 transition-all duration-200 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-green-500/60"
          >
            {t('header.logIn')}
          </button>
        )}
      </div>
    </header>
  )
}
