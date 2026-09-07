import { motion } from 'framer-motion'
import { useLanguage } from '../../context/LanguageContext'

const container = {
  hidden: {},
  show: { transition: { staggerChildren: 0.08 } },
}

const item = {
  hidden: { opacity: 0, y: 20, scale: 0.95 },
  show: { opacity: 1, y: 0, scale: 1, transition: { type: 'spring', stiffness: 200, damping: 20 } },
}

export default function MetricSummaryBar({ recommendations, climateData, marketData }) {
  const { t } = useLanguage()
  if (!recommendations || recommendations.length === 0) return null

  const avgSuitability = Math.round(
    recommendations.reduce((s, r) => s + r.suitability, 0) / recommendations.length
  )
  const temp = climateData?.current?.temp ?? '—'
  const humidity = climateData?.current?.humidity ?? '—'
  const topDemand = marketData?.top_recommended?.length ? marketData.top_recommended[0] : null

  const suitColor = avgSuitability >= 75 ? 'from-green-600/30 to-green-800/20' : avgSuitability >= 50 ? 'from-gold-600/30 to-gold-800/20' : 'from-terracotta-600/30 to-terracotta-800/20'
  const suitText = avgSuitability >= 75 ? 'text-green-400' : avgSuitability >= 50 ? 'text-gold-400' : 'text-terracotta-400'
  const suitGlow = avgSuitability >= 75 ? '0 0 20px rgba(82, 183, 136, 0.2)' : avgSuitability >= 50 ? '0 0 20px rgba(201, 154, 20, 0.2)' : '0 0 20px rgba(212, 80, 31, 0.2)'

  const metrics = [
    {
      label: t('metric.avgSuitability'),
      value: `${avgSuitability}%`,
      icon: '🎯',
      gradient: suitColor,
      textColor: suitText,
      glow: suitGlow,
    },
    {
      label: t('metric.temperature'),
      value: temp !== '—' ? `${temp}°C` : '—',
      icon: '🌡️',
      gradient: 'from-terracotta-600/20 to-terracotta-800/10',
      textColor: 'text-terracotta-400',
      glow: '0 0 20px rgba(212, 80, 31, 0.15)',
    },
    {
      label: t('metric.humidity'),
      value: humidity !== '—' ? `${humidity}%` : '—',
      icon: '💧',
      gradient: 'from-teal-600/20 to-teal-800/10',
      textColor: 'text-teal-400',
      glow: '0 0 20px rgba(39, 168, 188, 0.15)',
    },
    {
      label: t('metric.topPick'),
      value: topDemand || '—',
      icon: '🏪',
      gradient: 'from-gold-600/20 to-gold-800/10',
      textColor: 'text-gold-400',
      glow: '0 0 20px rgba(201, 154, 20, 0.15)',
    },
  ]

  return (
    <motion.div variants={container} initial="hidden" animate="show" className="grid grid-cols-2 sm:grid-cols-4 gap-3 mb-6">
      {metrics.map((m, i) => (
        <motion.div
          key={i}
          variants={item}
          className={`rounded-2xl p-3 sm:p-4 border border-white/8 bg-gradient-to-br ${m.gradient} backdrop-blur-xl`}
          style={{ boxShadow: m.glow }}
        >
          <div className="flex items-center gap-2 mb-2">
            <span className="text-lg">{m.icon}</span>
            <span className="text-[10px] text-primary/70 font-semibold uppercase tracking-wider">{m.label}</span>
          </div>
          <motion.span
            initial={{ opacity: 0, scale: 0.5 }}
            animate={{ opacity: 1, scale: 1 }}
            transition={{ delay: 0.3 + i * 0.1, type: 'spring' }}
            className={`text-xl sm:text-2xl font-extrabold ${m.textColor} block`}
          >
            {m.value}
          </motion.span>
        </motion.div>
      ))}
    </motion.div>
  )
}
