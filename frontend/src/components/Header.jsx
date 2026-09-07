import { useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { useAuth } from '../context/AuthContext'
import { useLanguage } from '../context/LanguageContext'

export default function Header({ farmName, location, farmList, selectedFarmId, onFarmChange }) {
  const { user, isAuthenticated, logout } = useAuth()
  const { t } = useLanguage()
  const navigate = useNavigate()
  const [menuOpen, setMenuOpen] = useState(false)

  return (
    <header className="app-header h-14 backdrop-blur-xl border-b flex items-center justify-between px-6 sticky top-0 z-40">
      <div className="flex items-center gap-3">
        {farmName ? (
          <>
            <span className="text-sm font-bold text-primary">{farmName}</span>
            {location && (
              <span className="text-xs text-muted/70 font-medium hidden sm:inline">
                {location}
              </span>
            )}
          </>
        ) : (
          <Link to="/farm-profile" className="text-xs text-gold-400/70 hover:text-gold-300 font-medium">
            {t('header.setupFarm')}
          </Link>
        )}
      </div>

      <div className="flex items-center gap-3">
        {farmList && farmList.length > 1 && (
          <select
            value={selectedFarmId || ''}
            onChange={(e) => onFarmChange?.(e.target.value)}
            className="input-field text-xs py-1.5 px-2.5 w-auto max-w-[160px]"
          >
            {farmList.map((f) => (
              <option key={f.farm_id} value={f.farm_id}>
                {f.farmer_name || f.farm_id} {t('common.separator')} {f.location?.district || ''}
              </option>
            ))}
          </select>
        )}

        {isAuthenticated ? (
          <div className="relative">
            <button
              onClick={() => setMenuOpen((o) => !o)}
              className="w-8 h-8 rounded-full bg-green-700/50 flex items-center justify-center text-xs text-white font-bold border border-green-500/20 hover:border-green-500/50 transition-all duration-200 cursor-pointer"
              title={user?.name}
            >
              {(user?.name || '?').charAt(0).toUpperCase()}
            </button>
            {menuOpen && (
              <>
                <div className="fixed inset-0 z-40" onClick={() => setMenuOpen(false)} />
                <div className="absolute right-0 top-10 z-50 w-44 glass-card p-1.5 space-y-0.5">
                  <div className="px-3 py-2 border-b border-white/5 mb-1">
                    <div className="text-xs font-bold text-primary truncate">{user?.name}</div>
                    <div className="text-[10px] text-muted/60 truncate">{user?.email}</div>
                  </div>
                  <button
                    onClick={() => { setMenuOpen(false); navigate('/profile') }}
                    className="w-full text-left flex items-center gap-2 px-3 py-2 rounded-lg text-xs text-muted/80 hover:text-primary hover:bg-white/5 transition-all duration-200"
                  >
                    {t('header.myProfile')}
                  </button>
                  {user?.role === 'Admin' && (
                    <button
                      onClick={() => { setMenuOpen(false); navigate('/users') }}
                      className="w-full text-left flex items-center gap-2 px-3 py-2 rounded-lg text-xs text-muted/80 hover:text-primary hover:bg-white/5 transition-all duration-200"
                    >
                      {t('header.users')}
                    </button>
                  )}
                  <button
                    onClick={() => { setMenuOpen(false); logout(); navigate('/') }}
                    className="w-full text-left flex items-center gap-2 px-3 py-2 rounded-lg text-xs text-terracotta-400 hover:bg-terracotta-500/10 transition-all duration-200"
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
            className="text-xs font-bold uppercase tracking-widest px-3 py-1.5 rounded-lg bg-green-700/40 text-green-300 border border-green-500/20 hover:bg-green-700/60 transition-all duration-200"
          >
            {t('header.logIn')}
          </button>
        )}
      </div>
    </header>
  )
}
