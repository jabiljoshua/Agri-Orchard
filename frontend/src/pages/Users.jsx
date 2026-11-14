import { useState, useEffect, useCallback } from 'react'
import { motion } from 'framer-motion'
import { listUsers } from '../services/api'
import { useLanguage } from '../context/LanguageContext'
import { ROLES } from '../config/access'
import PageHeader from '../components/common/PageHeader'
import PageSkeleton from '../components/common/PageSkeleton'
import EmptyState from '../components/common/EmptyState'
import ErrorBanner from '../components/common/ErrorBanner'

export default function Users() {
  const { t } = useLanguage()
  const [users, setUsers] = useState([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')

  const loadUsers = useCallback(async () => {
    setLoading(true)
    setError('')
    try {
      const res = await listUsers()
      setUsers(res.users || [])
    } catch (err) {
      setError(err.message || t('users.failed'))
    } finally {
      setLoading(false)
    }
  }, [t])

  useEffect(() => {
    loadUsers()
  }, [loadUsers])

  if (loading) return <PageSkeleton cards={2} />

  return (
    <motion.div initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }} className="space-y-5">
      <PageHeader title={t('users.title')} subtitle={t('users.subtitle')} />

      <div className="glass-card p-5">
        {error ? (
          <ErrorBanner message={error} onRetry={loadUsers} />
        ) : users.length === 0 ? (
          <EmptyState icon="👥" title={t('users.empty')} description={t('users.emptyDesc')} />
        ) : (
          <div className="overflow-x-auto">
            <table className="app-table min-w-[720px] text-left" aria-label={t('users.title') || 'Users'}>
              <thead>
                <tr className="text-[10px] uppercase tracking-widest text-muted/60">
                  <th scope="col" className="pb-2 pr-3">{t('users.name')}</th>
                  <th scope="col" className="pb-2 pr-3">{t('users.email')}</th>
                  <th scope="col" className="pb-2 pr-3">{t('users.role')}</th>
                  <th scope="col" className="pb-2 pr-3">{t('users.district')}</th>
                  <th scope="col" className="pb-2 pr-3">{t('users.state')}</th>
                  <th scope="col" className="pb-2">{t('users.joined')}</th>
                </tr>
              </thead>
              <tbody>
                {users.map((u) => (
                  <tr key={u.id}>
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
                        u.role === ROLES.ADMIN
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
