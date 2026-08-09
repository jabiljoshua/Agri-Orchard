import { useState, useEffect } from 'react'
import { motion } from 'framer-motion'
import { useNavigate } from 'react-router-dom'
import KPICard from '../components/KPICard'
import CropCard from '../components/CropCard'
import ChartCard from '../components/ChartCard'
import CropDetailModal from '../components/CropDetailModal'
import { getFarmProfile, getRecommendations, getAnalytics } from '../services/api'

import SeasonSelect from '../components/common/SeasonSelect'

export default function Dashboard({ farmId }) {
  const navigate = useNavigate()
  const [farm, setFarm] = useState(null)
  const [recs, setRecs] = useState(null)
  const [analytics, setAnalytics] = useState(null)
  const [season, setSeason] = useState('Rainy Season')
  const [loading, setLoading] = useState(true)
  const [selectedCrop, setSelectedCrop] = useState(null)

  useEffect(() => {
    if (farmId) {
      loadData(farmId, season)
    } else {
      setLoading(false)
    }
  }, [farmId, season])

  const loadData = async (id, s = 'Rainy Season') => {
    setLoading(true)
    try {
      const [f, r, a] = await Promise.all([
        getFarmProfile(id),
        getRecommendations(id, s).catch(() => null),
        getAnalytics(id).catch(() => null),
      ])
      setFarm(f)
      setRecs(r)
      setAnalytics(a)
    } catch (e) {
      console.error('Dashboard load error:', e)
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

  if (!farm) {
    return (
      <motion.div initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }} className="flex flex-col items-center justify-center h-64 text-center">
        <div className="text-4xl mb-3">🌾</div>
        <div className="text-lg font-bold text-primary mb-1">No Farm Profile Yet</div>
        <p className="text-sm text-muted/70 max-w-md mb-4">
          Please set up your farm location and soil details to get AI-powered crop recommendations.
        </p>
        <button onClick={() => navigate('/farm-profile')} className="btn-primary">Create Farm Profile</button>
      </motion.div>
    )
  }

  const loc = farm.location
  const topCrop = recs?.recommendations?.[0]
  const avgScore = analytics?.crop_scores?.length
    ? Math.round(analytics.crop_scores.reduce((s, c) => s + c.suitability, 0) / analytics.crop_scores.length)
    : 0

  return (
    <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} className="space-y-5">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <h1 className="text-lg font-extrabold text-primary">Dashboard</h1>
          <p className="text-xs text-muted/70">{loc?.district}, {loc?.state} · {farm.area_acres} acres</p>
        </div>
        <div className="flex items-center gap-2">
          <SeasonSelect
            value={season}
            onChange={(s) => setSeason(s)}
            required={true}
            labelClass="hidden"
            selectClass="input-field text-xs py-1.5 px-3 w-36"
          />
          <button onClick={() => loadData(farmId, season)} className="text-xs text-muted/70 hover:text-primary font-medium px-2 py-1 bg-white/5 rounded-lg border border-white/10">
            Refresh
          </button>
        </div>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
        <KPICard icon="🌟" label="Top Crop" value={topCrop?.crop_name || '-'} subtext={topCrop ? `${topCrop.suitability_pct}% suitability` : 'No data'} variant={topCrop ? 'gold' : 'default'} />
        <KPICard icon="🧪" label="Soil pH" value={farm.soil?.soil_ph || '-'} subtext={`${farm.soil?.soil_type || '-'} soil`} variant="green" />
        <KPICard icon="💧" label="Irrigation" value={farm.irrigation?.type || '-'} subtext={`${farm.irrigation?.availability || '-'} availability`} variant="sky" />
        <KPICard icon="📊" label="Avg Suitability" value={avgScore ? `${avgScore}%` : '-'} subtext={`Across ${analytics?.crop_scores?.length || 0} crops`} variant="default" />
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
        <ChartCard title="Top Recommended Fruit Crops" subtitle={recs ? `${recs.recommendations.length} crops scored` : ''}>
          {recs?.recommendations?.length > 0 ? (
            <div className="space-y-2">
              {recs.recommendations.slice(0, 4).map((c, i) => (
                <div key={c.crop_id} className="flex items-center gap-3 p-2 rounded-lg bg-white/5 cursor-pointer" onClick={() => setSelectedCrop(c)}>
                  <div className="w-7 h-7 rounded-md bg-green-800/30 flex items-center justify-center text-sm border border-green-500/10">🍎</div>
                  <div className="flex-1 min-w-0">
                    <div className="text-xs font-bold text-primary truncate">{c.crop_name}</div>
                    <div className="flex items-center gap-2 text-[10px] text-muted/60">
                      <span>Climate: {Math.round(c.score_breakdown?.climate || 0)}</span>
                      <span>Soil: {Math.round(c.score_breakdown?.soil || 0)}</span>
                      <span>Water: {Math.round(c.score_breakdown?.water || 0)}</span>
                    </div>
                  </div>
                  <div className={`text-sm font-extrabold ${c.suitability_pct >= 75 ? 'text-green-400' : c.suitability_pct >= 50 ? 'text-gold-400' : 'text-terracotta-400'}`}>
                    {c.suitability_pct}%
                  </div>
                </div>
              ))}
            </div>
          ) : (
            <div className="text-xs text-muted/60 text-center py-6">No recommendations yet</div>
          )}
        </ChartCard>

        <ChartCard title="Yield Outlook" subtitle="Predicted yield per crop">
          {analytics?.yield_predictions?.length > 0 ? (
            <div className="space-y-2">
              {analytics.yield_predictions.slice(0, 4).map((y) => (
                <div key={y.crop_id} className="flex items-center justify-between p-2 rounded-lg bg-white/5">
                  <span className="text-xs font-medium text-primary">{y.crop}</span>
                  <div className="flex items-center gap-3">
                    <span className="text-xs text-muted/80">{y.predicted} t/acre</span>
                    <span className={`text-[10px] font-semibold px-1.5 py-0.5 rounded-full ${
                      y.confidence === 'high' ? 'bg-green-600/20 text-green-400' :
                      y.confidence === 'medium' ? 'bg-gold-500/20 text-gold-400' : 'bg-terracotta-500/20 text-terracotta-400'
                    }`}>{y.confidence}</span>
                  </div>
                </div>
              ))}
            </div>
          ) : (
            <div className="text-xs text-muted/60 text-center py-6">No yield data</div>
          )}
        </ChartCard>
      </div>

      <ChartCard title="Disease Risk Overview">
        {analytics?.risk_assessments?.length > 0 ? (
          <div className="flex flex-wrap gap-2">
            {analytics.risk_assessments.slice(0, 6).map((r) => (
              <div key={r.crop_id} className={`px-3 py-1.5 rounded-lg text-xs font-medium border ${
                r.risk_level === 'low' ? 'bg-green-600/10 border-green-500/20 text-green-400' :
                r.risk_level === 'moderate' ? 'bg-gold-500/10 border-gold-500/20 text-gold-400' :
                'bg-terracotta-500/10 border-terracotta-500/20 text-terracotta-400'
              }`}>
                {r.crop}: {r.risk_level} ({r.risk_score})
              </div>
            ))}
          </div>
        ) : (
          <div className="text-xs text-muted/60 text-center py-6">No risk data available</div>
        )}
      </ChartCard>

      <CropDetailModal crop={selectedCrop} onClose={() => setSelectedCrop(null)} />
    </motion.div>
  )
}
