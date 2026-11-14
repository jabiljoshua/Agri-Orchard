import { useState, useEffect, useRef } from 'react'
import { motion, useReducedMotion } from 'framer-motion'
import { useNavigate } from 'react-router-dom'
import {
  BarChart, Bar, LineChart, Line, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, Cell,
} from 'recharts'
import PageHeader from '../components/common/PageHeader'
import { getAnalytics } from '../services/api'
import { useLanguage } from '../context/LanguageContext'
import { riskLabel } from '../i18n/translations'
import ChartPanel from '../components/analytics/ChartPanel'
import StatCard from '../components/analytics/StatCard'
import ChartLegend from '../components/analytics/ChartLegend'
import ChartTooltip from '../components/analytics/ChartTooltip'
import { AnalyticsSkeleton, AnalyticsState, ChartEmpty } from '../components/analytics/AnalyticsState'
import {
  AXIS_TICK,
  CHART_COLORS,
  CHART_MARGIN,
  HORIZONTAL_CHART_MARGIN,
  RISK_COLORS,
  formatCompactCurrency,
  formatCurrency,
  formatPercent,
  formatRiskScore,
  formatTons,
  getRiskStyle,
} from '../utils/analyticsTheme'

const SUITABILITY_SERIES = [
  { key: 'overall', labelKey: 'analytics.suitability', color: CHART_COLORS.primary },
  { key: 'climate', labelKey: 'analytics.climate', color: CHART_COLORS.teal },
  { key: 'soil', labelKey: 'analytics.soil', color: CHART_COLORS.lavender },
  { key: 'water', labelKey: 'analytics.water', color: CHART_COLORS.amber },
]

const YIELD_SERIES = [
  { key: 'predicted', labelKey: 'analytics.expectedT', color: CHART_COLORS.teal },
  { key: 'min', labelKey: 'analytics.min', color: CHART_COLORS.lavender },
  { key: 'max', labelKey: 'analytics.max', color: CHART_COLORS.amber },
]

