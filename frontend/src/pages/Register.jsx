import { useState } from 'react'
import { motion } from 'framer-motion'
import { Link, Navigate, useNavigate } from 'react-router-dom'
import { useAuth } from '../context/AuthContext'
import { useLanguage } from '../context/LanguageContext'

export default function Register() {
  const { register, isAuthenticated } = useAuth()
  const { t } = useLanguage()
  const navigate = useNavigate()
  const [form, setForm] = useState({
    name: '',
    email: '',
    password: '',
    phone: '',
    village: '',
    district: '',
    state: '',
  })
  const [error, setError] = useState('')
  const [submitting, setSubmitting] = useState(false)

  if (isAuthenticated) return <Navigate to="/" replace />

  const set = (key) => (e) => setForm((f) => ({ ...f, [key]: e.target.value }))

  const handleSubmit = async (e) => {
    e.preventDefault()
    setError('')
    setSubmitting(true)
    try {
      await register(form)
      navigate('/', { replace: true })
    } catch (err) {
      setError(err.message || t('register.error'))
    } finally {
      setSubmitting(false)
    }
  }

  const field = (label, key, type = 'text', placeholder = '') => (
    <div>
      <label className="text-xs font-bold uppercase tracking-widest text-muted/60 block mb-1.5">{label}</label>
      <input type={type} value={form[key]} onChange={set(key)} placeholder={placeholder} className="input-field" required={type !== 'text' || key === 'name' || key === 'email'} autoComplete="off" />
    </div>
  )

  return (
    <motion.div
      initial={{ opacity: 0, y: 12 }}
      animate={{ opacity: 1, y: 0 }}
      className="max-w-md mx-auto py-10"
    >
      <div className="glass-card p-7 space-y-5 w-full">
        <div className="text-center space-y-1">
          <div className="auth-brand">
            <div className="brand-mark" />
            <div>
              <div className="auth-brand-name">Agri<span>Orchard</span></div>
              <div className="auth-brand-tag">{t('nav.smartAgriculture')}</div>
            </div>
          </div>
          <h1 className="text-lg font-extrabold text-primary mt-3">{t('register.title')}</h1>
          <p className="text-xs text-muted/70">{t('register.subtitle')}</p>
        </div>

        <form onSubmit={handleSubmit} className="space-y-4">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div className="sm:col-span-2">{field(t('register.fullName'), 'name', 'text', 'e.g. Suresh Kumar')}</div>
            <div className="sm:col-span-2">{field(t('register.email'), 'email', 'email', 'you@example.com')}</div>
            <div className="sm:col-span-2">{field(t('register.password'), 'password', 'password', t('register.passwordHint'))}</div>
            {field(t('register.phone'), 'phone', 'tel', '9876543210')}
            {field(t('register.village'), 'village', 'text', 'e.g. Melur')}
            {field(t('register.district'), 'district', 'text', 'e.g. Madurai')}
            {field(t('register.state'), 'state', 'text', 'e.g. Tamil Nadu')}
          </div>

          {error && (
            <div className="text-xs text-terracotta-400 bg-terracotta-500/10 border border-terracotta-500/20 rounded-lg px-3 py-2">
              {error}
            </div>
          )}

          <button type="submit" className="btn-primary w-full justify-center" disabled={submitting}>
            {submitting ? t('register.creating') : t('register.createAccount')}
          </button>
        </form>

        <p className="text-center text-xs text-muted/70">
          {t('register.haveAccount')}{' '}
          <Link to="/login" className="text-gold-400 hover:text-gold-300 font-semibold">
            {t('register.signIn')}
          </Link>
        </p>
      </div>
    </motion.div>
  )
}
