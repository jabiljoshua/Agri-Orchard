import { useState, useRef } from 'react'
import { motion } from 'framer-motion'
import { useLanguage, SUPPORTED_LANGS } from '../context/LanguageContext'
import { useAuth } from '../context/AuthContext'
import { isAdmin } from '../config/access'
import PageHeader from '../components/common/PageHeader'

export default function Settings() {
  const { lang, setLang, t } = useLanguage()
  const { user, updateUserLanguage } = useAuth()
  const [draft, setDraft] = useState(lang)
  const [saving, setSaving] = useState(false)
  const [notice, setNotice] = useState(null)
  const noticeTimer = useRef(null)

  const dirty = draft !== lang

  const handleSave = async () => {
    setSaving(true)
    try {
      await updateUserLanguage(draft)
      setLang(draft)
      setNotice({ type: 'success', key: 'settings.saved' })
    } catch {
      setNotice({ type: 'error', key: 'settings.saveError' })
    } finally {
      setSaving(false)
      clearTimeout(noticeTimer.current)
      noticeTimer.current = setTimeout(() => setNotice(null), 4000)
    }
  }

  return (
    <motion.div initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }} className="max-w-xl space-y-5">
      <PageHeader title={t('settings.title')} subtitle={t('settings.subtitle')} />

      <div className="glass-card p-5 space-y-4">
        <div>
          <div className="text-xs font-bold uppercase tracking-widest text-muted/60 mb-2">{t('settings.interfaceLanguage')}</div>
          <p className="text-xs text-muted/80 mb-3">{t('settings.languageDesc')}</p>

          <div role="group" aria-label={t('settings.interfaceLanguage')} className="flex gap-2">
            {SUPPORTED_LANGS.map((option) => (
              <button
                key={option.value}
                type="button"
                className="lang-toggle"
                aria-pressed={draft === option.value}
                onClick={() => setDraft(option.value)}
              >
                {option.native}
              </button>
            ))}
          </div>
        </div>

        <div className="flex items-center gap-3 pt-2 border-t border-white/5">
          <button
            type="button"
            onClick={handleSave}
            disabled={!dirty || saving}
            className="bg-gradient-to-r from-green-700 to-green-600 hover:from-green-600 hover:to-green-500 text-white font-semibold py-2.5 px-6 rounded-xl transition-all duration-300 text-xs uppercase tracking-widest disabled:opacity-40 disabled:cursor-not-allowed"
          >
            {saving ? t('farmForm.saving') : t('settings.saveChanges')}
          </button>
          <p
            aria-live="polite"
            className={`text-xs font-medium ${
              notice?.type === 'error' ? 'text-red-400' : 'text-green-400'
            }`}
          >
            {notice ? t(notice.key) : ''}
          </p>
        </div>
      </div>

      <div className="glass-card p-5 space-y-4">
        <div>
          <div className="text-xs font-bold uppercase tracking-widest text-muted/60 mb-2">{t('settings.about')}</div>
          <div className="space-y-2 text-xs text-muted/80">
            <p><strong className="text-primary">AgriOrchard AI</strong> — v2.0.0</p>
            <p>{t('settings.aboutDesc1')}</p>
            <p className="text-muted/60">{t('settings.aboutDesc2')}</p>
          </div>
        </div>
      </div>

      {isAdmin(user) && (
        <div className="glass-card p-5 space-y-3">
          <div className="text-xs font-bold uppercase tracking-widest text-muted/60 mb-1">{t('settings.pipeline')}</div>
          <div className="space-y-1.5">
            {[
              'settings.agents.location',
              'settings.agents.cropSuitability',
              'settings.agents.yieldEconomics',
              'settings.agents.diseaseRisk',
              'settings.agents.recommendation',
            ].map((key) => (
              <div key={key} className="flex items-center gap-2 text-xs text-muted/70">
                <span className="w-1.5 h-1.5 rounded-full bg-green-500/50" />
                {t(key)}
              </div>
            ))}
          </div>
        </div>
      )}
    </motion.div>
  )
}
