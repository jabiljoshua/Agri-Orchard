import { useState } from 'react'
import { motion } from 'framer-motion'
import { Link, Navigate, useNavigate } from 'react-router-dom'
import { useAuth } from '../context/AuthContext'
import { useLanguage } from '../context/LanguageContext'
import DistrictSelect from '../components/location/DistrictSelect'
import { TAMIL_NADU_STATE } from '../services/locationService'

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
    state: TAMIL_NADU_STATE,
  })
  const [error, setError] = useState('')
  const [fieldErrors, setFieldErrors] = useState({})
  const [submitting, setSubmitting] = useState(false)

  if (isAuthenticated) return <Navigate to="/" replace />

  const set = (key) => (e) => {
    setForm((f) => ({ ...f, [key]: e.target.value }))
    if (fieldErrors[key]) setFieldErrors((p) => ({ ...p, [key]: '' }))
  }

  const validate = () => {
    const errs = {}
    if (!form.name.trim()) errs.name = t('register.errNameRequired')
    if (!form.email.trim()) errs.email = t('login.errEmailRequired')
    else if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(form.email.trim())) errs.email = t('login.errEmailInvalid')
    if (!form.password) errs.password = t('login.errPasswordRequired')
    else if (form.password.length < 6) errs.password = t('register.errPasswordShort')
    if (form.phone && !/^\d{10}$/.test(form.phone.trim())) errs.phone = t('register.errPhoneInvalid')
    return errs
  }

  const handleSubmit = async (e) => {
    e.preventDefault()
    setError('')
    const errs = validate()
    setFieldErrors(errs)
    if (Object.keys(errs).length > 0) return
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
      <label htmlFor={`reg-${key}`} className="text-xs font-bold uppercase tracking-widest text-muted/60 block mb-1.5">{label}</label>
      <input
        id={`reg-${key}`}
        type={type}
        value={form[key]}
        onChange={set(key)}
        placeholder={placeholder}
        className={`input-field ${fieldErrors[key] ? 'border-red-500/50' : ''}`}
        required={type !== 'text' || key === 'name' || key === 'email'}
        autoComplete="off"
        aria-invalid={!!fieldErrors[key]}
        aria-describedby={fieldErrors[key] ? `reg-${key}-error` : undefined}
      />
      {fieldErrors[key] && (
        <p id={`reg-${key}-error`} className="text-[11px] text-red-400 mt-1" role="alert">{fieldErrors[key]}</p>
      )}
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
            <DistrictSelect
              state={form.state}
              value={form.district}
              onChange={(value) => {
                setForm((prev) => ({ ...prev, district: value }))
                setFieldErrors((prev) => ({ ...prev, district: '' }))
              }}
              required={false}
              labelClass="text-xs font-bold uppercase tracking-widest text-muted/60 block mb-1.5"
              selectClass="input-field"
            />
            <div>
              <label htmlFor="reg-state" className="text-xs font-bold uppercase tracking-widest text-muted/60 block mb-1.5">{t('register.state')}</label>
              <input id="reg-state" type="text" value={form.state} disabled className="input-field opacity-50" />
            </div>
          </div>

          {error && (
            <div className="text-xs text-red-400 bg-red-500/10 border border-red-500/20 rounded-lg px-3 py-2" role="alert">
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
