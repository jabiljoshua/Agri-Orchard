import { useState, useEffect } from 'react'
import { motion } from 'framer-motion'
import { useNavigate } from 'react-router-dom'
import {
  BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, Legend,
} from 'recharts'
import ChartCard from '../components/ChartCard'
import { getAnalytics } from '../services/api'

const CustomTooltip = ({ active, payload, label }) => {
  if (!active || !payload?.length) return null
  return (
    <div className="glass-card-bright p-3 text-xs">
      <div className="font-bold text-cream-100 mb-1">{label}</div>
      {payload.map((p) => (
        <div key={p.dataKey} className="flex items-center gap-2 text-cream-300/70">
          <span className="w-2 h-2 rounded-full" style={{ background: p.color }} />
          <span>{p.name}: {p.value}%</span>
        </div>
      ))}
    </div>
  )
}

export default function Analytics({ farmId }) {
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
        <div className="text-lg font-bold text-cream-100 mb-1">No Farm Profile</div>
        <p className="text-sm text-cream-300/40 mb-4">Create a farm profile to view analytics.</p>
        <button onClick={() => navigate('/farm-profile')} className="btn-primary">Create Farm Profile</button>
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
      <h1 className="text-lg font-extrabold text-cream-100">Analytics</h1>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
        <ChartCard title="Suitability Scores by Crop" subtitle="Overall and factor breakdown">
          {suitabilityData.length > 0 ? (
            <ResponsiveContainer width="100%" height={280}>
              <BarChart data={suitabilityData} barGap={2} barCategoryGap={12}>
                <CartesianGrid strokeDasharray="3 3" stroke="rgba(255,255,255,0.05)" />
                <XAxis dataKey="name" tick={{ fill: 'rgba(240,232,220,0.3)', fontSize: 10 }} axisLine={false} tickLine={false} />
                <YAxis tick={{ fill: 'rgba(240,232,220,0.3)', fontSize: 10 }} axisLine={false} tickLine={false} domain={[0, 100]} />
                <Tooltip content={<CustomTooltip />} />
                <Legend wrapperStyle={{ fontSize: 10, color: 'rgba(240,232,220,0.5)' }} />
                <Bar dataKey="Suitability" fill="#52B788" radius={[4, 4, 0, 0]} />
                <Bar dataKey="Climate" fill="#27a8bc" radius={[4, 4, 0, 0]} />
                <Bar dataKey="Soil" fill="#e5b826" radius={[4, 4, 0, 0]} />
                <Bar dataKey="Water" fill="#40916C" radius={[4, 4, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          ) : (
            <div className="text-xs text-cream-300/30 text-center py-12">No suitability data</div>
          )}
        </ChartCard>

        <ChartCard title="Yield Predictions" subtitle="Tons per acre by crop">
          {yieldData.length > 0 ? (
            <ResponsiveContainer width="100%" height={280}>
              <BarChart data={yieldData} barGap={2} barCategoryGap={12}>
                <CartesianGrid strokeDasharray="3 3" stroke="rgba(255,255,255,0.05)" />
                <XAxis dataKey="name" tick={{ fill: 'rgba(240,232,220,0.3)', fontSize: 10 }} axisLine={false} tickLine={false} />
                <YAxis tick={{ fill: 'rgba(240,232,220,0.3)', fontSize: 10 }} axisLine={false} tickLine={false} />
                <Tooltip content={<CustomTooltip />} />
                <Legend wrapperStyle={{ fontSize: 10, color: 'rgba(240,232,220,0.5)' }} />
                <Bar dataKey="Expected (t/acre)" fill="#52B788" radius={[4, 4, 0, 0]} />
                <Bar dataKey="Min" fill="#e5b826" radius={[4, 4, 0, 0]} />
                <Bar dataKey="Max" fill="#2D6A4F" radius={[4, 4, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          ) : (
            <div className="text-xs text-cream-300/30 text-center py-12">No yield data</div>
          )}
        </ChartCard>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
        <ChartCard title="Disease Risk Scores" subtitle="Risk level per crop">
          {riskData.length > 0 ? (
            <ResponsiveContainer width="100%" height={260}>
              <BarChart data={riskData} layout="vertical" barCategoryGap={8}>
                <CartesianGrid strokeDasharray="3 3" stroke="rgba(255,255,255,0.05)" />
                <XAxis type="number" domain={[0, 100]} tick={{ fill: 'rgba(240,232,220,0.3)', fontSize: 10 }} axisLine={false} tickLine={false} />
                <YAxis dataKey="name" type="category" tick={{ fill: 'rgba(240,232,220,0.3)', fontSize: 10 }} axisLine={false} tickLine={false} width={80} />
                <Tooltip content={<CustomTooltip />} />
                <Bar dataKey="Risk" fill="#d4501f" radius={[0, 4, 4, 0]} />
              </BarChart>
            </ResponsiveContainer>
          ) : (
            <div className="text-xs text-cream-300/30 text-center py-12">No risk data</div>
          )}
        </ChartCard>

        <ChartCard title="Revenue Estimates" subtitle="Estimated revenue per acre (₹)">
          {analytics?.yield_predictions?.some((y) => y.revenue) ? (
            <ResponsiveContainer width="100%" height={260}>
              <BarChart
                data={analytics.yield_predictions.filter((y) => y.revenue).map((y) => ({ name: y.crop, Revenue: y.revenue }))}
                barGap={2}
                barCategoryGap={16}
              >
                <CartesianGrid strokeDasharray="3 3" stroke="rgba(255,255,255,0.05)" />
                <XAxis dataKey="name" tick={{ fill: 'rgba(240,232,220,0.3)', fontSize: 10 }} axisLine={false} tickLine={false} />
                <YAxis tick={{ fill: 'rgba(240,232,220,0.3)', fontSize: 10 }} axisLine={false} tickLine={false} />
                <Tooltip content={<CustomTooltip />} />
                <Bar dataKey="Revenue" fill="#e5b826" radius={[4, 4, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          ) : (
            <div className="text-xs text-cream-300/30 text-center py-12">Revenue data not available</div>
          )}
        </ChartCard>
      </div>
    </motion.div>
  )
}
