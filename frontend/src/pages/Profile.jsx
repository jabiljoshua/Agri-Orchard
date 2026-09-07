import { motion } from 'framer-motion'
import { useNavigate } from 'react-router-dom'
import { useAuth } from '../context/AuthContext'
import { useLanguage } from '../context/LanguageContext'

export default function Profile() {
  const { user, logout } = useAuth()
  const { t } = useLanguage()
  const navigate = useNavigate()

  const rows = [
    ['profile.role', user?.role],
    ['profile.email', user?.email],
    ['profile.phone', user?.phone || '—'],
    ['profile.village', user?.village || '—'],
    ['profile.district', user?.district || '—'],
    ['profile.state', user?.state || '—'],
    ['profile.memberSince', user?.created_at ? new Date(user.created_at).toLocaleDateString() : '—'],
  ]

  return (
    <motion.div initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }} className="max-w-xl space-y-5">
      <h1 className="text-lg font-extrabold text-primary">{t('profile.title')}</h1>

      <div className="glass-card p-6 space-y-5">
        <div className="flex items-center gap-4">
          <div className="w-14 h-14 rounded-full bg-green-700/50 flex items-center justify-center text-xl text-white font-bold border border-green-500/20">
            {(user?.name || '?').charAt(0).toUpperCase()}
          </div>
          <div>
            <div className="text-base font-extrabold text-primary">{user?.name}</div>
            <span className="inline-flex items-center text-[10px] font-semibold uppercase tracking-widest px-2 py-0.5 rounded-full bg-green-600/20 text-green-400 border border-green-500/20">
              {user?.role}
            </span>
          </div>
        </div>

        <div className="space-y-2">
          {rows.map(([labelKey, value]) => (
            <div key={labelKey} className="flex items-center justify-between py-2 border-b border-white/5 last:border-0">
              <span className="text-xs text-muted/60 font-medium uppercase tracking-widest">{t(labelKey)}</span>
              <span className="text-sm text-primary font-semibold">{value}</span>
            </div>
          ))}
        </div>

        <div className="flex gap-3 pt-1">
          <button
            onClick={() => navigate('/farm-profile')}
            className="btn-primary flex-1 justify-center"
          >
            {t('profile.manageFarms')}
          </button>
          <button
            onClick={() => { logout(); navigate('/') }}
            className="flex-1 justify-center px-4 py-2 rounded-xl text-xs font-bold uppercase tracking-widest bg-terracotta-500/10 text-terracotta-400 border border-terracotta-500/20 hover:bg-terracotta-500/20 transition-all duration-200"
          >
            {t('profile.logOut')}
          </button>
        </div>
      </div>
    </motion.div>
  )
}
