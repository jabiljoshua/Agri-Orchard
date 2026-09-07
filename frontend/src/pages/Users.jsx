import { useState, useEffect } from 'react'
import { motion } from 'framer-motion'
import { listUsers } from '../services/api'
import { useLanguage } from '../context/LanguageContext'

export default function Users() {
  const { t } = useLanguage()
  const [users, setUsers] = useState([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')

  useEffect(() => {
    listUsers()
      .then((res) => setUsers(res.users || []))
      .catch((err) => setError(err.message || t('users.failed')))
      .finally(() => setLoading(false))
  }, [t])

  return (
    <motion.div initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }} className="space-y-5">
      <div>
        <h1 className="text-lg font-extrabold text-primary">{t('users.title')}</h1>
        <p className="text-xs text-muted/70">{t('users.subtitle')}</p>
      </div>

      <div className="glass-card p-5">
        {error ? (
          <div className="text-xs text-terracotta-400 bg-terracotta-500/10 border border-terracotta-500/20 rounded-lg px-3 py-2">
            {error}
          </div>
        ) : loading ? (
          <div className="flex items-center justify-center h-24">
            <div className="w-6 h-6 border-2 border-gold-400 border-t-transparent rounded-full animate-spin" />
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left">
              <thead>
                <tr className="text-[10px] uppercase tracking-widest text-muted/50 border-b border-white/10">
                  <th className="pb-2 pr-3">{t('users.name')}</th>
                  <th className="pb-2 pr-3">{t('users.email')}</th>
                  <th className="pb-2 pr-3">{t('users.role')}</th>
                  <th className="pb-2 pr-3">{t('users.district')}</th>
                  <th className="pb-2 pr-3">{t('users.state')}</th>
                  <th className="pb-2">{t('users.joined')}</th>
                </tr>
              </thead>
              <tbody>
                {users.map((u) => (
                  <tr key={u.id} className="border-b border-white/5 last:border-0">
                    <td className="py-2.5 pr-3">
                      <div className="flex items-center gap-2.5">
                        <div className="w-7 h-7 rounded-full bg-green-700/50 flex items-center justify-center text-xs text-white font-bold border border-green-500/20">
                          {(u.name || '?').charAt(0).toUpperCase()}
                        </div>
                        <span className="text-xs font-bold text-primary">{u.name}</span>
                      </div>
                    </td>
                    <td className="py-2.5 pr-3 text-xs text-muted/80">{u.email}</td>
                    <td className="py-2.5 pr-3">
                      <span className={`text-[10px] font-semibold uppercase tracking-widest px-2 py-0.5 rounded-full border ${
                        u.role === 'Admin'
                          ? 'bg-gold-500/10 text-gold-400 border-gold-500/20'
                          : 'bg-green-600/10 text-green-400 border-green-500/20'
                      }`}>
                        {u.role}
                      </span>
                    </td>
                    <td className="py-2.5 pr-3 text-xs text-muted/80">{u.district || '—'}</td>
                    <td className="py-2.5 pr-3 text-xs text-muted/80">{u.state || '—'}</td>
                    <td className="py-2.5 text-xs text-muted/60">
                      {u.created_at ? new Date(u.created_at).toLocaleDateString() : '—'}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </motion.div>
  )
}
