import { useState, useEffect } from 'react'
import { motion } from 'framer-motion'
import { useNavigate } from 'react-router-dom'
import ChartCard from '../components/ChartCard'
import { getAnalytics } from '../services/api'
import { useLanguage } from '../context/LanguageContext'
import { riskLabel } from '../i18n/translations'

export default function DiseaseRisk({ farmId }) {
  const { t } = useLanguage()
  const navigate = useNavigate()
  const [analytics, setAnalytics] = useState(null)
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    if (farmId) {
      loadData(farmId)
    } else {
      setLoading(false)
    }
  }, [farmId])

  const loadData = async (id) => {
    setLoading(true)
    try {
      const a = await getAnalytics(id)
      setAnalytics(a)
    } catch (e) {
      console.error(e)
    }
    setLoading(false)
  }

  if (loading) {
    return (
      <div className="flex items-center justify-center h-64">
        <div className="w-6 h-6 border-2 border-gold-400 border-t-transparent rounded-full animate-spin" />
      </div>
    )
  }

  if (!analytics) {
    return (
      <motion.div initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }} className="flex flex-col items-center justify-center h-64 text-center">
        <div className="text-4xl mb-3">🛡️</div>
        <div className="text-lg font-bold text-primary mb-1">{t('disease.noData')}</div>
        <p className="text-sm text-muted/70 mb-4">{t('disease.noDataDesc')}</p>
        <button onClick={() => navigate('/farm-profile')} className="btn-primary">{t('disease.createFarm')}</button>
      </motion.div>
    )
  }

  return (
    <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} className="space-y-5">
      <h1 className="text-lg font-extrabold text-primary">{t('disease.title')}</h1>

      <ChartCard title={t('disease.riskSummary')}>
        <div className="overflow-x-auto">
          <table className="w-full text-xs">
            <thead>
              <tr className="border-b border-white/5">
                <th className="text-left py-2 px-2 text-muted/60 font-medium uppercase tracking-wider">{t('disease.crop')}</th>
                <th className="text-left py-2 px-2 text-muted/60 font-medium uppercase tracking-wider">{t('disease.riskLevel')}</th>
                <th className="text-left py-2 px-2 text-muted/60 font-medium uppercase tracking-wider">{t('disease.score')}</th>
                <th className="text-left py-2 px-2 text-muted/60 font-medium uppercase tracking-wider">{t('disease.commonDiseases')}</th>
              </tr>
            </thead>
            <tbody>
              {analytics.risk_assessments?.map((r) => (
                <tr key={r.crop_id} className="border-b border-white/5 hover:bg-white/5 transition-colors">
                  <td className="py-2.5 px-2 font-semibold text-primary">{r.crop}</td>
                  <td className="py-2.5 px-2">
                    <span className={`text-[10px] font-bold px-2 py-0.5 rounded-full ${
                      r.risk_level === 'low' ? 'bg-green-600/20 text-green-400' :
                      r.risk_level === 'moderate' ? 'bg-gold-500/20 text-gold-400' :
                      'bg-terracotta-500/20 text-terracotta-400'
                    }`}>
                      {riskLabel(t, r.risk_level).toUpperCase()}
                    </span>
                  </td>
                  <td className="py-2.5 px-2 text-muted/80">{r.risk_score}</td>
                  <td className="py-2.5 px-2 text-muted/70 max-w-[240px] truncate">
                    {r.diseases?.slice(0, 2).join(', ')}
                    {r.diseases?.length > 2 ? '...' : ''}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </ChartCard>

      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
        <ChartCard title={t('disease.lowRisk')} subtitle={t('disease.lowRiskSub')}>
          <div className="space-y-2">
            {analytics.risk_assessments?.filter((r) => r.risk_level === 'low').length > 0 ? (
              analytics.risk_assessments.filter((r) => r.risk_level === 'low').map((r) => (
                <div key={r.crop_id} className="flex items-center justify-between p-2 rounded-lg bg-green-600/5 border border-green-500/10">
                  <span className="text-sm font-medium text-primary">{r.crop}</span>
                  <span className="text-xs text-green-400 font-semibold">{t('disease.score')}: {r.risk_score}</span>
                </div>
              ))
            ) : (
              <div className="text-xs text-muted/60 text-center py-4">{t('disease.noLowRisk')}</div>
            )}
          </div>
        </ChartCard>

        <ChartCard title={t('disease.prevention')} subtitle={t('disease.preventionSub')}>
          <ul className="space-y-1.5">
            <li className="text-xs text-muted/80 flex items-start gap-2">
              <span className="text-green-400 mt-0.5">•</span>
              {t('disease.tip1')}
            </li>
            <li className="text-xs text-muted/80 flex items-start gap-2">
              <span className="text-green-400 mt-0.5">•</span>
              {t('disease.tip2')}
            </li>
            <li className="text-xs text-muted/80 flex items-start gap-2">
              <span className="text-green-400 mt-0.5">•</span>
              {t('disease.tip3')}
            </li>
            <li className="text-xs text-muted/80 flex items-start gap-2">
              <span className="text-green-400 mt-0.5">•</span>
              {t('disease.tip4')}
            </li>
            <li className="text-xs text-muted/80 flex items-start gap-2">
              <span className="text-green-400 mt-0.5">•</span>
              {t('disease.tip5')}
            </li>
          </ul>
        </ChartCard>
      </div>
    </motion.div>
  )
}
