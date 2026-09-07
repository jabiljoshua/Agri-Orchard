import { useState } from 'react'
import { motion } from 'framer-motion'
import { Link, Navigate, useLocation, useNavigate } from 'react-router-dom'
import { useAuth } from '../context/AuthContext'
import { useLanguage } from '../context/LanguageContext'

export default function Login() {
  const { login, isAuthenticated } = useAuth()
  const { t } = useLanguage()
  const navigate = useNavigate()
  const location = useLocation()
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [error, setError] = useState('')
  const [submitting, setSubmitting] = useState(false)
  const [showForgot, setShowForgot] = useState(false)

  if (isAuthenticated) return <Navigate to="/" replace />

  const from = location.state?.from || '/'

  const handleSubmit = async (e) => {
    e.preventDefault()
    setError('')
    setSubmitting(true)
    try {
      await login(email, password)
      navigate(from, { replace: true })
    } catch (err) {
      setError(err.message || t('login.error'))
    } finally {
      setSubmitting(false)
    }
  }

  return (
    <motion.div
      initial={{ opacity: 0, y: 12 }}
      animate={{ opacity: 1, y: 0 }}
      className="max-w-sm mx-auto py-10"
    >
      <div className="glass-card p-7 space-y-6 w-full">
        <div className="text-center space-y-1">
          <div className="auth-brand">
            <div className="brand-mark" />
            <div>
              <div className="auth-brand-name">Agri<span>Orchard</span></div>
              <div className="auth-brand-tag">{t('nav.smartAgriculture')}</div>
            </div>
          </div>
          <h1 className="text-lg font-extrabold text-primary mt-3">{t('login.welcome')}</h1>
          <p className="text-xs text-muted/70">{t('login.subtitle')}</p>
        </div>

        <form onSubmit={handleSubmit} className="space-y-4">
          <div>
            <label className="text-xs font-bold uppercase tracking-widest text-muted/60 block mb-1.5">{t('login.email')}</label>
            <input
              type="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="you@example.com"
              className="input-field"
              required
              autoComplete="email"
            />
          </div>
          <div>
            <div className="flex items-center justify-between mb-1.5">
              <label className="text-xs font-bold uppercase tracking-widest text-muted/60">{t('login.password')}</label>
              <button
                type="button"
                onClick={() => setShowForgot((s) => !s)}
                className="text-[11px] font-semibold text-gold-400 hover:text-gold-300 transition-all duration-200"
              >
                {t('login.forgot')}
              </button>
            </div>
            <input
              type="password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder="••••••••"
              className="input-field"
              required
              autoComplete="current-password"
            />
          </div>

          {showForgot && (
            <div className="text-xs text-muted/70 bg-white/5 border border-white/10 rounded-lg px-3 py-2">
              {t('login.forgotNotice', { email: 'admin@agriorchard.ai' })}
            </div>
          )}

          {error && (
            <div className="text-xs text-terracotta-400 bg-terracotta-500/10 border border-terracotta-500/20 rounded-lg px-3 py-2">
              {error}
            </div>
          )}

          <button type="submit" className="btn-primary w-full justify-center" disabled={submitting}>
            {submitting ? t('login.signingIn') : t('login.signIn')}
          </button>
        </form>

        <div className="text-center text-xs text-muted/70 space-y-1.5">
          <p>
            {t('login.noAccount')}{' '}
            <Link to="/register" className="text-gold-400 hover:text-gold-300 font-semibold">
              {t('login.createOne')}
            </Link>
          </p>
          <p className="text-[10px] text-muted/50">
            {t('login.demoAdmin')}
          </p>
        </div>
      </div>
    </motion.div>
  )
}
