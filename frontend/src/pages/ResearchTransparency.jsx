import { useState, useEffect, useMemo, useRef } from 'react'
import { motion, AnimatePresence } from 'framer-motion'
import {
  ResponsiveContainer,
  BarChart,
  Bar,
  LineChart,
  Line,
  Area,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip as RechartsTooltip,
  Legend,
} from 'recharts'
import { useLanguage } from '../context/LanguageContext'
import {
  fetchModelMetrics,
  fetchArimaValidation,
  fetchPipelineConfig,
  fetchSensorQuality,
  fetchScalability,
  fetchLimitations,
  fetchFullReport,
  fetchPreprocessingPipeline,
  fetchPipelineExecution,
  fetchWeightsSensitivity,
  fetchForecastMetadata,
  fetchRelatedWork,
} from '../services/transparencyService'
import { getMyFarms } from '../services/farmApi'
import ActionLogicPanel from '../components/forecasting/ActionLogicPanel'

import GlassCard from '../components/common/GlassCard'
import { DataSourceBadge, GlobalDataNotice } from '../components/common/InfoBanner'
import LoadingSpinner from '../components/common/LoadingSpinner'
import ErrorBanner from '../components/common/ErrorBanner'
import TechText from '../components/common/TechText'
import GlossaryTerm from '../components/common/GlossaryTerm'
import ModelEvaluationPanel from '../components/transparency/ModelEvaluationPanel'
import PerformanceScalabilityPanel from '../components/transparency/PerformanceScalabilityPanel'
import PreprocessingPipeline from '../components/transparency/PreprocessingPipeline'
import AgentPipelineVisualizer from '../components/transparency/AgentPipelineVisualizer'
import LimitationsValidationSection from '../components/transparency/LimitationsValidationSection'
import RelatedWorkSection from '../components/transparency/RelatedWorkSection'
import { DATASET_METADATA, GLOBAL_PROVENANCE, METADATA_TABLE_FIELDS, DETAILED_FIELDS } from '../config/datasetMetadata'

