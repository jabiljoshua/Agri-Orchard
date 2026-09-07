import { motion } from 'framer-motion'
import { useLanguage } from '../../context/LanguageContext'

export default function SoilHealthGauge({ score = 0, size = 120, label }) {
  const { t } = useLanguage()
  const radius = 45
  const circumference = 2 * Math.PI * radius
  const clamped = Math.max(0, Math.min(100, score))
  const offset = circumference - (clamped / 100) * circumference

  const getColor = (s) => {
    if (s >= 75) return '#52B788'
    if (s >= 50) return '#e5b826'
    return '#d4501f'
  }

  return (
    <div className="flex flex-col items-center relative" style={{ width: size, height: size }}>
      <svg width={size} height={size} viewBox="0 0 100 100" className="-rotate-90">
        <circle cx="50" cy="50" r={radius} fill="none" stroke="rgba(255,255,255,0.06)" strokeWidth="8" strokeLinecap="round" />
        <motion.circle
          cx="50" cy="50" r={radius} fill="none"
          stroke={getColor(clamped)}
          strokeWidth="8" strokeLinecap="round"
          initial={{ strokeDashoffset: circumference }}
          animate={{ strokeDashoffset: offset }}
          transition={{ duration: 1.2, ease: 'easeOut', delay: 0.2 }}
          strokeDasharray={circumference}
          style={{ filter: `drop-shadow(0 0 6px ${getColor(clamped)}40)` }}
        />
      </svg>
      <div className="absolute inset-0 flex flex-col items-center justify-center">
        <motion.span
          initial={{ opacity: 0, scale: 0 }}
          animate={{ opacity: 1, scale: 1 }}
          transition={{ delay: 0.8, type: 'spring' }}
          className="text-lg font-extrabold"
          style={{ color: getColor(clamped) }}
        >
          {Math.round(clamped)}%
        </motion.span>
      </div>
      <span className="text-[9px] text-primary/60 font-bold uppercase tracking-widest mt-1">{label || t('soilHealth')}</span>
    </div>
  )
}
