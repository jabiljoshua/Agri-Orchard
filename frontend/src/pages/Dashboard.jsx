import { useState, useEffect, useMemo, useRef } from 'react'
import { motion } from 'framer-motion'
import { Link, useNavigate } from 'react-router-dom'
import KPICard from '../components/KPICard'
import CropCard from '../components/CropCard'
import ChartCard from '../components/ChartCard'
import CropDetailModal from '../components/CropDetailModal'
import { getFarmProfile, getRecommendations, getAnalytics, getDashboardState, updateDashboardPreferences, saveDashboardSnapshot } from '../services/api'

import SeasonSelect from '../components/common/SeasonSelect'
import PageHeader from '../components/common/PageHeader'
import { AnalyticsSkeleton, AnalyticsState } from '../components/analytics/AnalyticsState'
import { useLanguage } from '../context/LanguageContext'
import { seasonLabel, riskLabel, confLabel } from '../i18n/translations'

export default function Dashboard({ farmId, isAuthenticated }) {
  const { t } = useLanguage()
  const navigate = useNavigate()
  const [farm, setFarm] = useState(null)
  const [recs, setRecs] = useState(null)
  const [analytics, setAnalytics] = useState(null)
  const [season, setSeason] = useState('Rainy Season')
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState(null)
  const [farmError, setFarmError] = useState(null)
  const [partialError, setPartialError] = useState(null)
  const [selectedCrop, setSelectedCrop] = useState(null)
  const [widgets, setWidgets] = useState([])
  const requestIdRef = useRef(0)

  useEffect(() => {
    if (farmId) {
      loadData(farmId, season)
    } else {
      setLoading(false)
    }
  }, [farmId, season])

  useEffect(() => () => {
    requestIdRef.current += 1
  }, [])

  useEffect(() => {
    if (!isAuthenticated) return
    let cancelled = false
    getDashboardState()
      .then((state) => {
        if (cancelled) return
        setWidgets(state.widgets || [])
        const savedSeason = state.preferences?.season
        if (savedSeason) setSeason(savedSeason)
      })
      .catch(() => { })
    return () => {
      cancelled = true
    }
  }, [isAuthenticated])

  const isWidgetVisible = (id) => {
    if (widgets.length === 0) return true
    const w = widgets.find((x) => x.id === id)
    return w ? w.visible !== false : true
  }

  const cachedFarm = useMemo(() => {
    if (!farmId) return null
    try {
      const farms = JSON.parse(localStorage.getItem('agri_farms') || '[]')
      return Array.isArray(farms) ? farms.find((f) => f.farm_id === farmId) || null : null
    } catch {
      return null
    }
  }, [farmId])

  const loadData = async (id, s = 'Rainy Season') => {
    const requestId = ++requestIdRef.current
    setLoading(true)
    setError(null)
    setFarmError(null)
    setPartialError(null)
    try {
      const [farmResult, recsResult, analyticsResult] = await Promise.allSettled([
        getFarmProfile(id),
        getRecommendations(id, s),
        getAnalytics(id),
      ])
      if (requestId !== requestIdRef.current) return

      const r = recsResult.status === 'fulfilled' ? recsResult.value : null
      const a = analyticsResult.status === 'fulfilled' ? analyticsResult.value : null

      if (farmResult.status === 'fulfilled') {
        setFarm(farmResult.value)
      } else {
        setFarm(null)
        setFarmError(farmResult.reason?.message || t('dashboard.profileUnavailable'))
      }
      setRecs(r)
      setAnalytics(a)

      if (farmResult.status === 'rejected') {
        setPartialError(t('dashboard.profileUnavailable'))
      } else if (recsResult.status === 'rejected' || analyticsResult.status === 'rejected') {
        setPartialError(t('dashboard.partialError'))
      }

      updateDashboardPreferences({ selected_farm_id: id, season: s }).catch(() => { })
      if (r || a) {
        saveDashboardSnapshot({
          farm_id: id,
          season: s,
          generated_at: new Date().toISOString(),
          recommendations: r?.recommendations || null,
          analytics: a
            ? {
              crop_scores: a.crop_scores,
              yield_predictions: a.yield_predictions,
              risk_assessments: a.risk_assessments,
              top_recommendations: a.top_recommendations,
            }
            : null,
          risk_assessments: a?.risk_assessments || null,
        }).catch(() => { })
      }
    } catch (e) {
      if (requestId !== requestIdRef.current) return
      console.error('Dashboard load error:', e)
      setError(e.message || t('common.errorTitle'))
    } finally {
      if (requestId === requestIdRef.current) setLoading(false)
    }
  }

  if (loading) {
    return <AnalyticsSkeleton cards={4} charts={2} label={t('common.loading')} />
  }

  if (!isAuthenticated) {
    return (
      <motion.div initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }} className="app-page-panel flex h-64 flex-col items-center justify-center rounded-3xl p-4 text-center sm:p-6 lg:p-8">
        <div className="text-4xl mb-3">🔐</div>
        <div className="text-lg font-bold text-primary mb-1">{t('dashboard.signInTitle')}</div>
        <p className="text-sm text-muted/70 max-w-md mb-4">
          {t('dashboard.signInDesc')}
        </p>
        <div className="flex items-center gap-3">
          <button onClick={() => navigate('/login')} className="btn-primary">{t('dashboard.logIn')}</button>
          <Link to="/register" className="text-xs text-green-300 hover:text-green-200 font-semibold">
            {t('dashboard.createAccount')}
          </Link>
        </div>
      </motion.div>
    )
  }

  if (error) {
    return (
      <AnalyticsState
        type="error"
        icon="⚠️"
        title={t('common.errorTitle')}
        description={error}
        actionLabel={t('common.tryAgain')}
        onAction={() => loadData(farmId, season)}
      />
    )
  }

  const activeFarm = farm || cachedFarm

  if (!activeFarm) {
    if (farmError) {
      return (
        <AnalyticsState
          type="error"
          icon="⚠️"
          title={t('common.errorTitle')}
          description={farmError}
          actionLabel={t('common.tryAgain')}
          onAction={() => loadData(farmId, season)}
        />
      )
    }
    return (
      <AnalyticsState
        icon="🌾"
        title={t('dashboard.noFarm')}
        description={t('dashboard.noFarmDesc')}
        actionLabel={t('dashboard.createFarm')}
        onAction={() => navigate('/farm-profile')}
      />
    )
  }

  const loc = activeFarm.location
  const topCrop = recs?.recommendations?.[0]
  const avgScore = analytics?.crop_scores?.length
    ? Math.round(analytics.crop_scores.reduce((s, c) => s + c.suitability, 0) / analytics.crop_scores.length)
    : 0

  return (
    <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} className="app-page-panel space-y-5 rounded-3xl p-4 sm:p-6 lg:p-8">
      <PageHeader
        title={t('dashboard.title')}
        subtitle={`${loc?.district}, ${loc?.state} · ${t('dashboard.acres', { acres: activeFarm.area_acres })}`}
        actions={
          <>
            <SeasonSelect
              value={season}
              onChange={(s) => setSeason(s)}
              required={true}
              labelClass="hidden"
              selectClass="input-field text-xs py-1.5 px-3 w-36"
            />
            <button onClick={() => loadData(farmId, season)} className="app-inset app-hover text-xs text-muted/70 hover:text-primary font-medium px-2 py-1 rounded-lg">
              {t('dashboard.refresh')}
            </button>
          </>
        }
      />

      {partialError && (
        <div role="status" className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 p-3 rounded-xl bg-amber-500/10 border border-amber-500/20">
          <p className="text-xs text-amber-300">{partialError}</p>
          <button
            type="button"
            onClick={() => loadData(farmId, season)}
            className="text-xs font-semibold text-amber-300 hover:text-amber-200 underline underline-offset-2 shrink-0"
          >
            {t('common.tryAgain')}
          </button>
        </div>
      )}

      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
        {isWidgetVisible('top_crop') && (
          <KPICard icon="🌟" label={t('dashboard.topCrop')} value={topCrop?.crop_name || '-'} subtext={topCrop ? t('dashboard.suitabilitySub', { pct: topCrop.suitability_pct }) : t('dashboard.noData')} variant="green" />
        )}
        {isWidgetVisible('soil_ph') && (
          <KPICard icon="🧪" label={t('dashboard.soilPh')} value={activeFarm.soil?.soil_ph || '-'} subtext={t('dashboard.soilSub', { type: activeFarm.soil?.soil_type || '-' })} variant="green" />
        )}
        {isWidgetVisible('irrigation') && (
          <KPICard icon="💧" label={t('dashboard.irrigation')} value={activeFarm.irrigation?.type || '-'} subtext={t('dashboard.availabilitySub', { type: activeFarm.irrigation?.availability || '-' })} variant="green" />
        )}
        {isWidgetVisible('avg_suitability') && (
          <KPICard icon="📊" label={t('dashboard.avgSuitability')} value={avgScore ? `${avgScore}%` : '-'} subtext={t('dashboard.acrossCrops', { n: analytics?.crop_scores?.length || 0 })} variant="green" />
        )}
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
        {isWidgetVisible('top_fruit_crops') && (
          <ChartCard title={t('dashboard.topFruitCrops')} subtitle={recs ? t('dashboard.cropsScored', { n: recs.recommendations.length }) : ''}>
            {recs?.recommendations?.length > 0 ? (
              <div className="space-y-2">
                {recs.recommendations.slice(0, 4).map((c, i) => (
                  <button
                    key={c.crop_id}
                    type="button"
                    className="app-inset app-hover w-full flex items-center gap-3 p-2 rounded-lg cursor-pointer text-left focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-green-500/60"
                    onClick={() => setSelectedCrop(c)}
                  >
                    <div className="w-7 h-7 rounded-md bg-green-800/30 flex items-center justify-center text-sm border border-green-500/10">🍎</div>
                    <div className="flex-1 min-w-0">
                      <div className="text-xs font-bold text-primary truncate">{c.crop_name}</div>
                      <div className="flex items-center gap-2 text-[10px] text-muted/60">
                        <span>{t('dashboard.climate')}: {Math.round(c.score_breakdown?.climate || 0)}</span>
                        <span>{t('dashboard.soil')}: {Math.round(c.score_breakdown?.soil || 0)}</span>
                        <span>{t('dashboard.water')}: {Math.round(c.score_breakdown?.water || 0)}</span>
                      </div>
                    </div>
                    <div className={`text-sm font-extrabold ${c.suitability_pct >= 75 ? 'text-green-400' : c.suitability_pct >= 50 ? 'text-amber-400' : 'text-red-400'}`}>
                      {c.suitability_pct}%
                    </div>
                  </button>
                ))}
              </div>
            ) : (
              <div className="text-xs text-muted/60 text-center py-6">{t('dashboard.noRecommendations')}</div>
            )}
          </ChartCard>
        )}

        {isWidgetVisible('yield_outlook') && (
          <ChartCard title={t('dashboard.yieldOutlook')} subtitle={t('dashboard.yieldSub')}>
            {analytics?.yield_predictions?.length > 0 ? (
              <div className="space-y-2">
                {analytics.yield_predictions.slice(0, 4).map((y) => (
                  <div key={y.crop_id} className="app-inset flex items-center justify-between p-2 rounded-lg">
                    <span className="text-xs font-medium text-primary">{y.crop}</span>
                    <div className="flex items-center gap-3">
                      <span className="text-xs text-muted/80">{t('dashboard.tPerAcre', { t: y.predicted })}</span>
                      <span className={`text-[10px] font-semibold px-1.5 py-0.5 rounded-full ${y.confidence === 'high' ? 'bg-green-500/20 text-green-400' :
                        y.confidence === 'medium' ? 'bg-amber-500/20 text-amber-400' : 'bg-red-500/20 text-red-400'
                        }`}>{confLabel(t, y.confidence)}</span>
                    </div>
                  </div>
                ))}
              </div>
            ) : (
              <div className="text-xs text-muted/60 text-center py-6">{t('dashboard.noYield')}</div>
            )}
          </ChartCard>
        )}
      </div>

      {isWidgetVisible('disease_overview') && (
        <ChartCard title={t('dashboard.diseaseOverview')}>
          {analytics?.risk_assessments?.length > 0 ? (
            <div className="flex flex-wrap gap-2">
              {analytics.risk_assessments.slice(0, 6).map((r) => (
                <div key={r.crop_id} className={`px-3 py-1.5 rounded-lg text-xs font-medium border ${r.risk_level === 'low' ? 'bg-green-500/10 border-green-500/20 text-green-400' :
                  r.risk_level === 'moderate' ? 'bg-amber-500/10 border-amber-500/20 text-amber-400' :
                    'bg-red-500/10 border-red-500/20 text-red-400'
                  }`}>
                  {t('dashboard.riskLine', { crop: r.crop, level: riskLabel(t, r.risk_level), score: r.risk_score })}
                </div>
              ))}
            </div>
          ) : (
            <div className="text-xs text-muted/60 text-center py-6">{t('dashboard.noRisk')}</div>
          )}
        </ChartCard>
      )}

      <CropDetailModal crop={selectedCrop} onClose={() => setSelectedCrop(null)} />
    </motion.div>
  )
}
