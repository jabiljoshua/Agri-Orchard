import { useEffect, useId, useRef } from 'react'
import { motion, AnimatePresence } from 'framer-motion'
import { useLanguage } from '../context/LanguageContext'
import { riskLabel } from '../i18n/translations'
import {
  ResponsiveContainer,
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip as RechartsTooltip,
  Cell,
} from 'recharts'
import LoadingSpinner from './common/LoadingSpinner'
import EmptyState from './common/EmptyState'
import ErrorBanner from './common/ErrorBanner'
import ActionLogicPanel from '../components/forecasting/ActionLogicPanel'

export default function CropDetailModal({ crop, onClose }) {
  const { t } = useLanguage()
  const dialogRef = useRef(null)
  const titleId = useId()

  useEffect(() => {
    if (!crop) return undefined

    const previouslyFocused = document.activeElement
    const dialog = dialogRef.current
    const originalOverflow = document.body.style.overflow
    document.body.style.overflow = 'hidden'
    dialog?.focus()

    const handleKeyDown = (event) => {
      if (event.key === 'Escape') {
        event.preventDefault()
        onClose()
        return
      }
      if (event.key !== 'Tab' || !dialog) return

      const focusable = Array.from(
        dialog.querySelectorAll('a[href], button:not([disabled]), textarea, input, select, [tabindex]:not([tabindex="-1"])')
      ).filter((element) => element.offsetParent !== null)
      if (focusable.length === 0) {
        event.preventDefault()
        dialog.focus()
        return
      }

      const first = focusable[0]
      const last = focusable[focusable.length - 1]
      if (event.shiftKey && document.activeElement === first) {
        event.preventDefault()
        last.focus()
      } else if (!event.shiftKey && document.activeElement === last) {
        event.preventDefault()
        first.focus()
      }
    }

    document.addEventListener('keydown', handleKeyDown)
    return () => {
      document.removeEventListener('keydown', handleKeyDown)
      document.body.style.overflow = originalOverflow
      if (previouslyFocused instanceof HTMLElement) previouslyFocused.focus()
    }
  }, [crop, onClose])

  if (!crop) return null

  const y = crop.yield_prediction || {}
  const d = crop.disease_risk || {}
  const breakdown = crop.score_breakdown || {}
  const formula = crop.score_formula

  let contributions = []
  let formulaError = null
  try {
    contributions = buildContributionsFromFormula(formula, y, d)
  } catch (e) {
    formulaError = e.message
  }
  const hasFormulaData = formula && formula.final_score !== undefined

  return (
    <AnimatePresence>
      <motion.div
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        exit={{ opacity: 0 }}
        className="fixed inset-0 z-50 flex items-center justify-center p-4"
        style={{ background: 'rgba(0,0,0,0.6)', backdropFilter: 'blur(8px)' }}
        onClick={onClose}
        role="presentation"
      >
        <motion.div
          ref={dialogRef}
          initial={{ scale: 0.95, opacity: 0 }}
          animate={{ scale: 1, opacity: 1 }}
          exit={{ scale: 0.95, opacity: 0 }}
          className="app-modal max-w-lg w-full max-h-[85vh] overflow-y-auto rounded-2xl focus:outline-none"
          onClick={(e) => e.stopPropagation()}
          role="dialog"
          aria-modal="true"
          aria-labelledby={titleId}
          tabIndex={-1}
        >
          <div className="p-5">
            <div className="flex items-start justify-between mb-4">
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 rounded-xl bg-green-800/30 flex items-center justify-center text-xl border border-green-500/10">
                  🍎
                </div>
                <div>
                  <h2 id={titleId} className="text-lg font-extrabold text-primary">{crop.crop_name}</h2>
                  <div className="text-xs text-muted/70 font-medium">{crop.crop_id}</div>
                </div>
              </div>
              <button
                type="button"
                onClick={onClose}
                aria-label={t('common.close') || 'Close dialog'}
                className="w-8 h-8 rounded-lg text-muted/60 hover:text-primary hover:bg-white/5 text-xl leading-none focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-green-500/60"
              >
                <span aria-hidden="true">&times;</span>
              </button>
            </div>

            <div className="flex items-center gap-3 mb-4 p-3 rounded-xl bg-white/5">
              <span className={`text-2xl font-extrabold ${crop.suitability_pct >= 75 ? 'text-green-400' : crop.suitability_pct >= 50 ? 'text-amber-400' : 'text-red-400'}`}>
                {crop.suitability_pct}%
              </span>
              <span className="text-sm text-muted/80">{t('cropModal.overall')}</span>
            </div>

            <Section title={t('cropModal.scoreBreakdown')}>
              {breakdown && (breakdown.climate !== undefined || breakdown.soil !== undefined || breakdown.water !== undefined) ? (
                <div className="grid grid-cols-3 gap-2">
                  <ScoreBox label={t('cropModal.climate')} value={Math.round(breakdown.climate || 0)} />
                  <ScoreBox label={t('cropModal.soil')} value={Math.round(breakdown.soil || 0)} />
                  <ScoreBox label={t('cropModal.water')} value={Math.round(breakdown.water || 0)} />
                </div>
              ) : (
                <p className="text-xs text-muted/60 text-center py-2">{t('cropModal.noScoreBreakdown')}</p>
              )}
            </Section>

            {y.predicted_yield_tons_per_acre && (
              <Section title={t('cropModal.yieldPrediction')}>
                <div className="grid grid-cols-3 gap-2">
                  <div className="text-center p-2 rounded-lg bg-white/5">
                    <div className="text-sm font-bold text-primary">{y.predicted_yield_tons_per_acre}</div>
                    <div className="text-[9px] text-muted/60 uppercase">{t('cropModal.expected')}</div>
                  </div>
                  <div className="text-center p-2 rounded-lg bg-white/5">
                    <div className="text-sm font-bold text-primary">{y.min_expected_tons || '-'}</div>
                    <div className="text-[9px] text-muted/60 uppercase">{t('cropModal.min')}</div>
                  </div>
                  <div className="text-center p-2 rounded-lg bg-white/5">
                    <div className="text-sm font-bold text-primary">{y.max_expected_tons || '-'}</div>
                    <div className="text-[9px] text-muted/60 uppercase">{t('cropModal.max')}</div>
                  </div>
                </div>
                {y.revenue_estimate_per_acre && (
                  <div className="mt-2 text-xs text-green-400 font-semibold">
                    {t('cropModal.estRevenue', { n: Number(y.revenue_estimate_per_acre).toLocaleString() })}
                  </div>
                )}
              </Section>
            )}

            {d.risk_level && (
              <Section title={t('cropModal.diseaseRisk')}>
                <div className="flex items-center gap-2 mb-2">
                  <span className={`text-xs font-bold px-2 py-0.5 rounded-full ${
                    d.risk_level === 'low' ? 'bg-green-500/20 text-green-400' :
                    d.risk_level === 'moderate' ? 'bg-amber-500/20 text-amber-400' :
                    'bg-red-500/20 text-red-400'
                  }`}>
                    {riskLabel(t, d.risk_level).toUpperCase()}
                  </span>
                  <span className="text-xs text-muted/70">{t('cropModal.riskScore', { score: d.risk_score })}</span>
                </div>
                {d.common_diseases && d.common_diseases.length > 0 && (
                  <div className="text-xs text-muted/80">
                    <span className="font-semibold">{t('cropModal.commonDiseases')} </span>
                    {d.common_diseases.join(', ')}
                  </div>
                )}
              </Section>
            )}

            {crop.explanation && (
              <Section title={t('cropModal.aiExplanation')}>
                <p className="text-xs text-muted/80 leading-relaxed">{crop.explanation}</p>
              </Section>
            )}

            <Section title={t('cropModal.conflictResolution.title')}>
              <p className="text-xs text-muted/60 mb-3">{t('cropModal.conflictResolution.subtitle')}</p>

              {!hasFormulaData ? (
                <EmptyState
                  icon="📊"
                  title={t('cropModal.conflictResolution.noDataTitle') || 'Formula data unavailable'}
                  description={t('cropModal.conflictResolution.noDataDesc') || 'Score formula breakdown is not available for this recommendation.'}
                />
              ) : formulaError ? (
                <ErrorBanner message={t('cropModal.conflictResolution.parseError') || 'Failed to parse score formula'} />
              ) : crop.score_formula ? (
                <>
                  <ConflictResolutionTable rows={contributions} t={t} />
                  <ConflictCallouts rows={contributions} t={t} />
                  <ContributionChart rows={contributions} t={t} />
                </>
              ) : (
                <div className="flex items-center justify-center h-24 text-muted/60">
                  <LoadingSpinner size="sm" />
                </div>
              )}

              <div className="mt-4 p-3 rounded-xl bg-amber-950/30 border border-amber-500/30 text-xs text-amber-300 space-y-1">
                <p className="font-bold">{t('cropModal.conflictResolution.formula')}</p>
                <p>{t('cropModal.conflictResolution.note')}</p>
                <p className="pt-2 border-t border-amber-500/20">{t('cropModal.conflictResolution.currentImplementation')}</p>
                <p>{t('cropModal.conflictResolution.conflictExplanation')}</p>
                <p className="text-amber-400">{t('cropModal.conflictResolution.futureEnhancement')}</p>
              </div>
            </Section>

            {/* Action Logic Panel */}
            <Section title={t('actionLogic.title')}>
              <ActionLogicPanel cropId={crop.crop_id} nodeId="orchard_01" />
            </Section>
          </div>
        </motion.div>
      </motion.div>
    </AnimatePresence>
  )
}