export default function Analytics({ farmId }) {
  const { t } = useLanguage()
  const navigate = useNavigate()
  const reduceMotion = useReducedMotion()
  const [analytics, setAnalytics] = useState(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState(null)
  const requestIdRef = useRef(0)

  useEffect(() => {
    if (farmId) {
      loadData(farmId)
    } else {
      setLoading(false)
    }
  }, [farmId])

  useEffect(() => () => {
    requestIdRef.current += 1
  }, [])

  const loadData = async (id) => {
    const requestId = ++requestIdRef.current
    setLoading(true)
    setError(null)
    try {
      const a = await getAnalytics(id)
      if (requestId === requestIdRef.current) setAnalytics(a)
    } catch (e) {
      if (requestId !== requestIdRef.current) return
      console.error(e)
      setAnalytics(null)
      setError(e.message || t('common.errorTitle'))
    } finally {
      if (requestId === requestIdRef.current) setLoading(false)
    }
  }

  if (!farmId) {
    return (
      <AnalyticsState
        icon="📊"
        title={t('analytics.noFarm')}
        description={t('analytics.noFarmDesc')}
        actionLabel={t('analytics.createFarm')}
        onAction={() => navigate('/farm-profile')}
      />
    )
  }

  if (loading) {
    return <AnalyticsSkeleton cards={4} charts={4} label={t('common.loading')} />
  }

  if (error) {
    return (
      <AnalyticsState
        type="error"
        icon="⚠️"
        title={t('common.errorTitle')}
        description={error}
        actionLabel={t('common.tryAgain')}
        onAction={() => loadData(farmId)}
      />
    )
  }

  const cropScores = analytics?.crop_scores || []
  const yieldPredictions = analytics?.yield_predictions || []
  const riskAssessments = analytics?.risk_assessments || []

  const suitabilityData = cropScores.map((c) => ({
    name: c.crop,
    overall: c.suitability,
    climate: c.climate,
    soil: c.soil,
    water: c.water,
  }))

  const yieldData = yieldPredictions.map((y) => ({
    name: y.crop,
    predicted: y.predicted,
    min: y.min,
    max: y.max,
    confidence: y.confidence,
  }))

  const riskData = riskAssessments.map((r) => ({
    name: r.crop,
    Risk: r.risk_score,
    risk_level: r.risk_level,
    diseases: r.diseases || [],
  }))

  const revenueData = yieldPredictions
    .filter((y) => y.revenue !== null && y.revenue !== undefined && Number.isFinite(Number(y.revenue)))
    .map((y) => ({ name: y.crop, Revenue: y.revenue }))

  const hasAnyData = suitabilityData.length > 0 || yieldData.length > 0 || riskData.length > 0

  if (!analytics || !hasAnyData) {
    return (
      <AnalyticsState
        icon="📈"
        title={t('analytics.noData')}
        description={t('analytics.noDataDesc')}
        actionLabel={t('analytics.createFarm')}
        onAction={() => navigate('/farm-profile')}
      />
    )
  }

  const avgSuitability = cropScores.length
    ? Math.round(cropScores.reduce((sum, crop) => sum + Number(crop.suitability || 0), 0) / cropScores.length)
    : null
  const bestCrop = cropScores.reduce(
    (best, crop) => (!best || Number(crop.suitability) > Number(best.suitability) ? crop : best),
    null
  )
  const highRiskCount = riskAssessments.filter((r) => r.risk_level === 'high').length
  const avgRisk = riskAssessments.length
    ? Math.round(riskAssessments.reduce((sum, item) => sum + Number(item.risk_score || 0), 0) / riskAssessments.length)
    : null
  const revenueTotal = revenueData.reduce((sum, item) => sum + Number(item.Revenue || 0), 0)

  const suitabilityLegend = SUITABILITY_SERIES.map((series) => ({
    key: series.key,
    label: t(series.labelKey),
    color: series.color,
  }))
  const yieldLegend = YIELD_SERIES.map((series) => ({
    key: series.key,
    label: t(series.labelKey),
    color: series.color,
  }))
  const riskLegend = [
    { key: 'low', label: riskLabel(t, 'low'), color: RISK_COLORS.low.bar },
    { key: 'moderate', label: riskLabel(t, 'moderate'), color: RISK_COLORS.moderate.bar },
    { key: 'high', label: riskLabel(t, 'high'), color: RISK_COLORS.high.bar },
  ]

  const suitabilityHeight = Math.max(320, Math.min(420, suitabilityData.length * 52))
  const rotateSuitabilityLabels = suitabilityData.length > 5
  const yieldHeight = Math.max(300, yieldData.length * 54)
  const riskHeight = Math.max(280, riskData.length * 50)
  const revenueHeight = Math.max(280, revenueData.length * 50)

  const chartTooltipProps = {
    cursor: { fill: CHART_COLORS.cursor },
    allowEscapeViewBox: { x: true, y: true },
    wrapperStyle: { outline: 'none', zIndex: 30 },
  }

  return (
    <motion.div
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      className="app-page-panel space-y-6 rounded-3xl p-4 sm:p-6 lg:p-8"
    >
      <PageHeader
        eyebrow={t('analytics.eyebrow')}
        title={t('analytics.title')}
        subtitle={t('analytics.subtitle')}
      />

      <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 xl:grid-cols-4">
        <StatCard
          icon="🌱"
          tone="teal"
          label={t('analytics.cropsAnalysed')}
          value={cropScores.length}
          hint={t('analytics.cropsAnalysedHint')}
        />
        <StatCard
          icon="◎"
          tone="lavender"
          label={t('analytics.avgSuitability')}
          value={avgSuitability === null ? '—' : formatPercent(avgSuitability)}
          hint={t('analytics.avgSuitabilityHint', { n: cropScores.length })}
        />
        <StatCard
          icon="★"
          tone="mint"
          label={t('analytics.bestCrop')}
          value={bestCrop?.crop || '—'}
          hint={bestCrop ? t('analytics.bestCropHint', { pct: formatPercent(bestCrop.suitability) }) : t('analytics.noSuitability')}
        />
        <StatCard
          icon="⚠"
          tone={highRiskCount > 0 ? 'red' : 'green'}
          label={t('analytics.highRiskCrops')}
          value={highRiskCount}
          hint={riskAssessments.length ? t('analytics.riskAssessedHint', { pct: avgRisk }) : t('analytics.noRisk')}
        />
      </div>

      <div className="grid grid-cols-1 gap-4 xl:grid-cols-2">
        <ChartPanel
          className="xl:col-span-2"
          title={t('analytics.suitabilityChart')}
          subtitle={t('analytics.suitabilitySub')}
          legend={<ChartLegend items={suitabilityLegend} />}
        >
          {suitabilityData.length > 0 ? (
            <div
              className="w-full"
              style={{ height: suitabilityHeight }}
              role="img"
              aria-label={`${t('analytics.suitabilityChart')}: ${suitabilityData.map((d) => `${d.name} ${formatPercent(d.overall)}`).join(', ')}`}
            >
              <ResponsiveContainer width="100%" height="100%">
                <LineChart data={suitabilityData} margin={CHART_MARGIN}>
                  <CartesianGrid strokeDasharray="4 4" stroke={CHART_COLORS.grid} vertical={false} />
                  <XAxis
                    dataKey="name"
                    tick={AXIS_TICK}
                    axisLine={false}
                    tickLine={false}
                    tickMargin={12}
                    interval={0}
                    angle={rotateSuitabilityLabels ? -24 : 0}
                    textAnchor={rotateSuitabilityLabels ? 'end' : 'middle'}
                    height={rotateSuitabilityLabels ? 64 : 36}
                  />
                  <YAxis
                    domain={[0, 100]}
                    tick={AXIS_TICK}
                    axisLine={false}
                    tickLine={false}
                    tickMargin={8}
                    width={48}
                    tickFormatter={formatPercent}
                  />
                  <Tooltip
                    {...chartTooltipProps}
                    cursor={{ stroke: CHART_COLORS.cursor, strokeWidth: 1, strokeDasharray: '4 4' }}
                    content={<ChartTooltip formatter={(value) => formatPercent(value)} />}
                  />
                  {SUITABILITY_SERIES.map((series) => (
                    <Line
                      key={series.key}
                      type="monotone"
                      dataKey={series.key}
                      name={t(series.labelKey)}
                      stroke={series.color}
                      strokeWidth={series.key === 'overall' ? 3 : 2}
                      dot={{ r: 3, strokeWidth: 0, fill: series.color }}
                      activeDot={{ r: 5, strokeWidth: 2, stroke: CHART_COLORS.surfaceStroke }}
                      connectNulls
                      isAnimationActive={!reduceMotion}
                      animationDuration={700}
                      animationEasing="ease-out"
                    />
                  ))}
                </LineChart>
              </ResponsiveContainer>
            </div>
          ) : (
            <ChartEmpty message={t('analytics.noSuitability')} />
          )}
        </ChartPanel>

        <ChartPanel
          title={t('analytics.yieldChart')}
          subtitle={t('analytics.yieldSub')}
          legend={<ChartLegend items={yieldLegend} />}
        >
          {yieldData.length > 0 ? (
            <div
              className="w-full"
              style={{ height: yieldHeight }}
              role="img"
              aria-label={`${t('analytics.yieldChart')}: ${yieldData.map((d) => `${d.name} ${formatTons(d.predicted)}`).join(', ')}`}
            >
              <ResponsiveContainer width="100%" height="100%">
                <BarChart
                  data={yieldData}
                  layout="vertical"
                  margin={HORIZONTAL_CHART_MARGIN}
                  barGap={2}
                  barCategoryGap={18}
                >
                  <CartesianGrid strokeDasharray="4 4" stroke={CHART_COLORS.grid} horizontal={false} />
                  <XAxis
                    type="number"
                    tick={AXIS_TICK}
                    axisLine={false}
                    tickLine={false}
                    tickMargin={8}
                    tickFormatter={(value) => Number(value).toFixed(0)}
                  />
                  <YAxis
                    type="category"
                    dataKey="name"
                    width={96}
                    tick={AXIS_TICK}
                    axisLine={false}
                    tickLine={false}
                    tickMargin={8}
                  />
                  <Tooltip
                    {...chartTooltipProps}
                    content={<ChartTooltip formatter={(value) => formatTons(value)} />}
                  />
                  {YIELD_SERIES.map((series) => (
                    <Bar
                      key={series.key}
                      dataKey={series.key}
                      name={t(series.labelKey)}
                      fill={series.color}
                      radius={[0, 4, 4, 0]}
                      maxBarSize={12}
                      isAnimationActive={!reduceMotion}
                      animationDuration={700}
                      animationEasing="ease-out"
                    />
                  ))}
                </BarChart>
              </ResponsiveContainer>
            </div>
          ) : (
            <ChartEmpty message={t('analytics.noYield')} />
          )}
        </ChartPanel>

        <ChartPanel
          title={t('analytics.riskChart')}
          subtitle={t('analytics.riskSub')}
          legend={<ChartLegend items={riskLegend} />}
        >
          {riskData.length > 0 ? (
            <div
              className="w-full"
              style={{ height: riskHeight }}
              role="img"
              aria-label={`${t('analytics.riskChart')}: ${riskData.map((d) => `${d.name} ${formatRiskScore(d.Risk)}`).join(', ')}`}
            >
              <ResponsiveContainer width="100%" height="100%">
                <BarChart
                  data={riskData}
                  layout="vertical"
                  margin={CHART_MARGIN}
                  barCategoryGap={16}
                >
                  <CartesianGrid strokeDasharray="4 4" stroke={CHART_COLORS.grid} horizontal={false} />
                  <XAxis
                    type="number"
                    domain={[0, 100]}
                    ticks={[0, 25, 50, 75, 100]}
                    tick={AXIS_TICK}
                    axisLine={false}
                    tickLine={false}
                    tickMargin={8}
                  />
                  <YAxis
                    type="category"
                    dataKey="name"
                    width={96}
                    tick={AXIS_TICK}
                    axisLine={false}
                    tickLine={false}
                    tickMargin={8}
                  />
                  <Tooltip
                    {...chartTooltipProps}
                    content={(
                      <ChartTooltip
                        formatter={(value) => formatRiskScore(value)}
                        showRisk
                        footer={(row) => (
                          row.diseases?.length
                            ? `${t('disease.commonDiseases')}: ${row.diseases.slice(0, 3).join(', ')}`
                            : null
                        )}
                      />
                    )}
                  />
                  <Bar
                    dataKey="Risk"
                    name={t('analytics.risk')}
                    radius={[0, 6, 6, 0]}
                    maxBarSize={18}
                    isAnimationActive={!reduceMotion}
                    animationDuration={700}
                    animationEasing="ease-out"
                  >
                    {riskData.map((entry) => (
                      <Cell key={entry.name} fill={getRiskStyle(entry.risk_level).bar} />
                    ))}
                  </Bar>
                </BarChart>
              </ResponsiveContainer>
            </div>
          ) : (
            <ChartEmpty message={t('analytics.noRisk')} />
          )}
        </ChartPanel>

        <ChartPanel
          className="xl:col-span-2"
          title={t('analytics.revenueChart')}
          subtitle={revenueData.length
            ? `${t('analytics.revenueSub')} · ${t('analytics.total')} ${formatCurrency(revenueTotal)}`
            : t('analytics.revenueSub')}
        >
          {revenueData.length > 0 ? (
            <div
              className="w-full"
              style={{ height: revenueHeight }}
              role="img"
              aria-label={`${t('analytics.revenueChart')}: ${revenueData.map((d) => `${d.name} ${formatCurrency(d.Revenue)}`).join(', ')}`}
            >
              <ResponsiveContainer width="100%" height="100%">
                <BarChart
                  data={revenueData}
                  layout="vertical"
                  margin={HORIZONTAL_CHART_MARGIN}
                  barCategoryGap={20}
                >
                  <CartesianGrid strokeDasharray="4 4" stroke={CHART_COLORS.grid} horizontal={false} />
                  <XAxis
                    type="number"
                    tick={AXIS_TICK}
                    axisLine={false}
                    tickLine={false}
                    tickMargin={8}
                    tickFormatter={formatCompactCurrency}
                  />
                  <YAxis
                    type="category"
                    dataKey="name"
                    width={96}
                    tick={AXIS_TICK}
                    axisLine={false}
                    tickLine={false}
                    tickMargin={8}
                  />
                  <Tooltip
                    {...chartTooltipProps}
                    content={<ChartTooltip formatter={(value) => formatCurrency(value)} />}
                  />
                  <Bar
                    dataKey="Revenue"
                    name={t('analytics.revenue')}
                    fill={CHART_COLORS.amber}
                    radius={[0, 6, 6, 0]}
                    maxBarSize={20}
                    isAnimationActive={!reduceMotion}
                    animationDuration={700}
                    animationEasing="ease-out"
                  />
                </BarChart>
              </ResponsiveContainer>
            </div>
          ) : (
            <ChartEmpty message={t('analytics.noRevenue')} />
          )}
        </ChartPanel>
      </div>
    </motion.div>
  )
}
