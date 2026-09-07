import { createContext, useContext, useState, useEffect, useCallback, useMemo } from 'react'
import { translations } from '../i18n/translations'
import { useAuth } from './AuthContext'

const LanguageContext = createContext(null)

const LANG_KEY = 'agri_lang'
export const SUPPORTED_LANGS = [
  { value: 'en', label: 'English', native: 'English' },
  { value: 'ta', label: 'Tamil', native: 'தமிழ்' },
]

export function isValidLang(value) {
  return value === 'en' || value === 'ta'
}

export function LanguageProvider({ children }) {
  const { user } = useAuth()

  const [lang, setLangState] = useState(() => {
    const stored = localStorage.getItem(LANG_KEY)
    if (isValidLang(stored)) return stored
    if (isValidLang(user?.language)) return user.language
    return 'en'
  })

  useEffect(() => {
    document.documentElement.lang = lang
  }, [lang])

  useEffect(() => {
    if (!localStorage.getItem(LANG_KEY) && isValidLang(user?.language)) {
      setLangState(user.language)
    }
  }, [user?.language])

  const setLang = useCallback((value) => {
    if (!isValidLang(value)) return
    localStorage.setItem(LANG_KEY, value)
    setLangState(value)
  }, [])

  const t = useCallback(
    (key, vars) => {
      const resolve = (tree, k) =>
        k.split('.').reduce((o, part) => (o == null ? undefined : o[part]), tree)
      let str = resolve(translations[lang], key)
      if (str == null) str = resolve(translations.en, key)
      if (str == null) return key
      if (vars) {
        for (const [k, v] of Object.entries(vars)) {
          str = str.replaceAll(`{${k}}`, String(v))
        }
      }
      return str
    },
    [lang]
  )

  const value = useMemo(
    () => ({ lang, setLang, t, isTamil: lang === 'ta' }),
    [lang, setLang, t]
  )

  return <LanguageContext.Provider value={value}>{children}</LanguageContext.Provider>
}

export function useLanguage() {
  const ctx = useContext(LanguageContext)
  if (!ctx) throw new Error('useLanguage must be used within a LanguageProvider')
  return ctx
}