function Section({ title, children }) {
  return (
    <div className="mb-4">
      <div className="text-[10px] font-bold uppercase tracking-widest text-muted/60 mb-2">{title}</div>
      {children}
    </div>
  )
}

function ScoreBox({ label, value }) {
  const color = value >= 75 ? 'text-green-400' : value >= 50 ? 'text-amber-400' : 'text-red-400'
  return (
    <div className="text-center p-2 rounded-lg bg-white/5">
      <div className={`text-sm font-bold ${color}`}>{value}</div>
      <div className="text-[9px] text-muted/60 uppercase">{label}</div>
    </div>
  )
}

function buildContributionsFromFormula(formula, yieldPred, diseaseRisk) {
  if (!formula) return []

  const rows = []

  // Core ranking factors (used in actual final score)
  if (formula.climate_score !== undefined) {
    rows.push({
      key: 'climate',
      factor: 'climate',
      score: formula.climate_score,
      weight: formula.climate_weight,
      contribution: formula.climate_score * formula.climate_weight,
      effect: 'positive',
      illustrative: false,
    })
  }
  if (formula.soil_score !== undefined) {
    rows.push({
      key: 'soil',
      factor: 'soil',
      score: formula.soil_score,
      weight: formula.soil_weight,
      contribution: formula.soil_score * formula.soil_weight,
      effect: 'positive',
      illustrative: false,
    })
  }
  if (formula.water_score !== undefined) {
    rows.push({
      key: 'water',
      factor: 'water',
      score: formula.water_score,
      weight: formula.water_weight,
      contribution: formula.water_score * formula.water_weight,
      effect: 'positive',
      illustrative: false,
    })
  }

  // Dataset prior blend (if applied)
  if (formula.dataset_prior_score !== null && formula.dataset_prior_score !== undefined) {
    rows.push({
      key: 'datasetPrior',
      factor: 'datasetPrior',
      score: formula.dataset_prior_score,
      weight: formula.prior_weight,
      contribution: formula.dataset_prior_score * formula.prior_weight,
      effect: 'positive',
      illustrative: false,
    })
  }

  // ML model blend (if applied)
  if (formula.ml_score !== null && formula.ml_score !== undefined) {
    rows.push({
      key: 'mlModel',
      factor: 'mlModel',
      score: formula.ml_score,
      weight: formula.ml_weight,
      contribution: formula.ml_score * formula.ml_weight,
      effect: 'positive',
      illustrative: false,
    })
  }

  // Season modifier (multiplicative, shown as adjustment)
  if (formula.season_modifier !== undefined && formula.season_modifier !== 1.0) {
    rows.push({
      key: 'seasonMod',
      factor: 'seasonMod',
      score: formula.season_modifier * 100,
      weight: 1.0,
      contribution: 0,
      effect: formula.season_modifier < 1 ? 'negative' : 'positive',
      illustrative: false,
      isMultiplicative: true,
      modifierValue: formula.season_modifier,
    })
  }

  // Illustrative factors (NOT used in final ranking) - marked with *
  // Use backend data when available, fallback to heuristic estimates
  const ill = formula.illustrative_factors

  let yieldScore = 50
  if (ill?.yield_score !== undefined) {
    yieldScore = ill.yield_score
  } else if (yieldPred.confidence === 'high') yieldScore = 85
  else if (yieldPred.confidence === 'medium') yieldScore = 65
  else if (yieldPred.confidence === 'low') yieldScore = 45

  rows.push({
    key: 'yield',
    factor: 'yield',
    score: yieldScore,
    weight: ill?.yield_weight ?? 0.10,
    contribution: yieldScore * (ill?.yield_weight ?? 0.10),
    effect: 'positive',
    illustrative: true,
  })

  let economicsScore = 50
  if (ill?.economics_score !== undefined) {
    economicsScore = ill.economics_score
  } else if (yieldPred.revenue_estimate_per_acre > 150000) economicsScore = 85
  else if (yieldPred.revenue_estimate_per_acre > 100000) economicsScore = 70
  else if (yieldPred.revenue_estimate_per_acre > 50000) economicsScore = 55

  rows.push({
    key: 'economics',
    factor: 'economics',
    score: economicsScore,
    weight: ill?.economics_weight ?? 0.10,
    contribution: economicsScore * (ill?.economics_weight ?? 0.10),
    effect: 'positive',
    illustrative: true,
  })

  let diseaseScore = diseaseRisk.risk_score || 50
  if (ill?.disease_risk_score !== undefined) {
    diseaseScore = ill.disease_risk_score
  }

  rows.push({
    key: 'diseaseRisk',
    factor: 'diseaseRisk',
    score: diseaseScore,
    weight: ill?.disease_risk_weight ?? 0.15,
    contribution: -diseaseScore * (ill?.disease_risk_weight ?? 0.15),
    effect: 'penalty',
    illustrative: true,
  })

  return rows
}

