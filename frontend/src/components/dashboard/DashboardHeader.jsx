import { motion } from 'framer-motion'
import { useLanguage } from '../../context/LanguageContext'

export default function DashboardHeader({ currentStep = 1 }) {
  const { t } = useLanguage()

  const STEPS = [
    { label: t('dashHeader.stepLocation'), icon: '📍' },
    { label: t('dashHeader.stepAnalyze'), icon: '🔍' },
    { label: t('dashHeader.stepView'), icon: '📊' },
  ]

  return (
    <motion.div
      initial={{ opacity: 0, y: -16 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.5, ease: 'easeOut' }}
      className="relative overflow-hidden rounded-2xl mb-5"
      style={{ background: 'linear-gradient(135deg, #1a2e1a 0%, #2d4a2d 35%, #3d5a3d 60%, #c99a14 100%)' }}
    >
      <div className="absolute inset-0 overflow-hidden">
        <div className="absolute -top-16 -right-16 w-48 h-48 bg-white/5 rounded-full blur-3xl" />
        <div className="absolute -bottom-20 -left-12 w-56 h-56 bg-gold-500/8 rounded-full blur-3xl" />
      </div>

      <div className="relative px-5 sm:px-7 py-5 sm:py-6">
        <div className="flex items-center gap-4">
          <div className="w-12 h-12 sm:w-14 sm:h-14 rounded-xl flex items-center justify-center text-3xl sm:text-4xl flex-shrink-0 glow-ring"
            style={{ background: 'linear-gradient(135deg, rgba(255,255,255,0.12), rgba(255,255,255,0.04))', border: '1px solid rgba(255,255,255,0.08)' }}>
            🚜
          </div>
          <div className="flex-1 min-w-0">
            <h1 className="text-lg sm:text-2xl font-extrabold text-white leading-tight">
              {t('dashHeader.title')}
            </h1>
            <p className="text-xs sm:text-sm text-white/50 mt-1 max-w-lg font-medium">
              {t('dashHeader.subtitle')}
            </p>
          </div>
        </div>

        {/* Step Indicator */}
        <div className="flex items-center gap-2 mt-4">
          {STEPS.map((step, i) => {
            const stepNum = i + 1
            const isActive = stepNum === currentStep
            const isDone = stepNum < currentStep
            return (
              <div key={i} className="flex items-center gap-2">
                <div className={`flex items-center gap-1.5 px-2.5 py-1 rounded-full text-[10px] font-bold transition-all ${
                  isActive
                    ? 'bg-gold-500/25 text-gold-300 border border-gold-500/30'
                    : isDone
                    ? 'bg-green-600/20 text-green-300 border border-green-500/20'
                    : 'bg-white/5 text-white/30 border border-white/5'
                }`}>
                  <span>{isDone ? '✓' : step.icon}</span>
                  <span className="hidden sm:inline">{step.label}</span>
                </div>
                {i < STEPS.length - 1 && (
                  <div className={`w-4 h-px ${isDone ? 'bg-green-500/30' : 'bg-white/10'}`} />
                )}
              </div>
            )
          })}
        </div>
      </div>
    </motion.div>
  )
}
