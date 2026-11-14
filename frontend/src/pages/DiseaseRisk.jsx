import { useState, useEffect, useRef } from 'react'
import { motion, useReducedMotion } from 'framer-motion'
import { useNavigate } from 'react-router-dom'
import {
  BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, Cell,
  PieChart, Pie,
} from 'recharts'
import { getAnalytics } from '../services/api'
import { useLanguage } from '../context/LanguageContext'
import { riskLabel } from '../i18n/translations'
import PageHeader from '../components/common/PageHeader'
import ChartPanel from '../components/analytics/ChartPanel'
import StatCard from '../components/analytics/StatCard'
import ChartLegend from '../components/analytics/ChartLegend'
import ChartTooltip from '../components/analytics/ChartTooltip'
import RiskBadge from '../components/analytics/RiskBadge'
import { AnalyticsSkeleton, AnalyticsState, ChartEmpty } from '../components/analytics/AnalyticsState'
import {
  AXIS_TICK,
  CHART_COLORS,
  CHART_MARGIN,
  RISK_COLORS,
  formatRiskScore,
  getRiskStyle,
} from '../utils/analyticsTheme'

const PREVENTION_TIPS = ['tip1', 'tip2', 'tip3', 'tip4', 'tip5']

export default function DiseaseRisk({ farmId }) {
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

  if (loading) {
    return <AnalyticsSkeleton cards={4} charts={3} label={t('common.loading')} />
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

  const riskAssessments = analytics?.risk_assessments || []

  if (!analytics || riskAssessments.length === 0) {
    return (
      <AnalyticsState
        icon="🛡️"
        title={t('disease.noAssessments')}
        description={t('disease.noAssessmentsDesc')}
        actionLabel={t('disease.createFarm')}
        onAction={() => navigate('/farm-profile')}
      />
    )
  }

  const lowRisk = riskAssessments.filter((r) => r.risk_level === 'low')
  const moderateRisk = riskAssessments.filter((r) => r.risk_level === 'moderate')
  const highRisk = riskAssessments.filter((r) => r.risk_level === 'high')
  const avgRisk = Math.round(
    riskAssessments.reduce((sum, item) => sum + Number(item.risk_score || 0), 0) / riskAssessments.length
  )
  const highestRisk = riskAssessments.reduce(
    (best, item) => (!best || Number(item.risk_score) > Number(best.risk_score) ? item : best),
    null
  )

  const riskData = riskAssessments.map((r) => ({
    name: r.crop,
    score: r.risk_score,
    risk_level: r.risk_level,
    diseases: r.diseases || [],
  }))

  const distributionData = [
    { key: 'low', name: riskLabel(t, 'low'), value: lowRisk.length, color: RISK_COLORS.low.bar },
    { key: 'moderate', name: riskLabel(t, 'moderate'), value: moderateRisk.length, color: RISK_COLORS.moderate.bar },
    { key: 'high', name: riskLabel(t, 'high'), value: highRisk.length, color: RISK_COLORS.high.bar },
  ]

  const riskLegend = distributionData.map((item) => ({
    key: item.key,
    label: item.name,
    color: item.color,
  }))
  const distributionLegend = distributionData.map((item) => ({
    key: item.key,
    label: `${item.name} (${item.value})`,
    color: item.color,
  }))

  const riskChartHeight = Math.max(300, riskData.length * 54)

  return (
    <motion.div
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      className="app-page-panel space-y-6 rounded-3xl p-4 sm:p-6 lg:p-8"
    >
      <PageHeader
        eyebrow={t('disease.eyebrow')}
        title={t('disease.title')}
        subtitle={t('disease.subtitle')}
      />

      <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 xl:grid-cols-4">
        <StatCard
          icon="⚠"
          tone="red"
          label={t('disease.highRiskCrops')}
          value={highRisk.length}
          hint={t('disease.highRiskHint')}
        />
        <StatCard
          icon="!"
          tone="amber"
          label={t('disease.moderateRiskCrops')}
          value={moderateRisk.length}
          hint={t('disease.moderateRiskHint')}
        />
        <StatCard
          icon="✓"
          tone="green"
          label={t('disease.lowRiskCrops')}
          value={lowRisk.length}
          hint={t('disease.lowRiskSub')}
        />
        <StatCard
          icon="◎"
          tone="lavender"
          label={t('disease.averageRisk')}
          value={formatRiskScore(avgRisk)}
          hint={highestRisk
            ? t('disease.highestCropHint', {
              crop: highestRisk.crop,
              score: formatRiskScore(highestRisk.risk_score),
            })
            : '—'}
        />
      </div>

      <div className="grid grid-cols-1 gap-4 xl:grid-cols-2">
        <ChartPanel
          title={t('disease.riskByCrop')}
          subtitle={t('disease.riskByCropSub')}
          legend={<ChartLegend items={riskLegend} />}
        >
          {riskData.length > 0 ? (
            <div
              className="w-full"
              style={{ height: riskChartHeight }}
              role="img"
              aria-label={`${t('disease.riskByCrop')}: ${riskData.map((d) => `${d.name} ${formatRiskScore(d.score)}`).join(', ')}`}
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
                    cursor={{ fill: CHART_COLORS.cursor }}
                    allowEscapeViewBox={{ x: true, y: true }}
                    wrapperStyle={{ outline: 'none', zIndex: 30 }}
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
                    dataKey="score"
                    name={t('disease.score')}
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
            <ChartEmpty message={t('disease.noAssessments')} />
          )}
        </ChartPanel>

        <ChartPanel
          title={t('disease.riskDistribution')}
          subtitle={t('disease.riskDistributionSub')}
        >
          <div className="relative mx-auto w-full max-w-[280px]" style={{ height: 240 }}>
            <ResponsiveContainer width="100%" height="100%">
              <PieChart>
                <Pie
                  data={distributionData}
                  dataKey="value"
                  nameKey="name"
                  innerRadius="62%"
                  outerRadius="88%"
                  paddingAngle={3}
                  stroke={CHART_COLORS.surfaceStroke}
                  strokeWidth={2}
                  isAnimationActive={!reduceMotion}
                  animationDuration={800}
                  animationEasing="ease-out"
                >
                  {distributionData.map((entry) => (
                    <Cell key={entry.key} fill={entry.color} />
                  ))}
                </Pie>
                <Tooltip
                  allowEscapeViewBox={{ x: true, y: true }}
                  wrapperStyle={{ outline: 'none', zIndex: 30 }}
                  content={(
                    <ChartTooltip
                      formatter={(value) => t('disease.cropsCount', { n: value })}
                      labelFormatter={() => ''}
                    />
                  )}
                />
              </PieChart>
            </ResponsiveContainer>
            <div className="pointer-events-none absolute inset-0 flex flex-col items-center justify-center">
              <span className="text-2xl font-extrabold tracking-tight text-primary">
                {riskAssessments.length}
              </span>
              <span className="text-[11px] font-semibold uppercase tracking-[0.14em] text-muted/70">
                {t('disease.cropsLabel')}
              </span>
            </div>
          </div>
          <div className="mt-3 flex justify-center">
            <ChartLegend items={distributionLegend} />
          </div>
        </ChartPanel>
      </div>

      <ChartPanel
        title={t('disease.riskSummary')}
        subtitle={t('disease.riskSummarySub')}
        action={(
          <span className="app-inset inline-flex items-center rounded-full px-3 py-1 text-[11px] font-semibold text-secondary">
            {t('disease.cropsCount', { n: riskAssessments.length })}
          </span>
        )}
      >
        <div className="overflow-x-auto rounded-xl border border-[color:var(--border-subtle)]">
          <table className="app-table min-w-[640px] text-sm" aria-label={t('disease.riskSummary')}>
            <thead>
              <tr>
                <th scope="col" className="px-4 py-3 text-left text-[11px] font-semibold uppercase tracking-[0.12em] text-muted/70">{t('disease.crop')}</th>
                <th scope="col" className="px-4 py-3 text-left text-[11px] font-semibold uppercase tracking-[0.12em] text-muted/70">{t('disease.riskLevel')}</th>
                <th scope="col" className="px-4 py-3 text-left text-[11px] font-semibold uppercase tracking-[0.12em] text-muted/70">{t('disease.score')}</th>
                <th scope="col" className="px-4 py-3 text-left text-[11px] font-semibold uppercase tracking-[0.12em] text-muted/70">{t('disease.commonDiseases')}</th>
              </tr>
            </thead>
            <tbody>
              {riskAssessments.map((r) => {
                const score = Math.max(0, Math.min(100, Number(r.risk_score) || 0))
                const tone = getRiskStyle(r.risk_level)

                return (
                  <tr key={r.crop_id || r.crop} className="transition-colors">
                    <td className="px-4 py-3 font-semibold text-primary">{r.crop}</td>
                    <td className="px-4 py-3">
                      <RiskBadge level={r.risk_level} size="sm" showDot />
                    </td>
                    <td className="px-4 py-3">
                      <div className="flex items-center gap-2">
                        <div className="h-1.5 w-20 overflow-hidden rounded-full bg-green-900/60" aria-hidden="true">
                          <div
                            className="h-full rounded-full"
                            style={{ width: `${score}%`, backgroundColor: tone.bar }}
                          />
                        </div>
                        <span className="text-xs font-semibold text-secondary">{r.risk_score}</span>
                      </div>
                    </td>
                    <td
                      className="max-w-[280px] px-4 py-3 text-xs text-muted/80"
                      title={r.diseases?.join(', ')}
                    >
                      {r.diseases?.length ? (
                        <>
                          {r.diseases.slice(0, 2).join(', ')}
                          {r.diseases.length > 2 ? '…' : ''}
                        </>
                      ) : '—'}
                    </td>
                  </tr>
                )
              })}
            </tbody>
          </table>
        </div>
      </ChartPanel>

      <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
        <ChartPanel title={t('disease.lowRisk')} subtitle={t('disease.lowRiskSub')}>
          {lowRisk.length > 0 ? (
            <ul className="space-y-2">
              {lowRisk.map((r) => (
                <li
                  key={r.crop_id || r.crop}
                  className="flex items-center justify-between gap-3 rounded-xl border border-green-400/20 bg-green-400/10 px-3 py-2.5"
                >
                  <span className="truncate text-sm font-semibold text-primary">{r.crop}</span>
                  <span className="shrink-0 rounded-full border border-green-400/20 bg-green-400/10 px-2.5 py-1 text-[11px] font-bold text-green-300">
                    {t('disease.score')}: {r.risk_score}
                  </span>
                </li>
              ))}
            </ul>
          ) : (
            <ChartEmpty icon="🌿" message={t('disease.noLowRisk')} />
          )}
        </ChartPanel>

        <ChartPanel title={t('disease.prevention')} subtitle={t('disease.preventionSub')}>
          <ol className="space-y-2.5">
            {PREVENTION_TIPS.map((key, index) => (
              <li
                key={key}
                className="app-inset flex gap-3 rounded-xl p-3"
              >
                <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-green-400/15 text-xs font-bold text-green-300">
                  {index + 1}
                </span>
                <span className="text-xs leading-relaxed text-secondary sm:text-sm">
                  {t(`disease.${key}`)}
                </span>
              </li>
            ))}
          </ol>
        </ChartPanel>
      </div>
    </motion.div>
  )
}