function ConflictResolutionTable({ rows, t }) {
  return (
    <div className="overflow-x-auto mb-4">
      <table className="w-full min-w-[520px] text-xs border-collapse" aria-label={t('cropModal.conflictResolution.title')}>
        <thead>
          <tr className="border-b border-white/10 text-muted/60 font-semibold uppercase tracking-wider">
            <th scope="col" className="px-2 py-1.5 text-left">{t('cropModal.conflictResolution.table.factor')}</th>
            <th scope="col" className="px-2 py-1.5 text-right font-mono">{t('cropModal.conflictResolution.table.score')}</th>
            <th scope="col" className="px-2 py-1.5 text-right font-mono">{t('cropModal.conflictResolution.table.weight')}</th>
            <th scope="col" className="px-2 py-1.5 text-right font-mono">{t('cropModal.conflictResolution.table.contribution')}</th>
            <th scope="col" className="px-2 py-1.5 text-left">{t('cropModal.conflictResolution.table.effect')}</th>
          </tr>
        </thead>
        <tbody>
          {rows.map((row, i) => (
            <tr key={row.key} className={`border-b border-white/5 ${i === rows.length - 1 ? 'border-none' : ''}`}>
              <td className="px-2 py-1.5 font-medium flex items-center gap-1.5">
                {t(`cropModal.conflictResolution.factors.${row.factor}`)}
                {row.illustrative && (
                  <span className="text-[9px] px-1 py-0.5 rounded bg-amber-500/20 text-amber-400 border border-amber-500/30 font-mono" title={t('cropModal.conflictResolution.illustrativeTooltip') || 'Illustrative only — not used in final ranking'}>
                    *
                  </span>
                )}
                {row.isMultiplicative && (
                  <span className="text-[9px] px-1 py-0.5 rounded bg-blue-500/20 text-blue-400 border border-blue-500/30 font-mono" title={t('cropModal.conflictResolution.multiplicativeTooltip') || 'Multiplicative modifier'}>
                    ×
                  </span>
                )}
              </td>
              <td className="px-2 py-1.5 text-right font-mono">{row.score.toFixed(1)}</td>
              <td className="px-2 py-1.5 text-right font-mono">
                {row.isMultiplicative ? '×' : (row.weight * 100).toFixed(0) + '%'}
              </td>
              <td className="px-2 py-1.5 text-right font-mono text-gold-400">
                {row.isMultiplicative
                  ? (row.modifierValue < 1 ? '−' : '+') + ((1 - row.modifierValue) * 100).toFixed(1) + '%'
                  : (row.contribution >= 0 ? '+' : '') + row.contribution.toFixed(2)}
              </td>
              <td className="px-2 py-1.5">
                <span className={`text-[10px] px-1.5 py-0.5 rounded font-mono ${
                  row.effect === 'penalty' ? 'bg-red-500/20 text-red-400 border border-red-500/30' :
                  row.effect === 'negative' ? 'bg-rose-500/20 text-rose-400 border border-rose-500/30' :
                  'bg-green-500/20 text-green-400 border border-green-500/30'
                }`}>
                  {t(`cropModal.conflictResolution.effects.${row.effect}`)}
                </span>
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  )
}

function ContributionChart({ rows, t }) {
  const chartData = rows.map(r => ({
    factor: t(`cropModal.conflictResolution.factors.${r.factor}`),
    contribution: r.isMultiplicative ? 0 : r.contribution,
    color: r.effect === 'penalty' ? '#d4501f' : r.effect === 'negative' ? '#e07b53' : '#52B788',
    effect: r.effect,
  })).filter(r => r.factor !== t('cropModal.conflictResolution.factors.seasonMod') || r.contribution !== 0)

  if (chartData.length === 0) return null

  return (
    <div className="h-48 mt-2">
      <ResponsiveContainer width="100%" height="100%">
        <BarChart data={chartData} layout="vertical" margin={{ top: 10, right: 30, left: 10, bottom: 10 }}>
          <CartesianGrid strokeDasharray="3 3" stroke="rgba(255,255,255,0.06)" />
          <XAxis type="number" tick={{ fill: '#c0b8a8', fontSize: 11 }} />
          <YAxis dataKey="factor" type="category" tick={{ fill: '#c0b8a8', fontSize: 11 }} width={110} />
          <RechartsTooltip
            contentStyle={{
              backgroundColor: '#0f1a0f',
              borderColor: 'rgba(255,255,255,0.1)',
              borderRadius: '0.75rem',
              color: '#f0e8dc',
              fontSize: '12px',
            }}
            formatter={(value) => [value.toFixed(2), 'Contribution']}
          />
          <Bar dataKey="contribution" radius={[0, 4, 4, 0]}>
            {chartData.map((entry, index) => (
              <Cell key={`cell-${index}`} fill={entry.color} />
            ))}
          </Bar>
        </BarChart>
      </ResponsiveContainer>
    </div>
  )
}

function ConflictCallouts({ rows, t }) {
  const yieldRow = rows.find(r => r.factor === 'yield')
  const econRow = rows.find(r => r.factor === 'economics')
  const diseaseRow = rows.find(r => r.factor === 'diseaseRisk')
  const soilRow = rows.find(r => r.factor === 'soil')
  const waterRow = rows.find(r => r.factor === 'water')
  const climateRow = rows.find(r => r.factor === 'climate')

  const conflicts = []

  // High economic + high disease risk
  if (econRow?.score >= 70 && diseaseRow?.score >= 60) {
    conflicts.push({
      icon: '⚠',
      text: t('cropModal.conflictResolution.conflicts.highEconHighDisease'),
      type: 'warning',
    })
  }
  // Good soil + insufficient water
  if (soilRow?.score >= 70 && waterRow?.score < 50) {
    conflicts.push({
      icon: '⚠',
      text: t('cropModal.conflictResolution.conflicts.goodSoilLowWater'),
      type: 'warning',
    })
  }
  // High yield + poor climate
  if (yieldRow?.score >= 70 && climateRow?.score < 50) {
    conflicts.push({
      icon: '⚠',
      text: t('cropModal.conflictResolution.conflicts.highYieldPoorClimate'),
      type: 'warning',
    })
  }
  // Good climate + poor soil
  if (climateRow?.score >= 70 && soilRow?.score < 50) {
    conflicts.push({
      icon: '⚠',
      text: t('cropModal.conflictResolution.conflicts.goodClimatePoorSoil'),
      type: 'warning',
    })
  }

  if (conflicts.length === 0) return null

  return (
    <div className="mb-4 space-y-2">
      {conflicts.map((c, i) => (
        <div key={i} className="flex items-start gap-2 p-2 rounded-lg bg-amber-950/30 border border-amber-500/30 text-xs text-amber-300">
          <span>{c.icon}</span>
          <span>{c.text}</span>
        </div>
      ))}
    </div>
  )
}