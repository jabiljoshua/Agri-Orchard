import { useState, useEffect } from 'react'
import { motion } from 'framer-motion'

export default function Settings() {
  const [darkMode, setDarkMode] = useState(true)

  useEffect(() => {
    const saved = localStorage.getItem('agri_dark_mode')
    if (saved !== null) {
      const isDark = saved === 'true'
      setDarkMode(isDark)
      document.documentElement.setAttribute('data-theme', isDark ? 'dark' : 'light')
    }
  }, [])

  const toggleDarkMode = () => {
    const next = !darkMode
    setDarkMode(next)
    localStorage.setItem('agri_dark_mode', next)
    document.documentElement.setAttribute('data-theme', next ? 'dark' : 'light')
  }

  return (
    <motion.div initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }} className="max-w-xl space-y-5">
      <h1 className="text-lg font-extrabold text-cream-100">Settings</h1>

      <div className="glass-card p-5 space-y-4">
        <div>
          <div className="text-xs font-bold uppercase tracking-widest text-cream-300/30 mb-2">Preferences</div>
          <div className="space-y-3">
            <label className="flex items-center justify-between p-3 rounded-lg bg-white/5 cursor-pointer select-none" onClick={toggleDarkMode}>
              <div>
                <div className="text-xs font-semibold text-cream-100">Dark Mode</div>
                <div className="text-[10px] text-cream-300/30">Switch between dark and light theme</div>
              </div>
              <div
                className={`w-9 h-5 rounded-full relative transition-colors duration-300 ${
                  darkMode ? 'bg-green-600/50' : 'bg-white/10'
                }`}
              >
                <div
                  className={`absolute top-0.5 w-4 h-4 rounded-full bg-cream-100 transition-all duration-300 ${
                    darkMode ? 'right-0.5' : 'left-0.5'
                  }`}
                />
              </div>
            </label>
          </div>
        </div>
      </div>

      <div className="glass-card p-5 space-y-4">
        <div>
          <div className="text-xs font-bold uppercase tracking-widest text-cream-300/30 mb-2">About</div>
          <div className="space-y-2 text-xs text-cream-300/60">
            <p><strong className="text-cream-100">AgriOrchard AI</strong> — v2.0.0</p>
            <p>AI-powered precision fruit crop selection and monitoring system.</p>
            <p className="text-cream-300/30">Built for smart agriculture decision support.</p>
          </div>
        </div>
      </div>

      <div className="glass-card p-5 space-y-3">
        <div className="text-xs font-bold uppercase tracking-widest text-cream-300/30 mb-1">Multi-Agent Pipeline</div>
        <div className="space-y-1.5">
          {['Location & Context Agent', 'Crop Suitability Agent', 'Yield & Economics Agent', 'Disease & Risk Agent', 'Recommendation Agent'].map((agent) => (
            <div key={agent} className="flex items-center gap-2 text-xs text-cream-300/50">
              <span className="w-1.5 h-1.5 rounded-full bg-green-500/50" />
              {agent}
            </div>
          ))}
        </div>
      </div>
    </motion.div>
  )
}
