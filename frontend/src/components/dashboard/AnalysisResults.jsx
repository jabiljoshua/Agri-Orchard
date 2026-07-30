import { motion, AnimatePresence } from 'framer-motion'
import LandConditionCard from '../analysis/LandConditionCard'
import WeatherPanel from '../analysis/WeatherPanel'
import ClimateStatusCard from '../analysis/ClimateStatusCard'
import CropRecommendationPanel from '../analysis/CropRecommendationPanel'
import MarketInsightPanel from '../analysis/MarketInsightPanel'
import ExplanationPanel from '../analysis/ExplanationPanel'
import MetricSummaryBar from './MetricSummaryBar'

const sectionVariants = {
  hidden: { opacity: 0, y: 24 },
  visible: (i) => ({
    opacity: 1,
    y: 0,
    transition: { delay: i * 0.08, type: 'spring', stiffness: 150, damping: 20 },
  }),
}

export default function AnalysisResults({
  isLoading,
  hasAnalyzed,
  error,
  landDetails,
  recommendations,
  climateData,
  marketData,
  selectedCropAdvice,
  adviceLoading,
  onSelectCrop,
  onRetry,
}) {
  if (isLoading) {
    return (
      <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} className="space-y-4">
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
          {[1, 2, 3, 4].map((i) => (
            <motion.div key={i} initial={{ opacity: 0, y: 16 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: i * 0.1 }}
              className="glass-card p-4">
              <div className="skeleton h-3 w-16 rounded mb-3" />
              <div className="skeleton h-7 w-14 rounded mb-2" />
              <div className="skeleton h-2 w-full rounded" />
            </motion.div>
          ))}
        </div>
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          {[1, 2, 3].map((i) => (
            <motion.div key={i} initial={{ opacity: 0, y: 16 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.3 + i * 0.1 }}
              className="glass-card p-5">
              <div className="skeleton h-4 w-1/3 rounded mb-4" />
              <div className="space-y-2.5">
                <div className="skeleton h-3 rounded" style={{ width: '90%' }} />
                <div className="skeleton h-3 rounded" style={{ width: '70%' }} />
                <div className="skeleton h-3 rounded" style={{ width: '80%' }} />
              </div>
            </motion.div>
          ))}
        </div>
        <div className="glass-card p-5">
          <div className="skeleton h-4 w-1/4 rounded mb-4" />
          {[1, 2, 3].map((i) => (
            <div key={i} className="skeleton h-16 rounded-xl mb-3" />
          ))}
        </div>
      </motion.div>
    )
  }

  if (error) {
    return (
      <motion.div initial={{ opacity: 0, scale: 0.96 }} animate={{ opacity: 1, scale: 1 }}
        className="glass-card-terracotta p-6 text-center">
        <motion.div initial={{ scale: 0 }} animate={{ scale: 1 }} transition={{ type: 'spring', stiffness: 300 }} className="text-4xl mb-3">⚠️</motion.div>
        <h3 className="text-base font-bold text-terracotta-400 mb-1">Analysis Failed</h3>
        <p className="text-sm text-cream-300/50 mb-4 max-w-md mx-auto">{error}</p>
        {onRetry && (
          <motion.button whileHover={{ scale: 1.02 }} whileTap={{ scale: 0.98 }} onClick={onRetry}
            className="bg-terracotta-600 hover:bg-terracotta-500 text-white text-sm font-semibold py-2.5 px-6 rounded-xl transition-colors shadow-lg">
            Try Again
          </motion.button>
        )}
      </motion.div>
    )
  }

  if (!hasAnalyzed) {
    return (
      <motion.div initial={{ opacity: 0, y: 16 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.5 }}
        className="glass-card flex flex-col items-center justify-center py-10 text-center">
        <motion.div initial={{ scale: 0, rotate: -30 }} animate={{ scale: 1, rotate: 0 }} transition={{ delay: 0.2, type: 'spring', stiffness: 200 }}
          className="text-6xl mb-4">🌾</motion.div>
        <motion.h3 initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.3 }}
          className="text-lg font-extrabold text-cream-100 mb-2">Select Your Land to Begin</motion.h3>
        <motion.p initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.4 }}
          className="text-sm text-cream-300/40 max-w-md mb-5 font-medium">
          Enter your field details or use the map to select your location, then click <strong className="text-gold-400">Analyze Land</strong> for instant insights.
        </motion.p>
        <motion.div initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.5 }}
          className="flex flex-wrap justify-center gap-2">
          {['📍 Enter location', '🗺️ Use map', '🔍 Get insights'].map((t, i) => (
            <span key={i} className="badge-glass text-cream-300/40">{t}</span>
          ))}
        </motion.div>
      </motion.div>
    )
  }

  return (
    <motion.div initial="hidden" animate="visible"
      variants={{ hidden: {}, visible: { transition: { staggerChildren: 0.06 } } }}
      className="space-y-4">
      <MetricSummaryBar recommendations={recommendations} climateData={climateData} marketData={marketData} />

      <motion.div custom={0} variants={sectionVariants} className="grid grid-cols-1 md:grid-cols-3 gap-4">
        <LandConditionCard landDetails={landDetails} />
        <WeatherPanel data={climateData} />
        <ClimateStatusCard data={climateData} />
      </motion.div>

      <motion.div custom={1} variants={sectionVariants}>
        <CropRecommendationPanel recommendations={recommendations} onSelectCrop={onSelectCrop} />
      </motion.div>

      <motion.div custom={2} variants={sectionVariants} className="grid grid-cols-1 md:grid-cols-2 gap-4">
        <MarketInsightPanel data={marketData} />
        <AnimatePresence mode="wait">
          {adviceLoading ? (
            <motion.div key="loading" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}
              className="glass-card p-5 flex items-center justify-center">
              <div className="flex flex-col items-center gap-3">
                <div className="w-8 h-8 border-[3px] border-green-500/30 border-t-green-400 rounded-full animate-spin" />
                <p className="text-sm text-cream-300/40">Generating AI advice...</p>
              </div>
            </motion.div>
          ) : selectedCropAdvice ? (
            <motion.div key="advice" initial={{ opacity: 0, x: 16 }} animate={{ opacity: 1, x: 0 }} exit={{ opacity: 0, x: -16 }}>
              <ExplanationPanel data={selectedCropAdvice} />
            </motion.div>
          ) : (
            <motion.div key="hint" initial={{ opacity: 0 }} animate={{ opacity: 1 }}
              className="glass-card p-5 flex flex-col items-center justify-center text-center">
              <span className="text-3xl mb-2">🤖</span>
              <p className="text-sm font-bold text-cream-100/50 mb-1">AI Farming Advice</p>
              <p className="text-xs text-cream-300/30">Click on any recommended crop to get detailed AI-powered advice.</p>
            </motion.div>
          )}
        </AnimatePresence>
      </motion.div>
    </motion.div>
  )
}
