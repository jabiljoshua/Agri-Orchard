import { useState } from 'react'
import { motion, AnimatePresence } from 'framer-motion'
import { useLanguage } from '../../context/LanguageContext'

export default function Navbar() {
  const { t } = useLanguage()
  const [mobileOpen, setMobileOpen] = useState(false)

  return (
    <nav className="bg-olive-900/80 backdrop-blur-xl border-b border-white/6 sticky top-0 z-50">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 py-3 flex items-center justify-between">
        <div className="flex items-center gap-3">
          <div className="w-9 h-9 rounded-xl flex items-center justify-center text-lg"
               style={{ background: 'linear-gradient(135deg, #2D6A4F, #52B788)', boxShadow: '0 0 14px rgba(82, 183, 136, 0.25)' }}>
            🌱
          </div>
          <div>
            <h1 className="text-base sm:text-lg font-extrabold text-primary leading-tight tracking-tight">
              Agri<span className="text-gold-400">Orchard</span> AI
            </h1>
            <p className="text-[10px] font-medium text-green-400/50 hidden sm:block tracking-wide">
              {t('nav.smartAgriculture')}
            </p>
          </div>
        </div>

        <div className="hidden sm:flex items-center gap-2">
          <a href="/" className="px-4 py-2 rounded-xl text-sm font-semibold bg-white/8 text-primary border border-white/8 hover:bg-white/12 transition-all">
            {t('nav.dashboard')}
          </a>
          <a href="/docs" className="px-4 py-2 rounded-xl text-sm font-medium text-muted/70 hover:text-primary/90 hover:bg-white/5 transition-all">
            {t('nav.apiDocs')}
          </a>
        </div>

        <button
          onClick={() => setMobileOpen(!mobileOpen)}
          className="sm:hidden p-2 rounded-lg text-muted/70 hover:bg-white/8 transition-colors"
        >
          {mobileOpen ? (
            <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round"><path d="M18 6L6 18M6 6l12 12"/></svg>
          ) : (
            <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round"><path d="M3 12h18M3 6h18M3 18h18"/></svg>
          )}
        </button>
      </div>

      <AnimatePresence>
        {mobileOpen && (
          <motion.div initial={{ height: 0, opacity: 0 }} animate={{ height: 'auto', opacity: 1 }} exit={{ height: 0, opacity: 0 }} transition={{ duration: 0.2 }}
            className="sm:hidden border-t border-white/6 overflow-hidden">
            <div className="px-4 py-3 space-y-1 bg-olive-900/95 backdrop-blur-xl">
              <a href="/" className="block px-4 py-2.5 rounded-xl text-sm font-semibold bg-white/8 text-primary border border-white/8">{t('nav.dashboard')}</a>
              <a href="/docs" className="block px-4 py-2.5 rounded-xl text-sm font-medium text-muted/70 hover:bg-white/5">{t('nav.apiDocs')}</a>
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </nav>
  )
}