export default function ResearchTransparency() {
  const { t } = useLanguage()

  // Data fetching state
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState(null)
  const [modelMetricsData, setModelMetricsData] = useState(null)
  const [arimaData, setArimaData] = useState(null)
  const [pipelineConfig, setPipelineConfig] = useState(null)
  const [sensorQualityData, setSensorQualityData] = useState(null)
  const [scalabilityData, setScalabilityData] = useState(null)
  const [limitationsData, setLimitationsData] = useState(null)
  const [preprocessingData, setPreprocessingData] = useState(null)
  const [pipelineExecutionData, setPipelineExecutionData] = useState(null)
  const [weightsData, setWeightsData] = useState(null)
  const [forecastMetadata, setForecastMetadata] = useState(null)
  const [relatedWorkData, setRelatedWorkData] = useState(null)
  const [pipelineLoading, setPipelineLoading] = useState(false)
  const [pipelineError, setPipelineError] = useState(null)
  const [availableFarms, setAvailableFarms] = useState([])

  // UI state
  const [activeTab, setActiveTab] = useState('overview')
  const tabRefs = useRef([])
  const loadIdRef = useRef(0)
  const pipelineIdRef = useRef(0)
  const [audienceView, setAudienceView] = useState('both') // 'non-technical' | 'technical' | 'both'
  const [selectedSensorNode, setSelectedSensorNode] = useState('orchard_01')
  const [downloadingReport, setDownloadingReport] = useState(false)
  const [exportError, setExportError] = useState(null)
  const [activeConflictScenario, setActiveConflictScenario] = useState('scenario1')
  const [selectedFarmId, setSelectedFarmId] = useState(null)

  const loadData = async () => {
    const loadId = ++loadIdRef.current
    setLoading(true)
    setError(null)
    try {
      const [metrics, arima, pipeline, sensor, scale, limits, preprocessing, weights, forecast, relatedWork, farmsResult] = await Promise.all([
        fetchModelMetrics(),
        fetchArimaValidation(),
        fetchPipelineConfig(),
        fetchSensorQuality(),
        fetchScalability(),
        fetchLimitations(),
        fetchPreprocessingPipeline(),
        fetchWeightsSensitivity(),
        fetchForecastMetadata(),
        fetchRelatedWork(),
        getMyFarms().catch(() => ({ farms: [] })),
      ])
      if (loadId !== loadIdRef.current) return

      const farms = farmsResult?.farms || farmsResult?.data || farmsResult || []
      setAvailableFarms(Array.isArray(farms) ? farms : [])
      setModelMetricsData(metrics)
      setArimaData(arima)
      setPipelineConfig(pipeline)
      setSensorQualityData(sensor)
      setScalabilityData(scale)
      setLimitationsData(limits)
      setPreprocessingData(preprocessing)
      setWeightsData(weights)
      setForecastMetadata(forecast)
      setRelatedWorkData(relatedWork)
    } catch (err) {
      if (loadId !== loadIdRef.current) return
      console.error('Failed to load research transparency data:', err)
      setError(err.message || 'Failed to load research data. Please try again.')
    } finally {
      if (loadId === loadIdRef.current) setLoading(false)
    }
  }

  useEffect(() => {
    loadData()
    return () => {
      loadIdRef.current += 1
      pipelineIdRef.current += 1
    }
  }, [])

  const handleFarmSelect = async (farmId) => {
    const pipelineId = ++pipelineIdRef.current
    setSelectedFarmId(farmId)
    if (!farmId) {
      setPipelineExecutionData(null)
      setPipelineError(null)
      return
    }
    setPipelineLoading(true)
    setPipelineError(null)
    try {
      const data = await fetchPipelineExecution(farmId)
      if (pipelineId === pipelineIdRef.current) setPipelineExecutionData(data)
    } catch (err) {
      if (pipelineId !== pipelineIdRef.current) return
      console.error('Failed to load pipeline execution:', err)
      setPipelineExecutionData(null)
      setPipelineError(err.message || 'Failed to load pipeline execution data.')
    } finally {
      if (pipelineId === pipelineIdRef.current) setPipelineLoading(false)
    }
  }

  const handleExportJson = async () => {
    try {
      setDownloadingReport(true)
      setExportError(null)
      const report = await fetchFullReport()
      const dataStr = 'data:text/json;charset=utf-8,' + encodeURIComponent(JSON.stringify(report, null, 2))
      const downloadAnchor = document.createElement('a')
      downloadAnchor.setAttribute('href', dataStr)
      downloadAnchor.setAttribute('download', `agriorchard-research-audit-${new Date().toISOString().slice(0, 10)}.json`)
      document.body.appendChild(downloadAnchor)
      downloadAnchor.click()
      downloadAnchor.remove()
    } catch (err) {
      console.error('Failed to export audit report:', err)
      setExportError(err.message || 'Failed to export audit report. Please try again.')
    } finally {
      setDownloadingReport(false)
    }
  }

  const SECTIONS = [
    { id: 'overview', icon: '🌐', label: t('research.sections.overview') || 'System Overview' },
    { id: 'provenance', icon: '📚', label: t('research.sections.provenance') || 'Dataset Provenance' },
    { id: 'preprocessing', icon: '🔄', label: t('research.sections.preprocessing') || 'Data Preprocessing & Sensor Quality' },
    { id: 'pipeline', icon: '🤖', label: t('research.sections.pipeline') || 'Five-Agent Pipeline' },
    { id: 'evaluation', icon: '📊', label: t('research.sections.evaluation') || 'Model Evaluation' },
    { id: 'forecasting', icon: '⏱️', label: t('research.sections.forecasting') || 'Forecasting Method' },
    { id: 'conflicts', icon: '⚖️', label: t('research.sections.conflicts') || 'Conflict Resolution' },
    { id: 'weights', icon: '⚖️', label: t('research.sections.weights') || 'Weights & Sensitivity' },
    { id: 'relatedWork', icon: '📚', label: t('research.sections.relatedWork') || 'Related Work & Positioning' },
    { id: 'performance', icon: '⚡', label: t('research.sections.performance') || 'Performance & Scalability' },
    { id: 'limitations', icon: '⚠️', label: t('research.sections.limitations') || 'Limitations & Roadmap' },
  ]

  // Model comparison chart data
  const modelChartData = useMemo(() => {
    if (!modelMetricsData?.evaluation_report?.models) return []
    const rf = modelMetricsData.evaluation_report.models.random_forest || {}
    const xgb = modelMetricsData.evaluation_report.models.xgboost || {}

    return [
      {
        metric: 'Test Accuracy',
        XGBoost: Number(((xgb.accuracy || 0) * 100).toFixed(1)),
        RandomForest: Number(((rf.accuracy || 0) * 100).toFixed(1)),
      },
      {
        metric: 'Macro F1',
        XGBoost: Number(((xgb.f1_macro || 0) * 100).toFixed(1)),
        RandomForest: Number(((rf.f1_macro || 0) * 100).toFixed(1)),
      },
      {
        metric: 'Top-3 Accuracy',
        XGBoost: Number(((xgb.top_3_accuracy || 0) * 100).toFixed(1)),
        RandomForest: Number(((rf.top_3_accuracy || 0) * 100).toFixed(1)),
      },
      {
        metric: 'Top-5 Accuracy',
        XGBoost: Number(((xgb.top_5_accuracy || 0) * 100).toFixed(1)),
        RandomForest: Number(((rf.top_5_accuracy || 0) * 100).toFixed(1)),
      },
      {
        metric: 'CV Mean Acc',
        XGBoost: Number(((xgb.cv_accuracy_mean || 0) * 100).toFixed(1)),
        RandomForest: Number(((rf.cv_accuracy_mean || 0) * 100).toFixed(1)),
      },
    ]
  }, [modelMetricsData])

  // ARIMA sensor performance chart data
  const arimaChartData = useMemo(() => {
    if (!arimaData?.validation_report?.[selectedSensorNode]) return []
    const report = arimaData.validation_report[selectedSensorNode]

    return [
      { sensor: 'Ambient Temp', MAE: Number((report.ambient_temp?.MAE || 0).toFixed(2)), R2: Number((report.ambient_temp?.r_squared || 0).toFixed(2)) },
      { sensor: 'Canopy Temp', MAE: Number((report.canopy_temp?.MAE || 0).toFixed(2)), R2: Number((report.canopy_temp?.r_squared || 0).toFixed(2)) },
      { sensor: 'Soil Moisture', MAE: Number((report.soil_moisture?.MAE || 0).toFixed(2)), R2: Number((report.soil_moisture?.r_squared || 0).toFixed(2)) },
      { sensor: 'Humidity', MAE: Number((report.humidity?.MAE || 0).toFixed(2)), R2: Number((report.humidity?.r_squared || 0).toFixed(2)) },
      { sensor: 'Fruit Brix', MAE: Number((report.fruit_brix?.MAE || 0).toFixed(2)), R2: Number((report.fruit_brix?.r_squared || 0).toFixed(2)) },
      { sensor: 'Leaf SPAD', MAE: Number((report.leaf_chlorophyll?.MAE || 0).toFixed(2)), R2: Number((report.leaf_chlorophyll?.r_squared || 0).toFixed(2)) },
    ]
  }, [arimaData, selectedSensorNode])

  const overviewKpis = useMemo(() => {
    const report = modelMetricsData?.evaluation_report
    const models = report?.models || {}
    const best = models[report?.best_model] || {}
    const cropCount = report?.n_classes

    return [
      {
        label: 'Supported Crops',
        val: cropCount ? `${cropCount} Crops` : 'See evaluation',
        sub: 'Documented crop classes',
        icon: '🌾',
        color: 'text-green-400',
      },
      {
        label: 'Decision Agents',
        val: '5 Agents',
        sub: 'Sequential orchestrator',
        icon: '🤖',
        color: 'text-gold-400',
      },
      {
        label: 'Deployed Crop ML',
        val: best.accuracy ? `${(best.accuracy * 100).toFixed(1)}%` : 'See evaluation',
        sub: best.top_3_accuracy ? `${(best.top_3_accuracy * 100).toFixed(1)}% Top-3 choice` : 'Live evaluation report',
        icon: '🎯',
        color: 'text-emerald-400',
      },
      {
        label: 'IoT Sensor Stream',
        val: '3 Nodes',
        sub: 'Documented demo deployment',
        icon: '📡',
        color: 'text-sky-400',
      },
      {
        label: 'Data Provenance',
        val: modelMetricsData?.data_provenance === 'simulated' ? 'Simulated' : 'See provenance',
        sub: 'No real field data',
        icon: '🟡',
        color: 'text-amber-400',
      },
    ]
  }, [modelMetricsData])

  if (loading) {
    return (
      <div className="flex flex-col items-center justify-center min-h-[60vh] p-6 space-y-4">
        <LoadingSpinner message="Loading Research Transparency Audit..." size="lg" />
        <p className="text-xs text-muted/60 font-mono">Querying ML evaluation logs and InfluxDB telemetry reports...</p>
      </div>
    )
  }

  if (error && !modelMetricsData) {
    return (
      <div className="max-w-4xl mx-auto p-6 space-y-4">
        <ErrorBanner message={error} onRetry={loadData} />
      </div>
    )
  }

  const handleTabKeyDown = (event, index) => {
    const lastIndex = SECTIONS.length - 1
    let nextIndex = null
    if (event.key === 'ArrowRight') nextIndex = index === lastIndex ? 0 : index + 1
    else if (event.key === 'ArrowLeft') nextIndex = index === 0 ? lastIndex : index - 1
    else if (event.key === 'Home') nextIndex = 0
    else if (event.key === 'End') nextIndex = lastIndex
    if (nextIndex === null) return
    event.preventDefault()
    setActiveTab(SECTIONS[nextIndex].id)
    const el = tabRefs.current[nextIndex]
    if (el) el.focus()
  }

  return (
    <div className="space-y-6 max-w-7xl mx-auto pb-16">
      {/* Header Banner */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 border-b border-white/5 pb-4">
        <div>
          <div className="flex items-center gap-2.5">
            <span className="w-10 h-10 rounded-xl bg-gold-500/20 text-gold-400 flex items-center justify-center text-xl border border-gold-500/30">
              🔬
            </span>
            <div>
              <h1 className="text-2xl font-extrabold text-primary tracking-tight">
                {t('research.title') || 'Research Transparency'}
              </h1>
              <p className="text-xs text-muted/80">
                {t('research.subtitle') || 'Complete architectural, algorithmic, dataset provenance, and validation audit of the AgriOrchard platform'}
              </p>
            </div>
          </div>
        </div>

        {/* Global Action & Audience Toggle */}
        <div className="flex flex-wrap items-center gap-2">
          {/* Audience Filter */}
          <div className="flex items-center bg-white/5 p-1 rounded-xl border border-white/10 text-xs">
            <span className="text-[10px] uppercase font-bold text-muted/60 px-2">Perspective:</span>
            {[
              { id: 'both', label: 'All' },
              { id: 'non-technical', label: 'Farmer / Practical' },
              { id: 'technical', label: 'Technical / Audit' },
            ].map((view) => (
              <button
                key={view.id}
                type="button"
                onClick={() => setAudienceView(view.id)}
                className={`px-2.5 py-1 rounded-lg font-medium transition-all ${
                  audienceView === view.id
                    ? 'bg-green-700/40 text-green-300 shadow-sm border border-green-500/30'
                    : 'text-muted/70 hover:text-primary hover:bg-white/5'
                }`}
                aria-pressed={audienceView === view.id}
              >
                {view.label}
              </button>
            ))}
          </div>

          <button
            type="button"
            onClick={handleExportJson}
            disabled={downloadingReport}
            className="flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-semibold bg-white/10 hover:bg-white/15 text-primary border border-white/10 transition-colors focus:outline-none focus-visible:ring-2 focus-visible:ring-gold-400"
            title="Download complete transparency audit as JSON"
          >
            <span>📥</span>
            <span>{downloadingReport ? 'Exporting...' : 'Export Audit JSON'}</span>
          </button>
        </div>
      </div>

      {/* Global Data Notice */}
      <GlobalDataNotice />

      {exportError && (
        <ErrorBanner message={exportError} onRetry={handleExportJson} />
      )}

      {/* Section Navigation Tabs */}
      <div className="flex overflow-x-auto pb-1 gap-1.5 border-b border-white/5 scrollbar-thin" role="tablist" aria-label="Research sections" aria-orientation="horizontal">
        {SECTIONS.map((section, index) => {
          const isActive = activeTab === section.id
          return (
            <button
              key={section.id}
              type="button"
              role="tab"
              aria-selected={isActive}
              aria-controls={`section-${section.id}`}
              id={`tab-${section.id}`}
              tabIndex={isActive ? 0 : -1}
              ref={(el) => { tabRefs.current[index] = el }}
              onKeyDown={(event) => handleTabKeyDown(event, index)}
              onClick={() => setActiveTab(section.id)}
              className={`flex items-center gap-2 px-3 py-2 rounded-xl text-xs font-semibold whitespace-nowrap transition-all duration-200 ${
                isActive
                  ? 'bg-green-700/40 text-green-300 border border-green-500/30 shadow-sm'
                  : 'text-muted/70 hover:text-primary hover:bg-white/5 border border-transparent'
              }`}
            >
              <span aria-hidden="true">{section.icon}</span>
              <span>{section.label}</span>
            </button>
          )
        })}
      </div>

      {/* ========================================================================= */}
      {/* 1. SYSTEM OVERVIEW SECTION */}
      {/* ========================================================================= */}
      {activeTab === 'overview' && (
        <motion.div
          key="overview"
          initial={{ opacity: 0, y: 10 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.2 }}
          className="space-y-6"
          id="section-overview"
          role="tabpanel"
          aria-labelledby="tab-overview"
        >
          {/* Key Facts KPI Grid */}
          <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-3">
            {overviewKpis.map((kpi, idx) => (
              <GlassCard key={idx} className="p-3.5 space-y-1">
                <div className="flex items-center justify-between text-muted/60 text-xs">
                  <span>{kpi.label}</span>
                  <span className="text-base" aria-hidden="true">{kpi.icon}</span>
                </div>
                <div className={`text-xl font-bold font-mono ${kpi.color}`}>{kpi.val}</div>
                <div className="text-[10px] text-muted/60 truncate">{kpi.sub}</div>
              </GlassCard>
            ))}
          </div>

          {/* Dual Explanations: Farmer vs Technical */}
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            {(audienceView === 'non-technical' || audienceView === 'both') && (
              <GlassCard variant="green" className="p-5 space-y-3">
                <div className="flex items-center gap-2">
                  <span className="text-xl">👨‍🌾</span>
                  <h3 className="font-bold text-green-300 text-base">Farmer & Extension Officer Overview</h3>
                </div>
                <p className="text-xs text-primary/90 leading-relaxed">
                  AgriOrchard is an intelligent orchard copilot designed to help fruit growers pick the most profitable, resilient crops for their specific land.
                </p>
                <div className="space-y-2 text-xs text-primary/80">
                  <div className="flex items-start gap-2">
                    <span className="text-green-400 font-bold">1.</span>
                    <span><strong>Tailored to your soil:</strong> You input your soil pH, soil texture (loamy, clay, red), and water availability, and the system eliminates crops that will fail in your ground.</span>
                  </div>
                  <div className="flex items-start gap-2">
                    <span className="text-green-400 font-bold">2.</span>
                    <span><strong>Transparent reasons:</strong> Every crop recommendation includes an plain-language reason why it was selected (e.g. &ldquo;Favorable soil pH and high market demand in Tamil Nadu&rdquo;).</span>
                  </div>
                  <div className="flex items-start gap-2">
                    <span className="text-green-400 font-bold">3.</span>
                    <span><strong>Yield and disease warning:</strong> Shows estimated harvest tons per acre and alerts you to fungal risks before planting.</span>
                  </div>
                </div>
                <div className="p-2.5 rounded-xl bg-black/20 text-[11px] text-amber-300 border border-amber-500/20">
                  ⚠️ <em>Note for Growers:</em> All current yield estimates and weather patterns are calculated using scientific simulation models. Before investing in commercial orchard planting, always consult your local Krishi Vigyan Kendra (KVK).
                </div>
              </GlassCard>
            )}

            {(audienceView === 'technical' || audienceView === 'both') && (
              <GlassCard variant="sky" className="p-5 space-y-3">
                <div className="flex items-center gap-2">
                  <span className="text-xl">💻</span>
                  <h3 className="font-bold text-sky-300 text-base">Technical Architecture & Engineering Specification</h3>
                </div>
                <p className="text-xs text-primary/90 leading-relaxed">
                  <TechText text="AgriOrchard is built as a microservices-inspired multi-agent orchestrator integrating edge IoT telemetry with gradient-boosted decision trees and time-series forecasting." />
                </p>
                <div className="space-y-2 text-xs font-mono text-muted/90 bg-black/30 p-3 rounded-xl border border-white/5">
                  <p className="text-sky-300 font-semibold">[Telemetry Dataflow]</p>
                  <p>
                    <TechText text="IoT Nodes (orchard_01..03) → MQTT Topic (orchard/{node}/data) → Mosquitto (1883) → Ingestion Bridge → InfluxDB (orchard_sensors bucket)" />
                  </p>
                  <p className="text-gold-300 font-semibold mt-2">[Inference Dataflow]</p>
                  <p>Farm Profile API &rarr; Location Agent &rarr; Crop Suitability Agent (XGBoost) &rarr; Yield Agent (Ridge) &rarr; Disease Agent (GBM) &rarr; Recommendation Agent &rarr; React Client</p>
                </div>
                <div className="flex flex-wrap gap-2 text-[10px]">
                  <span className="px-2 py-0.5 rounded bg-white/5 text-muted/80">FastAPI Async Core</span>
                  <span className="px-2 py-0.5 rounded bg-white/5 text-muted/80">scikit-learn & XGBoost</span>
                  <span className="px-2 py-0.5 rounded bg-white/5 text-muted/80"><TechText text="statsmodels ARIMA" /></span>
                  <span className="px-2 py-0.5 rounded bg-white/5 text-muted/80">InfluxDB Flux</span>
                  <span className="px-2 py-0.5 rounded bg-white/5 text-muted/80">React 18 + Vite</span>
                </div>
              </GlassCard>
            )}
          </div>
        </motion.div>
      )}

      {/* ========================================================================= */}
      {/* 2. DATASET PROVENANCE SECTION */}
      {/* ========================================================================= */}
      {activeTab === 'provenance' && (
        <motion.div
          key="provenance"
          initial={{ opacity: 0, y: 10 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.2 }}
          className="space-y-6"
          id="section-provenance"
          role="tabpanel"
          aria-labelledby="tab-provenance"
        >
          {/* Simulation Notice Banner */}
          <div className="p-4 rounded-xl border-2 border-amber-500/40 bg-amber-950/30 glass-card-gold" role="alert">
            <div className="flex items-start gap-3">
              <span className="text-2xl flex-shrink-0" aria-hidden="true">⚠️</span>
              <div>
                <h3 className="font-bold text-amber-300 text-sm">Simulation Notice</h3>
                <p className="text-xs text-primary/80 mt-1">
                  {GLOBAL_PROVENANCE.simulationNotice}
                </p>
              </div>
            </div>
          </div>

          {/* Provenance Disclosure */}
          <div className="p-4 rounded-xl glass-card-gold space-y-2 border-gold-500/20">
            <h3 className="font-bold text-sm text-gold-400 flex items-center gap-2">
              <span>📋</span>
              <span>Rigorous Data Provenance Disclosure</span>
            </h3>
            <p className="text-xs text-primary/80 leading-relaxed">
              In accordance with ethical AI standards in precision agriculture, we explicitly disclose that <strong>all primary datasets currently loaded in this release are synthetic or literature-derived</strong>. They were modeled using genuine agronomic parameter ranges from ICAR (Indian Council of Agricultural Research) and agricultural universities, but have not yet undergone in-situ field sensor capture.
            </p>
          </div>

          {/* Summary Overview Cards */}
          <GlassCard className="p-5 space-y-4">
            <div className="flex items-center justify-between">
              <div>
                <h3 className="font-bold text-primary text-base">Dataset Portfolio Summary</h3>
                <p className="text-xs text-muted/70">Overview of all 10 registered data sources across the platform</p>
              </div>
              <span className="px-2.5 py-1 text-xs font-bold rounded-full bg-amber-500/20 text-amber-300 border border-amber-500/30">
                100% Simulated
              </span>
            </div>
            <div className="overflow-x-auto">
              <table className="w-full min-w-[720px] text-xs text-left border-collapse" aria-label="Dataset Portfolio Summary">
                <thead>
                  <tr className="border-b border-white/10 bg-white/5 text-muted/70 font-semibold uppercase tracking-wider text-[11px]">
                    <th scope="col" className="px-3 py-2.5">{t('research.provenance.table.dataset') || 'Dataset'}</th>
                    <th scope="col" className="px-3 py-2.5">{t('research.provenance.table.type') || 'Type'}</th>
                    <th scope="col" className="px-3 py-2.5">{t('research.provenance.table.records') || 'Records'}</th>
                    <th scope="col" className="px-3 py-2.5">{t('research.provenance.table.crops') || 'Crops'}</th>
                    <th scope="col" className="px-3 py-2.5">{t('research.provenance.table.source') || 'Source'}</th>
                    <th scope="col" className="px-3 py-2.5">{t('research.provenance.table.status') || 'Status'}</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-white/5 text-primary/90">
                  {GLOBAL_PROVENANCE.datasetsSummary.map((ds, idx) => (
                    <tr key={ds.id} className="hover:bg-white/[0.02]">
                      <td className="px-3 py-2.5 font-medium">
                        {DATASET_METADATA[ds.id]?.name || ds.id}
                      </td>
                      <td className="px-3 py-2.5">
                        <DataSourceBadge type={ds.type} size="xs" />
                      </td>
                      <td className="px-3 py-2.5 font-mono text-primary text-right">
                        {typeof ds.records === 'number' ? ds.records.toLocaleString() : ds.records}
                      </td>
                      <td className="px-3 py-2.5 font-mono text-primary text-right">
                        {ds.crops > 0 ? ds.crops : 'N/A'}
                      </td>
                      <td className="px-3 py-2.5 text-muted/70 max-w-[200px] truncate" title={DATASET_METADATA[ds.id]?.source || ''}>
                        {DATASET_METADATA[ds.id]?.source || '—'}
                      </td>
                      <td className="px-3 py-2.5">
                        <span className={`px-2 py-0.5 rounded-full text-[10px] font-mono ${
                          ds.type === 'simulated' || ds.type.includes('simulated') ? 'bg-amber-500/20 text-amber-300 border border-amber-500/30' :
                          ds.type === 'rule-based (expert)' ? 'bg-emerald-500/20 text-emerald-300 border border-emerald-500/30' :
                          ds.type === 'unavailable' ? 'bg-rose-500/20 text-rose-300 border border-rose-500/30' :
                          'bg-sky-500/20 text-sky-300 border border-sky-500/30'
                        }`}>
                          {ds.type}
                        </span>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </GlassCard>

          {/* Detailed Metadata Table for Primary Dataset (Crop Recommendation) */}
          <GlassCard className="p-5 space-y-4">
            <div className="flex items-center justify-between border-b border-white/5 pb-3">
              <div>
                <h3 className="font-bold text-primary text-base">Detailed Metadata: {DATASET_METADATA.cropRecommendation.name}</h3>
                <p className="text-xs text-muted/70">Complete provenance metadata for the primary ML training dataset (1,995 samples, 57 crops)</p>
              </div>
              <DataSourceBadge type="simulated" size="sm" />
            </div>

            {/* Reusable Metadata Table */}
            <div className="overflow-x-auto rounded-xl border border-white/5">
              <table className="w-full min-w-[480px] text-xs text-left border-collapse" role="table" aria-label="Detailed Dataset Metadata">
                <thead>
                  <tr className="border-b border-white/10 bg-white/5 text-muted/70 font-semibold uppercase tracking-wider text-[11px]">
                    <th scope="col" className="px-3 py-2.5 w-1/4">{t('research.provenance.metaTable.property') || 'Property'}</th>
                    <th scope="col" className="px-3 py-2.5">{t('research.provenance.metaTable.value') || 'Value'}</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-white/5">
                  {METADATA_TABLE_FIELDS.map((field) => {
                    const data = DATASET_METADATA.cropRecommendation;
                    const value = field.format ? field.format(data) : data[field.key];
                    return (
                      <tr key={field.key} className="hover:bg-white/[0.02]">
                        <td className="px-3 py-2.5 font-medium text-gold-300 font-mono">{field.label}</td>
                        <td className="px-3 py-2.5 text-primary/90 max-w-[500px] truncate" title={String(value)}>
                          {value}
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          </GlassCard>

          {/* Expandable Detailed View for All Datasets */}
          <GlassCard className="p-5 space-y-4">
            <div className="flex items-center justify-between border-b border-white/5 pb-3">
              <div>
                <h3 className="font-bold text-primary text-base">Full Provenance Details (All Datasets)</h3>
                <p className="text-xs text-muted/70">Expand each dataset to view all 14 metadata fields</p>
              </div>
            </div>
            <div className="space-y-3">
              {Object.entries(DATASET_METADATA).map(([key, dataset]) => (
                <ProvenanceDetailCard key={key} dataset={dataset} detailedFields={DETAILED_FIELDS} t={t} />
              ))}
            </div>
          </GlassCard>

          {/* Limitation Statement */}
          <div className="p-3.5 rounded-xl bg-rose-950/20 border border-rose-500/20" role="note">
            <p className="text-xs text-rose-300 font-medium">⚠ Limitation</p>
            <p className="text-xs text-primary/80 mt-1">
              {GLOBAL_PROVENANCE.limitationStatement}
            </p>
          </div>

        </motion.div>
      )}

      {/* ========================================================================= */}
      {/* 3. DATA PREPROCESSING & SENSOR QUALITY SECTION */}
      {/* ========================================================================= */}
      {activeTab === 'preprocessing' && (
        <motion.div
          key="preprocessing"
          initial={{ opacity: 0, y: 10 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.2 }}
          className="space-y-6"
          id="section-preprocessing"
          role="tabpanel"
          aria-labelledby="tab-preprocessing"
        >
          <PreprocessingPipeline data={preprocessingData} />
        </motion.div>
      )}

      {/* ========================================================================= */}
      {/* 4. FIVE-AGENT DECISION PIPELINE SECTION */}
      {/* ========================================================================= */}
      {activeTab === 'pipeline' && (
        <motion.div
          key="pipeline"
          initial={{ opacity: 0, y: 10 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.2 }}
          className="space-y-6"
          id="section-pipeline"
          role="tabpanel"
          aria-labelledby="tab-pipeline"
        >
          <AgentPipelineVisualizer
            data={pipelineExecutionData}
            error={pipelineError}
            loading={pipelineLoading}
            farmId={selectedFarmId}
            onFarmSelect={handleFarmSelect}
            availableFarms={availableFarms}
          />

          {/* Orchestrator Pattern Explanation */}
          <GlassCard variant="bright" className="p-5 space-y-3">
            <h4 className="font-bold text-primary text-sm flex items-center gap-2">
              <span>🛡️</span>
              <span>Sequential Orchestration & Fault Tolerance</span>
            </h4>
            <p className="text-xs text-primary/80 leading-relaxed">
              The orchestrator executes agents sequentially to ensure causal data dependencies: Location enrichment must succeed before crop suitability scoring; suitability scores feed yield and disease risk estimators; and the final recommendation agent compiles natural language explanations with key reasons. If any downstream ML model encounters unexpected feature anomalies, the system automatically falls back to deterministic agronomic literature rules without throwing fatal server exceptions.
            </p>
          </GlassCard>
        </motion.div>
      )}

{/* ========================================================================= */}
      {/* 5. MODEL EVALUATION SECTION */}
      {/* ========================================================================= */}
      {activeTab === 'evaluation' && (
        <motion.div
          key="evaluation"
          initial={{ opacity: 0, y: 10 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.2 }}
          className="space-y-6"
          id="section-evaluation"
          role="tabpanel"
          aria-labelledby="tab-evaluation"
        >
          <ModelEvaluationPanel data={modelMetricsData} t={t} />
        </motion.div>
      )}

      {/* ========================================================================= */}
      {/* 6. FORECASTING METHOD SECTION */}
      {/* ========================================================================= */}
      {activeTab === 'forecasting' && (
        <motion.div
          key="forecasting"
          initial={{ opacity: 0, y: 10 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.2 }}
          className="space-y-6"
          id="section-forecasting"
          role="tabpanel"
          aria-labelledby="tab-forecasting"
        >
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 mb-4">
            <div>
              <h3 className="font-bold text-primary text-base"><TechText text={t('research.forecasting.title') || 'ARIMA Forecasting Details'} /></h3>
              <p className="text-xs text-muted/70">{t('research.forecasting.subtitle') || 'Model configuration, sensor specifications, validation metrics, and forecast outputs'}</p>
            </div>
            <div className="flex items-center gap-2">
              <span className="text-xs text-muted/60">{t('research.pipeline.visualizer.selectFarm') || 'Node:'}</span>
              <select
                value={selectedSensorNode}
                onChange={(e) => setSelectedSensorNode(e.target.value)}
                className="input-field text-xs py-1 px-2.5 w-auto"
              >
                <option value="orchard_01">{t('research.pipeline.visualizer.controls.selectFarm') || 'Node 01 (Mango - Tamil Nadu)'}</option>
                <option value="orchard_02">{t('research.pipeline.visualizer.controls.selectFarm') || 'Node 02 (Banana - Tamil Nadu)'}</option>
                <option value="orchard_03">{t('research.pipeline.visualizer.controls.selectFarm') || 'Node 03 (Pomegranate - TN)'}</option>
              </select>
            </div>
          </div>

          <ForecastingPanel
            data={forecastMetadata}
            t={t}
            selectedNode={selectedSensorNode}
            arimaValidationData={arimaData}
          />

          {/* Action Logic Panel */}
          <div className="mt-6">
            <ActionLogicPanel
              cropId={{ orchard_01: 'mango', orchard_02: 'banana', orchard_03: 'pomegranate' }[selectedSensorNode] || 'mango'}
              nodeId={selectedSensorNode}
              forecastData={forecastMetadata}
            />
          </div>
        </motion.div>
      )}

      {/* ========================================================================= */}
      {/* 7. DECISION CONFLICT RESOLUTION SECTION */}
      {/* ========================================================================= */}
      {activeTab === 'conflicts' && (
        <motion.div
          key="conflicts"
          initial={{ opacity: 0, y: 10 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.2 }}
          className="space-y-6"
          id="section-conflicts"
          role="tabpanel"
          aria-labelledby="tab-conflicts"
        >
          <GlassCard className="p-5 space-y-4">
            <div className="flex items-center justify-between border-b border-white/5 pb-3">
              <div>
                <h3 className="font-bold text-primary text-base">Multi-Agent Conflict Resolution Framework</h3>
                <p className="text-xs text-muted/70">Mathematical blending, gating constraints, and tie-breaking priorities</p>
              </div>
              <span className="px-2 py-0.5 rounded-full text-xs font-mono bg-white/5 text-gold-400 border border-gold-500/30">
                Rule &times; ML Hybrid
              </span>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-4 text-xs">
              <div className="p-4 rounded-xl bg-white/[0.02] border border-white/5 space-y-2">
                <span className="font-bold text-gold-400 text-sm">1. ML Posterior vs Agronomic Rules</span>
                <p className="text-primary/80 leading-relaxed">
                  To prevent machine learning models from hallucinating unviable crops based on statistical quirks, ML crop probability is blended with deterministic rules at a 40% ML / 60% Rule split.
                </p>
                <div className="p-2 rounded bg-black/30 font-mono text-[11px] text-muted/90">
                  Overall_Score = round(Rule_Score &times; 0.60 + ML_Probability &times; 0.40)
                </div>
              </div>

              <div className="p-4 rounded-xl bg-white/[0.02] border border-white/5 space-y-2">
                <span className="font-bold text-green-400 text-sm">2. Historical Dataset Prior Blending</span>
                <p className="text-primary/80 leading-relaxed">
                  When regional historical farm telemetry exists for the farmer&apos;s state, prior recommendation records are blended into the suitability score at 30% weight:
                </p>
                <div className="p-2 rounded bg-black/30 font-mono text-[11px] text-muted/90">
                  Overall_Score = round(Base_Score &times; 0.70 + Prior_Score &times; 0.30)
                </div>
              </div>

              <div className="p-4 rounded-xl bg-white/[0.02] border border-white/5 space-y-2">
                <span className="font-bold text-sky-400 text-sm">3. Hard Seasonal Multiplier</span>
                <p className="text-primary/80 leading-relaxed">
                  If the user specifies an active season (e.g. Winter or Rainy Season), crops with discordant cultivation requirements receive an explicit 0.30 penalty multiplier.
                </p>
                <div className="p-2 rounded bg-black/30 font-mono text-[11px] text-muted/90">
                  Season_Matched: 1.0 &times; Score | Season_Mismatched: 0.3 &times; Score
                </div>
              </div>

              <div className="p-4 rounded-xl bg-white/[0.02] border border-white/5 space-y-2">
                <span className="font-bold text-terracotta-400 text-sm">4. Tie-Breaking & Pruning Hierarchy</span>
                <p className="text-primary/80 leading-relaxed">
                  Any crop with an overall suitability score under 5% is strictly eliminated. Ties between candidate crops are broken by:
                </p>
                <div className="p-2 rounded bg-black/30 font-mono text-[11px] text-muted/90">
                  Rank 1: Suitability % &rarr; Rank 2: Net Margin (₹/acre) &rarr; Rank 3: Lowest Pathogen Hazard
                </div>
              </div>
            </div>

            {/* Interactive Conflict Scenario Walkthrough */}
            <div className="border border-white/10 rounded-xl p-4 bg-white/[0.02] space-y-3">
              <h4 className="font-bold text-primary text-sm flex items-center gap-2">
                <span>🧪</span>
                <span>Interactive Conflict Resolution Scenarios</span>
              </h4>
              <div className="flex flex-wrap gap-2">
                {[
                  { id: 'scenario1', title: 'Scenario A: High Yield vs Extreme Disease Risk' },
                  { id: 'scenario2', title: 'Scenario B: Ideal Soil vs Off-Season Climate' },
                  { id: 'scenario3', title: 'Scenario C: ML Model Conflict with Regional Rules' },
                ].map((sc) => (
                  <button
                    key={sc.id}
                    type="button"
                    onClick={() => setActiveConflictScenario(sc.id)}
                    className={`px-3 py-1.5 rounded-lg text-xs font-medium transition-all ${
                      activeConflictScenario === sc.id
                        ? 'bg-gold-500/20 text-gold-300 border border-gold-500/40'
                        : 'text-muted/70 hover:text-primary hover:bg-white/5 border border-white/5'
                    }`}
                  >
                    {sc.title}
                  </button>
                ))}
              </div>

              <div className="p-3.5 rounded-xl bg-black/30 border border-white/5 text-xs space-y-2">
                {activeConflictScenario === 'scenario1' && (
                  <>
                    <p className="text-primary font-semibold">Banana in High-Humidity Warm Climate:</p>
                    <p className="text-muted/80">Yield agent predicts high harvest (18 t/acre, ₹2.1L revenue), but disease agent flags high risk of Panama Disease and Sigatoka Leaf Spot (risk index: 82/100).</p>
                    <p className="text-gold-300 font-medium">Orchestrator Resolution: Suitability is preserved, but rank is penalized below moderate-yield crops with low disease risk. Advisory generates mandatory pre-planting copper fungicide protocol in explanation text.</p>
                  </>
                )}
                {activeConflictScenario === 'scenario2' && (
                  <>
                    <p className="text-primary font-semibold">Watermelon planted during Winter in Tamil Nadu:</p>
                    <p className="text-muted/80">Soil pH (6.5) and sandy loam texture give 95% soil suitability, but temperature is sub-optimal and season is out of phase with peak fruit set.</p>
                    <p className="text-gold-300 font-medium">Orchestrator Resolution: Seasonal multiplier (0.3x) is applied, dropping overall score from 88% to 26%, demoting it to rank 14 and recommending cold-tolerant alternatives.</p>
                  </>
                )}
                {activeConflictScenario === 'scenario3' && (
                  <>
                    <p className="text-primary font-semibold">XGBoost predicts Apple in coastal Plains:</p>
                    <p className="text-muted/80">Statistical noise in synthetic input leads XGBoost to assign 12% probability to Apple in a tropical zone.</p>
                    <p className="text-gold-300 font-medium">Orchestrator Resolution: Thermal chilling hour rules strictly override model probability (chilling hour requirement unmet &rarr; rule score = 0%). Blended score falls below 5% and crop is completely pruned from farmer view.</p>
                  </>
                )}
              </div>
            </div>
          </GlassCard>
        </motion.div>
      )}

      {/* ========================================================================= */}
      {/* 8. WEIGHTS & SENSITIVITY SECTION */}
      {/* ========================================================================= */}
      {activeTab === 'weights' && (
        <motion.div
          key="weights"
          initial={{ opacity: 0, y: 10 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.2 }}
          className="space-y-6"
          id="section-weights"
          role="tabpanel"
          aria-labelledby="tab-weights"
        >
          <WeightsSensitivityPanel data={weightsData} t={t} />
        </motion.div>
      )}

      {/* ========================================================================= */}
      {/* 9. RELATED WORK & RESEARCH POSITIONING SECTION */}
      {/* ========================================================================= */}
      {activeTab === 'relatedWork' && (
        <motion.div
          key="relatedWork"
          initial={{ opacity: 0, y: 10 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.2 }}
          className="space-y-6"
          id="section-related-work"
          role="tabpanel"
          aria-labelledby="tab-related-work"
        >
          <RelatedWorkSection data={relatedWorkData} />
        </motion.div>
      )}

      {/* ========================================================================= */}
      {/* 10. PERFORMANCE & SCALABILITY SECTION */}
      {/* ========================================================================= */}
      {activeTab === 'performance' && (
        <motion.div
          key="performance"
          initial={{ opacity: 0, y: 10 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.2 }}
          className="space-y-6"
          id="section-performance"
          role="tabpanel"
          aria-labelledby="tab-performance"
        >
          <PerformanceScalabilityPanel data={scalabilityData} t={t} />
        </motion.div>
      )}

      {/* ========================================================================= */}
      {/* 12. LIMITATIONS AND FUTURE FIELD VALIDATION SECTION */}
      {/* ========================================================================= */}
      {activeTab === 'limitations' && (
        <motion.div
          key="limitations"
          initial={{ opacity: 0, y: 10 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.2 }}
          className="space-y-6"
          id="section-limitations"
          role="tabpanel"
          aria-labelledby="tab-limitations"
        >
          <LimitationsValidationSection data={limitationsData} />
        </motion.div>
      )}

      {/* Provenance Detail Card Component */}
      <motion.div
        key="provenance-detail-component"
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        className="hidden"
      >
        {null}
      </motion.div>
    </div>
  )
}
function ForecastingPanel({ data, t, selectedNode, arimaValidationData }) {
  if (!data) {
    return (
      <div className="flex flex-col items-center justify-center min-h-[40vh] p-6 space-y-4">
        <LoadingSpinner message={t('research.forecasting.forecast.loading')} size="lg" />
      </div>
    )
  }

  const config = data.arima_config || {}
  const sensors = data.sensors || []
  const horizonHours = data.forecast_horizon_hours || 168
  const horizonDays = data.forecast_horizon_days || 7
  const confidenceLevel = data.confidence_level || 0.95
  const trainingWindow = data.training_window_days || 30
  const trainTestSplit = data.train_test_split || 0.8
  const lastUpdated = data.last_updated
  const status = data.forecast_status || 'operational'
  const implNotes = data.implementation_notes || {}
  const futureImprovements = data.future_improvements || []
  const notes = data.notes || {}

  // Build validation metrics for selected node
  const validationReport = arimaValidationData?.validation_report || {}
  const nodeMetrics = validationReport[selectedNode] || {}

  const formatPercent = (val) => `${(val * 100).toFixed(0)}%`
  const formatNumber = (val, decimals = 2) => val.toFixed(decimals)

  // Determine order selection text
  const isFixedOrder = config.order_selection === 'fixed'
  const orderSelectionText = isFixedOrder
    ? t('research.forecasting.arimaConfig.fixedOrderDescription')
    : t('research.forecasting.arimaConfig.dynamicOrderDescription')

  // Check if canopy_temp MAE is high (around 3.71)
  const canopyTempMae = nodeMetrics.canopy_temp?.MAE
  const showSoilTempNote = canopyTempMae && canopyTempMae > 3.5

  return (
    <div className="space-y-6">
      {/* ARIMA Configuration */}
      <GlassCard className="p-5 space-y-4">
        <div className="flex items-center justify-between border-b border-white/5 pb-3">
          <div>
            <h3 className="font-bold text-primary text-base">{t('research.forecasting.arimaConfig.title')}</h3>
            <p className="text-xs text-muted/70">{t('research.forecasting.arimaConfig.subtitle') || 'Model configuration and order selection'}</p>
          </div>
          <DataSourceBadge type={data.data_provenance || 'simulated'} size="sm" />
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-4 text-sm">
          <div className="p-3 rounded-xl bg-white/[0.02] border border-white/5 space-y-2">
            <div className="flex justify-between">
              <span className="text-muted/70">{t('research.forecasting.arimaConfig.defaultOrder')}</span>
              <span className="font-mono font-bold text-primary">
                ({config.default_order?.join(', ') || '2, 1, 2'})
              </span>
            </div>
            <div className="flex justify-between">
              <span className="text-muted/70">{t('research.forecasting.arimaConfig.orderSelection')}</span>
              <span className="font-mono text-gold-400 capitalize">{config.order_selection || 'fixed'}</span>
            </div>
            <div className="flex justify-between">
              <span className="text-muted/70">{t('research.forecasting.arimaConfig.stationarityCheck')}</span>
              <span className="font-mono text-amber-400">{config.stationarity_check || 'adf_unused'}</span>
            </div>
            <div className="flex justify-between">
              <span className="text-muted/70">{t('research.forecasting.arimaConfig.criteria')}</span>
              <span className="font-mono text-sky-400 uppercase">{config.criteria || 'aic'}</span>
            </div>
          </div>

          <div className="p-3 rounded-xl bg-white/[0.02] border border-white/5 space-y-2">
            <div className="flex justify-between">
              <span className="text-muted/70">{t('research.forecasting.arimaConfig.pRange')}</span>
              <span className="font-mono">{config.search_space?.p ? `[${config.search_space.p.join(', ')}]` : '[0, 3]'}</span>
            </div>
            <div className="flex justify-between">
              <span className="text-muted/70">{t('research.forecasting.arimaConfig.dRange')}</span>
              <span className="font-mono">{config.search_space?.d ? `[${config.search_space.d.join(', ')}]` : '[0, 2]'}</span>
            </div>
            <div className="flex justify-between">
              <span className="text-muted/70">{t('research.forecasting.arimaConfig.qRange')}</span>
              <span className="font-mono">{config.search_space?.q ? `[${config.search_space.q.join(', ')}]` : '[0, 3]'}</span>
            </div>
            <p className="text-xs text-muted/60 italic">{orderSelectionText}</p>
          </div>
        </div>

        <p className="text-xs text-muted/60">{implNotes.fixed_order || t('research.forecasting.notes.fixedOrderNote')}</p>
        <p className="text-xs text-muted/60">{implNotes.stationarity || t('research.forecasting.arimaConfig.stationarityUnused')}</p>
      </GlassCard>

      {/* Sensor Variables */}
      <GlassCard className="p-5 space-y-4">
        <div className="flex items-center justify-between border-b border-white/5 pb-3">
          <div>
            <h3 className="font-bold text-primary text-base">{t('research.forecasting.sensors.title')}</h3>
            <p className="text-xs text-muted/70">{t('research.forecasting.sensors.subtitle')}</p>
          </div>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full min-w-[640px] text-xs border-collapse" role="table" aria-label={t('research.forecasting.sensors.title')}>
            <thead>
              <tr className="border-b border-white/10 text-muted/60 font-semibold uppercase tracking-wider text-left">
                <th scope="col" className="px-3 py-2.5">{t('research.forecasting.sensors.variable')}</th>
                <th scope="col" className="px-3 py-2.5">{t('research.forecasting.sensors.displayName')}</th>
                <th scope="col" className="px-3 py-2.5 text-center">{t('research.forecasting.sensors.unit')}</th>
                <th scope="col" className="px-3 py-2.5">{t('research.forecasting.sensors.type')}</th>
                <th scope="col" className="px-3 py-2.5">{t('research.forecasting.sensors.description')}</th>
              </tr>
            </thead>
            <tbody>
              {sensors.map((sensor, idx) => (
                <tr key={idx} className={`border-b border-white/5 ${idx % 2 === 0 ? 'bg-white/[0.01]' : ''}`}>
                  <td className="px-3 py-2.5 font-mono text-primary">{sensor.name}</td>
                  <td className="px-3 py-2.5 font-medium">{sensor.display_name || sensor.name}</td>
                  <td className="px-3 py-2.5 text-center font-mono">{sensor.unit}</td>
                  <td className="px-3 py-2.5">
                    <span className={`px-1.5 py-0.5 rounded text-[10px] font-mono ${
                      sensor.type === 'continuous' ? 'bg-green-500/20 text-green-400' :
                      sensor.type === 'step_function' ? 'bg-amber-500/20 text-amber-400' :
                      sensor.type === 'volatile' ? 'bg-rose-500/20 text-rose-400' :
                      sensor.type === 'diurnal' ? 'bg-sky-500/20 text-sky-400' :
                      sensor.type === 'monotonic' ? 'bg-emerald-500/20 text-emerald-400' :
                      'bg-purple-500/20 text-purple-400'
                    }`}>
                      {t(`research.forecasting.sensors.${sensor.type}`) || sensor.type}
                    </span>
                  </td>
                  <td className="px-3 py-2.5 text-muted/70">{sensor.description}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </GlassCard>

      {/* Validation Metrics for Selected Node */}
      <GlassCard className="p-5 space-y-4">
        <div className="flex items-center justify-between border-b border-white/5 pb-3">
          <div>
            <h3 className="font-bold text-primary text-base">{t('research.forecasting.metrics.title')}</h3>
            <p className="text-xs text-muted/70">{t('research.forecasting.metrics.subtitle')}</p>
          </div>
          <div className="flex items-center gap-2">
            <span className="text-xs text-muted/60">{t('research.forecasting.metrics.lastUpdated')}: </span>
            <span className="text-xs font-mono text-primary">
              {lastUpdated ? new Date(lastUpdated).toLocaleDateString() : '—'}
            </span>
          </div>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-4 gap-4 text-xs mb-4">
          <div className="p-3 rounded-xl bg-white/[0.02] border border-white/5 text-center">
            <div className="font-bold text-primary text-lg">{horizonHours}</div>
            <div className="text-muted/60">{t('research.forecasting.metrics.forecastHorizon')} (h)</div>
          </div>
          <div className="p-3 rounded-xl bg-white/[0.02] border border-white/5 text-center">
            <div className="font-bold text-primary text-lg">{formatPercent(confidenceLevel)}</div>
            <div className="text-muted/60">{t('research.forecasting.metrics.confidenceLevel')}</div>
          </div>
          <div className="p-3 rounded-xl bg-white/[0.02] border border-white/5 text-center">
            <div className="font-bold text-primary text-lg">{trainingWindow}</div>
            <div className="text-muted/60">{t('research.forecasting.metrics.trainingWindow')} (days)</div>
          </div>
          <div className="p-3 rounded-xl bg-white/[0.02] border border-white/5 text-center">
            <div className="font-bold text-primary text-lg">{formatPercent(trainTestSplit)}</div>
            <div className="text-muted/60">{t('research.forecasting.metrics.trainTestSplit')}</div>
          </div>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full min-w-[600px] text-xs border-collapse" role="table" aria-label={t('research.forecasting.metrics.title')}>
            <thead>
              <tr className="border-b border-white/10 text-muted/60 font-semibold uppercase tracking-wider text-left">
                <th scope="col" className="px-2 py-1.5">{t('research.forecasting.metrics.sensor')}</th>
                <th scope="col" className="px-2 py-1.5 text-center">{t('research.forecasting.metrics.mae')}</th>
                <th scope="col" className="px-2 py-1.5 text-center">{t('research.forecasting.metrics.rmse')}</th>
                <th scope="col" className="px-2 py-1.5 text-center">{t('research.forecasting.metrics.mape')}</th>
                <th scope="col" className="px-2 py-1.5 text-center">{t('research.forecasting.metrics.r2')}</th>
                <th scope="col" className="px-2 py-1.5 text-center">{t('research.forecasting.metrics.status')}</th>
              </tr>
            </thead>
            <tbody>
              {sensors.map((sensor, idx) => {
                const metrics = nodeMetrics[sensor.name] || {}
                const r2 = metrics.r_squared ?? metrics.r2
                const isGood = r2 !== undefined && r2 > 0.7
                const isFailed = metrics.error
                return (
                  <tr key={idx} className={`border-b border-white/5 ${idx % 2 === 0 ? 'bg-white/[0.01]' : ''}`}>
                    <td className="px-2 py-1.5 font-mono text-primary">{sensor.display_name || sensor.name}</td>
                    <td className="px-2 py-1.5 text-center font-mono">{metrics.MAE !== undefined ? formatNumber(metrics.MAE) : '—'}</td>
                    <td className="px-2 py-1.5 text-center font-mono">{metrics.RMSE !== undefined ? formatNumber(metrics.RMSE) : '—'}</td>
                    <td className="px-2 py-1.5 text-center font-mono">{metrics.MAPE !== undefined ? formatNumber(metrics.MAPE) + '%' : '—'}</td>
                    <td className="px-2 py-1.5 text-center font-mono">{r2 !== undefined ? formatNumber(r2) : '—'}</td>
                    <td className="px-2 py-1.5 text-center">
                      {isFailed ? (
                        <span className="px-1.5 py-0.5 rounded text-[10px] font-mono bg-rose-500/20 text-rose-400">{t('research.forecasting.metrics.failed')}</span>
                      ) : isGood ? (
                        <span className="px-1.5 py-0.5 rounded text-[10px] font-mono bg-green-500/20 text-green-400">{t('research.forecasting.metrics.good')}</span>
                      ) : (
                        <span className="px-1.5 py-0.5 rounded text-[10px] font-mono bg-amber-500/20 text-amber-400">{t('research.forecasting.metrics.poor')}</span>
                      )}
                    </td>
                  </tr>
                )
              })}
            </tbody>
          </table>
        </div>

        {showSoilTempNote && (
          <div className="p-3 rounded-xl bg-amber-950/30 border border-amber-500/30 text-xs text-amber-300">
            <span className="font-bold">⚠️ </span>
            {t('research.forecasting.notes.soilTemperatureNote')}
          </div>
        )}
      </GlassCard>

      {/* Implementation Notes */}
      <GlassCard className="p-5 space-y-3">
        <div className="flex items-center justify-between border-b border-white/5 pb-3">
          <div>
            <h3 className="font-bold text-primary text-base">Implementation Details</h3>
          </div>
        </div>
        <div className="grid grid-cols-1 md:grid-cols-2 gap-3 text-xs">
          <div className="p-3 rounded-xl bg-white/[0.02] border border-white/5 space-y-1">
            <span className="font-bold text-gold-400">{t('research.forecasting.notes.confidenceIntervalNote'.split('.')[0]) || 'Confidence Intervals'}</span>
            <p className="text-primary/80">{implNotes.confidence_intervals || t('research.forecasting.notes.confidenceIntervalNote')}</p>
          </div>
          <div className="p-3 rounded-xl bg-white/[0.02] border border-white/5 space-y-1">
            <span className="font-bold text-gold-400">{t('research.forecasting.notes.retrainingNote'.split('.')[0]) || 'Retraining'}</span>
            <p className="text-primary/80">{implNotes.retraining || t('research.forecasting.notes.retrainingNote')}</p>
          </div>
          <div className="p-3 rounded-xl bg-white/[0.02] border border-white/5 space-y-1">
            <span className="font-bold text-gold-400">{t('research.forecasting.notes.frequencyNote'.split('.')[0]) || 'Frequency'}</span>
            <p className="text-primary/80">{implNotes.frequency || t('research.forecasting.notes.frequencyNote')}</p>
          </div>
        </div>
      </GlassCard>

      {/* Future Improvements */}
      <GlassCard className="p-5 space-y-4">
        <div className="flex items-center justify-between border-b border-white/5 pb-3">
          <div>
            <h3 className="font-bold text-primary text-base">{t('research.forecasting.futureImprovements.title')}</h3>
            <p className="text-xs text-muted/70">{t('research.forecasting.futureImprovements.subtitle')}</p>
          </div>
        </div>
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {futureImprovements.map((imp, idx) => (
            <div key={idx} className="p-4 rounded-xl bg-white/[0.02] border border-white/5 space-y-2">
              <h4 className="font-bold text-gold-400 text-sm">{imp.title}</h4>
              <p className="text-xs text-primary/80 leading-relaxed">{imp.description}</p>
            </div>
          ))}
        </div>
      </GlassCard>

      {/* Status & Provenance */}
      <div className="p-3 rounded-xl bg-white/5 border border-white/10 text-xs text-muted/60 flex items-center justify-between">
        <span>{t('research.forecasting.dataProvenance')}: </span>
        <span className="font-mono text-primary">{data.data_provenance || t('research.forecasting.simulated')}</span>
        <span className={`px-2 py-0.5 rounded text-[10px] font-mono ${
          status === 'operational' ? 'bg-green-500/20 text-green-400' :
          status === 'degraded' ? 'bg-amber-500/20 text-amber-400' :
          'bg-rose-500/20 text-rose-400'
        }`}>
          {t(`research.forecasting.status.${status}`) || status}
        </span>
      </div>
    </div>
  )
}

function ProvenanceDetailCard({ dataset, detailedFields, t }) {
  const [expanded, setExpanded] = useState(false)

  return (
    <div className={`border border-white/5 rounded-xl overflow-hidden transition-all ${expanded ? 'bg-white/[0.02]' : ''}`}>
      <button
        type="button"
        onClick={() => setExpanded(!expanded)}
        className="w-full p-4 flex items-center justify-between gap-4 hover:bg-white/[0.02] transition-colors text-left"
        aria-expanded={expanded}
      >
        <div className="flex items-center gap-3 min-w-0 flex-1">
          <span className={`w-8 h-8 rounded-lg flex items-center justify-center text-base border border-white/10 ${
            dataset.type === 'simulated' ? 'bg-amber-500/20 text-amber-300' :
            dataset.type.includes('simulated') ? 'bg-amber-500/20 text-amber-300' :
            dataset.type === 'rule-based (expert)' ? 'bg-emerald-500/20 text-emerald-300' :
            dataset.type === 'unavailable' ? 'bg-rose-500/20 text-rose-300' :
            'bg-sky-500/20 text-sky-300'
          }`}>
            {dataset.type === 'simulated' || dataset.type.includes('simulated') ? '🟡' :
             dataset.type === 'rule-based (expert)' ? '🟢' :
             dataset.type === 'unavailable' ? '🔴' : '🔵'}
          </span>
          <div className="min-w-0">
            <h4 className="font-semibold text-primary truncate">{dataset.name}</h4>
            <p className="text-[11px] text-muted/60 truncate">{dataset.description}</p>
          </div>
        </div>
        <div className="flex items-center gap-3 flex-shrink-0">
          <DataSourceBadge type={dataset.type === 'simulated (literature-informed)' || dataset.type === 'simulated (climatology-informed)' ? 'simulated' : dataset.type} size="xs" />
          <span className={`text-xs font-mono transition-transform ${expanded ? 'rotate-180' : ''} text-muted/60`}>▼</span>
        </div>
      </button>

      <AnimatePresence>
        {expanded && (
          <motion.div
            initial={{ opacity: 0, height: 0 }}
            animate={{ opacity: 1, height: 'auto' }}
            exit={{ opacity: 0, height: 0 }}
            className="px-4 pb-4 border-t border-white/5 bg-white/[0.01]"
          >
            <div className="grid grid-cols-1 md:grid-cols-2 gap-3 pt-3">
              {detailedFields.map((field) => {
                const value = field.format ? field.format(dataset) : dataset[field.key];
                if (value === undefined || value === null || value === '') return null;
                return (
                  <div key={field.key} className="p-3 rounded-xl bg-black/20 border border-white/5">
                    <span className="text-[10px] uppercase font-bold text-muted/60 tracking-wider block mb-1">
                      {field.label}
                    </span>
                    <p className="text-xs text-primary/90 font-mono leading-relaxed break-all">
                      {typeof value === 'object' ? JSON.stringify(value) : String(value)}
                    </p>
                  </div>
                );
              })}
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  )
}

function WeightsSensitivityPanel({ data, t }) {
  if (!data) {
    return (
      <div className="flex flex-col items-center justify-center min-h-[40vh] p-6 space-y-4">
        <LoadingSpinner message="Loading Weights & Sensitivity Data..." size="lg" />
      </div>
    )
  }

  const weights = data.weights || {}
  const explanations = data.explanations || {}
  const sensitivity = data.sensitivity_analysis || {}
  const disclaimers = data.disclaimers || []

  const primaryWeights = weights.primary || {}
  const climateSub = weights.climate_sub || {}
  const soilSub = weights.soil_sub || {}
  const blending = weights.blending || {}
  const plannedConfigs = sensitivity.planned_configurations || []

  const formatPercent = (val) => `${(val * 100).toFixed(0)}%`
  const formatWeight = (val) => val.toFixed(2)

  return (
    <div className="space-y-6">
      {/* Primary Weights */}
      <GlassCard className="p-5 space-y-4">
        <div className="flex items-center justify-between border-b border-white/5 pb-3">
          <div>
            <h3 className="font-bold text-primary text-base">{t('research.weights.primaryWeights.title')}</h3>
            <p className="text-xs text-muted/70">{t('research.weights.primaryWeights.subtitle')}</p>
          </div>
          <DataSourceBadge type={data.data_provenance || 'simulated'} size="sm" />
        </div>

        <div className="overflow-x-auto">
          <table className="w-full min-w-[420px] text-sm border-collapse" role="table" aria-label={t('research.weights.primaryWeights.title')}>
            <thead>
              <tr className="border-b border-white/10 text-muted/60 font-semibold uppercase tracking-wider text-left">
                <th scope="col" className="px-3 py-2.5">{t('research.weights.primaryWeights.climate')}</th>
                <th scope="col" className="px-3 py-2.5">{t('research.weights.primaryWeights.soil')}</th>
                <th scope="col" className="px-3 py-2.5">{t('research.weights.primaryWeights.water')}</th>
              </tr>
            </thead>
            <tbody>
              <tr className="border-b border-white/5 hover:bg-white/[0.02]">
                <td className="px-3 py-2.5 font-medium text-green-400">{formatPercent(primaryWeights.climate || 0.35)}</td>
                <td className="px-3 py-2.5 font-medium text-emerald-400">{formatPercent(primaryWeights.soil || 0.35)}</td>
                <td className="px-3 py-2.5 font-medium text-sky-400">{formatPercent(primaryWeights.water || 0.30)}</td>
              </tr>
              <tr className="text-muted/60 text-xs">
                <td className="px-3 py-1.5">{t('research.weights.primaryWeights.weight')}</td>
                <td className="px-3 py-1.5">{t('research.weights.primaryWeights.weight')}</td>
                <td className="px-3 py-1.5">{t('research.weights.primaryWeights.weight')}</td>
              </tr>
            </tbody>
          </table>
        </div>

        <p className="text-xs text-muted/60 italic">{t('research.weights.primaryWeights.description')}</p>

        {/* Explanations */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4 text-xs">
          <div className="p-3 rounded-xl bg-green-950/20 border border-green-500/20 space-y-1.5">
            <span className="font-bold text-green-300">{t('research.weights.primaryWeights.climate')}</span>
            <p className="text-primary/80 leading-relaxed">{explanations.climate || t('research.weights.explanations.climate')}</p>
          </div>
          <div className="p-3 rounded-xl bg-emerald-950/20 border border-emerald-500/20 space-y-1.5">
            <span className="font-bold text-emerald-300">{t('research.weights.primaryWeights.soil')}</span>
            <p className="text-primary/80 leading-relaxed">{explanations.soil || t('research.weights.explanations.soil')}</p>
          </div>
          <div className="p-3 rounded-xl bg-sky-950/20 border border-sky-500/20 space-y-1.5">
            <span className="font-bold text-sky-300">{t('research.weights.primaryWeights.water')}</span>
            <p className="text-primary/80 leading-relaxed">{explanations.water || t('research.weights.explanations.water')}</p>
          </div>
        </div>
      </GlassCard>

      {/* Sub-Factor Weights */}
      <GlassCard className="p-5 space-y-4">
        <div className="flex items-center justify-between border-b border-white/5 pb-3">
          <div>
            <h3 className="font-bold text-primary text-base">{t('research.weights.subWeights.title')}</h3>
          </div>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          {/* Climate Sub-Weights */}
          <div className="p-4 rounded-xl bg-white/[0.02] border border-white/5 space-y-3">
            <h4 className="font-bold text-green-400 text-sm flex items-center gap-2">
              <span>🌡️</span>
              <span>{t('research.weights.subWeights.climate.title')}</span>
            </h4>
            <p className="text-xs text-muted/60">{t('research.weights.subWeights.climate.description')}</p>
            <div className="space-y-2">
              {Object.entries(climateSub).map(([key, value]) => (
                <div key={key} className="flex items-center justify-between text-sm">
                  <span className="text-muted/80 capitalize">{key}</span>
                  <span className="font-mono font-bold text-primary">{formatPercent(value)}</span>
                </div>
              ))}
            </div>
          </div>

          {/* Soil Sub-Weights */}
          <div className="p-4 rounded-xl bg-white/[0.02] border border-white/5 space-y-3">
            <h4 className="font-bold text-emerald-400 text-sm flex items-center gap-2">
              <span>🌱</span>
              <span>{t('research.weights.subWeights.soil.title')}</span>
            </h4>
            <p className="text-xs text-muted/60">{t('research.weights.subWeights.soil.description')}</p>
            <div className="space-y-2">
              {Object.entries(soilSub).map(([key, value]) => (
                <div key={key} className="flex items-center justify-between text-sm">
                  <span className="text-muted/80">{key === 'ph' ? 'pH' : key === 'soil_type' ? 'Soil Type' : key}</span>
                  <span className="font-mono font-bold text-primary">{formatPercent(value)}</span>
                </div>
              ))}
            </div>
          </div>
        </div>
      </GlassCard>

      {/* Blending Weights */}
      <GlassCard className="p-5 space-y-4">
        <div className="flex items-center justify-between border-b border-white/5 pb-3">
          <div>
            <h3 className="font-bold text-primary text-base">{t('research.weights.blending.title')}</h3>
            <p className="text-xs text-muted/70">{t('research.weights.blending.subtitle')}</p>
          </div>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          {/* ML vs Rules */}
          <div className="p-4 rounded-xl bg-white/[0.02] border border-white/5 space-y-3">
            <h4 className="font-bold text-gold-400 text-sm">{t('research.weights.blending.mlVsRules')}</h4>
            <div className="space-y-2 text-sm">
              <div className="flex justify-between">
                <span className="text-muted/70">{t('research.weights.blending.suitability')}</span>
                <span className="font-mono">{formatWeight(blending.suitability_ml_vs_rules?.ml || 0.4)} / {formatWeight(blending.suitability_ml_vs_rules?.rules || 0.6)}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-muted/70">{t('research.weights.blending.yield')}</span>
                <span className="font-mono">{formatWeight(blending.yield_ml_vs_rules?.ml || 0.7)} / {formatWeight(blending.yield_ml_vs_rules?.rules || 0.3)}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-muted/70">{t('research.weights.blending.disease')}</span>
                <span className="font-mono">{formatWeight(blending.disease_ml_vs_rules?.ml || 0.4)} / {formatWeight(blending.disease_ml_vs_rules?.rules || 0.6)}</span>
              </div>
            </div>
            <p className="text-[10px] text-muted/60">{t('research.weights.blending.ml')} / {t('research.weights.blending.rules')}</p>
          </div>

          {/* Priors */}
          <div className="p-4 rounded-xl bg-white/[0.02] border border-white/5 space-y-3">
            <h4 className="font-bold text-gold-400 text-sm">{t('research.weights.blending.priors')}</h4>
            <div className="space-y-2 text-sm">
              <div className="flex justify-between">
                <span className="text-muted/70">{t('research.weights.blending.suitability')}</span>
                <span className="font-mono">{formatPercent(blending.priors_suitability || 0.3)}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-muted/70">{t('research.weights.blending.yield')}</span>
                <span className="font-mono">{formatPercent(blending.priors_yield || 0.4)}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-muted/70">{t('research.weights.blending.disease')}</span>
                <span className="font-mono">{formatPercent(blending.priors_disease || 0.3)}</span>
              </div>
            </div>
            <p className="text-[10px] text-muted/60">{t('research.weights.blending.priorWeight')}</p>
          </div>

          {/* Season Modifiers */}
          <div className="p-4 rounded-xl bg-white/[0.02] border border-white/5 space-y-3">
            <h4 className="font-bold text-gold-400 text-sm">{t('research.weights.blending.season')}</h4>
            <div className="space-y-2 text-sm">
              <div className="flex justify-between">
                <span className="text-muted/70">{t('research.weights.blending.seasonMatch')}</span>
                <span className="font-mono">{formatWeight(blending.season_match || 1.0)}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-muted/70">{t('research.weights.blending.seasonMismatch')}</span>
                <span className="font-mono">{formatWeight(blending.season_mismatch || 0.3)}</span>
              </div>
            </div>
          </div>
        </div>
      </GlassCard>

      {/* Explanations */}
      <GlassCard className="p-5 space-y-4">
        <div className="flex items-center justify-between border-b border-white/5 pb-3">
          <div>
            <h3 className="font-bold text-primary text-base">{t('research.weights.explanations.climate')?.split('.')[0] || 'Why These Weights?'}</h3>
            <p className="text-xs text-muted/70">Rationale and future tuning approaches</p>
          </div>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-4 text-xs">
          <div className="p-3 rounded-xl bg-white/[0.02] border border-white/5 space-y-1.5">
            <span className="font-bold text-gold-400">Fixed Weights</span>
            <p className="text-primary/80 leading-relaxed">{explanations.why_fixed || t('research.weights.explanations.why_fixed')}</p>
          </div>
          <div className="p-3 rounded-xl bg-white/[0.02] border border-white/5 space-y-1.5">
            <span className="font-bold text-gold-400">Regional Variability</span>
            <p className="text-primary/80 leading-relaxed">{explanations.regional_variability || t('research.weights.explanations.regional_variability')}</p>
          </div>
          <div className="p-3 rounded-xl bg-white/[0.02] border border-white/5 space-y-1.5">
            <span className="font-bold text-gold-400">Future Tuning</span>
            <p className="text-primary/80 leading-relaxed">{explanations.future_tuning || t('research.weights.explanations.future_tuning')}</p>
          </div>
        </div>
      </GlassCard>

      {/* Sensitivity Analysis */}
      <GlassCard className="p-5 space-y-4">
        <div className="flex items-center justify-between border-b border-white/5 pb-3">
          <div>
            <h3 className="font-bold text-primary text-base">{t('research.weights.sensitivity.title')}</h3>
            <p className="text-xs text-muted/70">{t('research.weights.sensitivity.subtitle')}</p>
          </div>
          <span className={`px-2 py-0.5 rounded-full text-xs font-mono ${
            sensitivity.status === 'planned' ? 'bg-amber-500/20 text-amber-300 border border-amber-500/30' :
            'bg-green-500/20 text-green-300 border border-green-500/30'
          }`}>
            {sensitivity.status === 'planned' ? t('research.weights.sensitivity.statusPlanned') : t('research.weights.sensitivity.statusCompleted')}
          </span>
        </div>

        <p className="text-xs text-muted/60">{sensitivity.note || t('research.weights.sensitivity.note')}</p>

        {/* Prototype Weight Selector */}
        <div className="p-4 rounded-xl bg-amber-950/20 border border-amber-500/30 space-y-3">
          <div className="flex items-center gap-2 text-amber-300 text-xs">
            <span>⚠️</span>
            <span className="font-bold">{t('research.weights.sensitivity.prototypeNote')}</span>
          </div>

          <div className="space-y-3">
            <label className="block text-xs text-muted/70">{t('research.weights.sensitivity.selectConfiguration')}</label>
            <select
              className="w-full input-field text-xs py-2 px-3"
              defaultValue={plannedConfigs[0]?.name || 'Default (Current)'}
            >
              {plannedConfigs.map((config, idx) => (
                <option key={idx} value={config.name}>
                  {config.name} — Climate: {formatPercent(config.climate)}, Soil: {formatPercent(config.soil)}, Water: {formatPercent(config.water)}
                </option>
              ))}
            </select>
            <p className="text-[10px] text-amber-400">{t('research.weights.sensitivity.prototypeNote')}</p>
          </div>

          {/* Planned Configurations Table */}
          <div className="overflow-x-auto">
            <table className="w-full min-w-[760px] text-xs border-collapse" aria-label={t('research.weights.sensitivity.title')}>
              <thead>
                <tr className="border-b border-white/10 text-muted/60 font-semibold uppercase tracking-wider text-left">
                  <th scope="col" className="px-2 py-1.5">{t('research.weights.sensitivity.configuration')}</th>
                  <th scope="col" className="px-2 py-1.5 text-center">{t('research.weights.sensitivity.climateWeight')}</th>
                  <th scope="col" className="px-2 py-1.5 text-center">{t('research.weights.sensitivity.soilWeight')}</th>
                  <th scope="col" className="px-2 py-1.5 text-center">{t('research.weights.sensitivity.waterWeight')}</th>
                  <th scope="col" className="px-2 py-1.5 text-center">{t('research.weights.sensitivity.recommendedCrop')}</th>
                  <th scope="col" className="px-2 py-1.5 text-center">{t('research.weights.sensitivity.stability')}</th>
                </tr>
              </thead>
              <tbody>
                {plannedConfigs.map((config, idx) => (
                  <tr key={idx} className={`border-b border-white/5 ${idx === 0 ? 'bg-green-500/10' : ''}`}>
                    <td className="px-2 py-1.5 font-medium">{config.name}</td>
                    <td className="px-2 py-1.5 text-center font-mono">{formatPercent(config.climate)}</td>
                    <td className="px-2 py-1.5 text-center font-mono">{formatPercent(config.soil)}</td>
                    <td className="px-2 py-1.5 text-center font-mono">{formatPercent(config.water)}</td>
                    <td className="px-2 py-1.5 text-center text-muted/60">—</td>
                    <td className="px-2 py-1.5 text-center">
                      <span className={`px-1.5 py-0.5 rounded text-[10px] font-mono ${
                        idx === 0 ? 'bg-green-500/20 text-green-400' : 'bg-amber-500/20 text-amber-400'
                      }`}>
                        {idx === 0 ? t('research.weights.sensitivity.stable') : t('research.weights.sensitivity.changed')}
                      </span>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      </GlassCard>

      {/* Disclaimers */}
      <GlassCard variant="bright" className="p-5 space-y-3">
        <h4 className="font-bold text-rose-400 text-sm flex items-center gap-2">
          <span>⚠️</span>
          <span>{t('research.weights.disclaimers.title')}</span>
        </h4>
        <ul className="space-y-2 text-xs text-primary/80">
          {disclaimers.map((disclaimer, idx) => (
            <li key={idx} className="flex items-start gap-2">
              <span className="text-rose-400 flex-shrink-0">•</span>
              <span>{disclaimer}</span>
            </li>
          ))}
        </ul>
      </GlassCard>

      {/* Data Provenance */}
      <div className="p-3 rounded-xl bg-white/5 border border-white/10 text-xs text-muted/60 flex items-center justify-between">
        <span>{t('research.weights.dataProvenance')}: </span>
        <span className="font-mono text-primary">{data.data_provenance || t('research.weights.simulated')}</span>
      </div>
    </div>
  )
}
