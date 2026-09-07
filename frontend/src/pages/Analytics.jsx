import { useState, useEffect } from 'react'
import { motion } from 'framer-motion'
import { useNavigate } from 'react-router-dom'
import {
  BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, Legend,
} from 'recharts'
import ChartCard from '../components/ChartCard'
import { getAnalytics } from '../services/api'
import { useLanguage } from '../context/LanguageContext'

const AXIS_COLOR = 'var(--tick-color)'
const GRID_COLOR = 'color-mix(in srgb, var(--tick-color) 12%, transparent)'

const CustomTooltip = ({ active, payload, label }) => {
  if (!active || !payload?.length) return null
  return (
    <div className="glass-card-bright p-3 text-xs">
      <div className="font-bold text-primary mb-1">{label}</div>
      {payload.map((p) => (
        <div key={p.dataKey} className="flex items-center gap-2 text-muted/85">
          <span className="w-2 h-2 rounded-full" style={{ background: p.color }} />
          <span>{p.name}: {p.value}%</span>
        </div>
      ))}
    </div>
  )
}

export default function Analytics({ farmId }) {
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

  if (!farmId) {
    return (
      <motion.div initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }} className="flex flex-col items-center justify-center h-64 text-center">
        <div className="text-4xl mb-3">📊</div>
        <div className="text-lg font-bold text-primary mb-1">{t('analytics.noFarm')}</div>
        <p className="text-sm text-muted/70 mb-4">{t('analytics.noFarmDesc')}</p>
        <button onClick={() => navigate('/farm-profile')} className="btn-primary">{t('analytics.createFarm')}</button>
      </motion.div>
    )
  }

  if (loading) {
    return (
      <div className="flex items-center justify-center h-64">
        <div className="w-6 h-6 border-2 border-gold-400 border-t-transparent rounded-full animate-spin" />
      </div>
    )
  }

  const suitabilityData = analytics?.crop_scores?.map((c) => ({
    name: c.crop,
    Suitability: c.suitability,
    Climate: c.climate,
    Soil: c.soil,
    Water: c.water,
  })) || []

  const yieldData = analytics?.yield_predictions?.map((y) => ({
    name: y.crop,
    'Expected (t/acre)': y.predicted,
    'Min': y.min,
    'Max': y.max,
  })) || []

  const riskData = analytics?.risk_assessments?.map((r) => ({
    name: r.crop,
    Risk: r.risk_score,
  })) || []

  return (
    <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} className="space-y-5">
      <h1 className="text-lg font-extrabold text-primary">{t('analytics.title')}</h1>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
        <ChartCard title={t('analytics.suitabilityChart')} subtitle={t('analytics.suitabilitySub')}>
          {suitabilityData.length > 0 ? (
            <ResponsiveContainer width="100%" height={280}>
              <BarChart data={suitabilityData} barGap={2} barCategoryGap={12}>
                <CartesianGrid strokeDasharray="3 3" stroke="GRID_COLOR" />
                <XAxis dataKey="name" tick={{ fill: AXIS_COLOR, fontSize: 10 }} axisLine={false} tickLine={false} />
                <YAxis tick={{ fill: AXIS_COLOR, fontSize: 10 }} axisLine={false} tickLine={false} domain={[0, 100]} />
                <Tooltip content={<CustomTooltip />} />
                <Legend wrapperStyle={{ fontSize: 10, color: AXIS_COLOR }} />
                <Bar dataKey="Suitability" name={t('analytics.suitability')} fill="#52B788" radius={[4, 4, 0, 0]} />
                <Bar dataKey="Climate" name={t('analytics.climate')} fill="#27a8bc" radius={[4, 4, 0, 0]} />
                <Bar dataKey="Soil" name={t('analytics.soil')} fill="#e5b826" radius={[4, 4, 0, 0]} />
                <Bar dataKey="Water" name={t('analytics.water')} fill="#40916C" radius={[4, 4, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          ) : (
            <div className="text-xs text-muted/60 text-center py-12">{t('analytics.noSuitability')}</div>
          )}
        </ChartCard>

        <ChartCard title={t('analytics.yieldChart')} subtitle={t('analytics.yieldSub')}>
          {yieldData.length > 0 ? (
            <ResponsiveContainer width="100%" height={280}>
              <BarChart data={yieldData} barGap={2} barCategoryGap={12}>
                <CartesianGrid strokeDasharray="3 3" stroke="GRID_COLOR" />
                <XAxis dataKey="name" tick={{ fill: AXIS_COLOR, fontSize: 10 }} axisLine={false} tickLine={false} />
                <YAxis tick={{ fill: AXIS_COLOR, fontSize: 10 }} axisLine={false} tickLine={false} />
                <Tooltip content={<CustomTooltip />} />
                <Legend wrapperStyle={{ fontSize: 10, color: AXIS_COLOR }} />
                <Bar dataKey="Expected (t/acre)" name={t('analytics.expectedT')} fill="#52B788" radius={[4, 4, 0, 0]} />
                <Bar dataKey="Min" name={t('analytics.min')} fill="#e5b826" radius={[4, 4, 0, 0]} />
                <Bar dataKey="Max" name={t('analytics.max')} fill="#2D6A4F" radius={[4, 4, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          ) : (
            <div className="text-xs text-muted/60 text-center py-12">{t('analytics.noYield')}</div>
          )}
        </ChartCard>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
        <ChartCard title={t('analytics.riskChart')} subtitle={t('analytics.riskSub')}>
          {riskData.length > 0 ? (
            <ResponsiveContainer width="100%" height={260}>
              <BarChart data={riskData} layout="vertical" barCategoryGap={8}>
                <CartesianGrid strokeDasharray="3 3" stroke="GRID_COLOR" />
                <XAxis type="number" domain={[0, 100]} tick={{ fill: AXIS_COLOR, fontSize: 10 }} axisLine={false} tickLine={false} />
                <YAxis dataKey="name" type="category" tick={{ fill: AXIS_COLOR, fontSize: 10 }} axisLine={false} tickLine={false} width={80} />
                <Tooltip content={<CustomTooltip />} />
                <Bar dataKey="Risk" name={t('analytics.risk')} fill="#d4501f" radius={[0, 4, 4, 0]} />
              </BarChart>
            </ResponsiveContainer>
          ) : (
            <div className="text-xs text-muted/60 text-center py-12">{t('analytics.noRisk')}</div>
          )}
        </ChartCard>

        <ChartCard title={t('analytics.revenueChart')} subtitle={t('analytics.revenueSub')}>
          {analytics?.yield_predictions?.some((y) => y.revenue) ? (
            <ResponsiveContainer width="100%" height={260}>
              <BarChart
                data={analytics.yield_predictions.filter((y) => y.revenue).map((y) => ({ name: y.crop, Revenue: y.revenue }))}
                barGap={2}
                barCategoryGap={16}
              >
                <CartesianGrid strokeDasharray="3 3" stroke="GRID_COLOR" />
                <XAxis dataKey="name" tick={{ fill: AXIS_COLOR, fontSize: 10 }} axisLine={false} tickLine={false} />
                <YAxis tick={{ fill: AXIS_COLOR, fontSize: 10 }} axisLine={false} tickLine={false} />
                <Tooltip content={<CustomTooltip />} />
                <Bar dataKey="Revenue" name={t('analytics.revenue')} fill="#e5b826" radius={[4, 4, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          ) : (
            <div className="text-xs text-muted/60 text-center py-12">{t('analytics.noRevenue')}</div>
          )}
        </ChartCard>
      </div>
    </motion.div>
  )
}
