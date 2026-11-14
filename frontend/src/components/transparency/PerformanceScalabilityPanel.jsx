import { useMemo } from 'react'
import { motion } from 'framer-motion'
import { useLanguage } from '../../context/LanguageContext'
import GlassCard from '../../components/common/GlassCard'
import DataSourceBadge from '../../components/common/InfoBanner'
import LoadingSpinner from '../../components/common/LoadingSpinner'
import ErrorBanner from '../../components/common/ErrorBanner'
import GlossaryTerm from '../../components/common/GlossaryTerm'

const SCALABILITY_META = [
  { key: 'horizontal', label: 'Horizontal Scaling', icon: '🖥️', badge: 'Infrastructure', desc: 'Farms, multi-tenant accounts & IoT nodes' },
  { key: 'vertical', label: 'Vertical Scaling', icon: '🌱', badge: 'Machine Learning', desc: 'Crop catalog & agronomic taxonomies' },
  { key: 'temporal', label: 'Temporal Scaling', icon: '⚡', badge: 'Streaming Engine', desc: 'High-frequency telemetry & forecasting' },
  { key: 'geographic', label: 'Geographic Scaling', icon: '🗺️', badge: 'Geospatial Data', desc: 'Multi-state and multi-country deployment' },
]

export default function PerformanceScalabilityPanel({ data, t }) {
  const scalabilityItems = SCALABILITY_META
    .map((meta) => ({ ...meta, details: data?.[meta.key] }))
    .filter((item) => item.details)
  const benchmarkData = useMemo(() => ({
    sequential: {
      p50: 555.9,
      p95: 585.6,
      p99: null,
      throughput: 1.78,
      errorRate: 0.0,
      description: '5 warmup + 30 sequential requests, single-threaded',
    },
    concurrent: null,
    caveat: 'Concurrent regional-scale performance testing is planned. Current latency results were measured under sequential load and should not be interpreted as production-scale capacity.',
  }), [])

  const performanceRows = [
    { clients: 1, sequential: benchmarkData.sequential, concurrent: benchmarkData.concurrent },
    { clients: 10, sequential: null, concurrent: null },
    { clients: 50, sequential: null, concurrent: null },
    { clients: 100, sequential: null, concurrent: null },
  ]
  const notAvailable = t('research.performanceScalability.performanceTable.notAvailable') || 'N/A'
  const metric = (row, key, suffix = '') => {
    const value = row.sequential?.[key] ?? row.concurrent?.[key]
    return value === null || value === undefined ? notAvailable : `${value}${suffix}`
  }

  const architectureSteps = [
    { label: t('research.performanceScalability.architectureDiagram.steps[0].label'), icon: '👤' },
    { label: t('research.performanceScalability.architectureDiagram.steps[1].label'), icon: '🌐' },
    { label: t('research.performanceScalability.architectureDiagram.steps[2].label'), icon: '⚙️' },
    { label: t('research.performanceScalability.architectureDiagram.steps[3].label'), icon: '🤖' },
    { label: t('research.performanceScalability.architectureDiagram.steps[4].label'), icon: '🗄️' },
    { label: t('research.performanceScalability.architectureDiagram.steps[5].label'), icon: '⚡' },
  ]

  const edgeFeatures = [
    { title: t('research.performanceScalability.edgeDeployment.features[0].title'), description: t('research.performanceScalability.edgeDeployment.features[0].description') },
    { title: t('research.performanceScalability.edgeDeployment.features[1].title'), description: t('research.performanceScalability.edgeDeployment.features[1].description') },
    { title: t('research.performanceScalability.edgeDeployment.features[2].title'), description: t('research.performanceScalability.edgeDeployment.features[2].description') },
    { title: t('research.performanceScalability.edgeDeployment.features[3].title'), description: t('research.performanceScalability.edgeDeployment.features[3].description') },
    { title: t('research.performanceScalability.edgeDeployment.features[4].title'), description: t('research.performanceScalability.edgeDeployment.features[4].description') },
  ]

  return (
    <motion.div initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} className="space-y-6">
      <GlassCard className="p-5 space-y-4">
        <div className="flex items-center justify-between border-b border-white/5 pb-3">
          <div>
            <h3 className="font-bold text-primary text-base">{t('research.performanceScalability.performanceTable.title')}</h3>
            <p className="text-xs text-muted/70">{t('research.performanceScalability.performanceTable.subtitle')}</p>
          </div>
          <DataSourceBadge type="simulated" size="sm" />
        </div>

        <div className="p-3 rounded-xl bg-green-500/10 border border-green-500/20 space-y-2">
          <div className="flex items-center gap-2 text-green-400 font-bold text-sm">
            <span>📊</span>
            <span>{t('research.performanceScalability.performanceTable.loadType.sequential')} ({t('research.performanceScalability.performanceTable.headers.concurrentClients')}: 1)</span>
          </div>
          <p className="text-xs text-primary/80">{benchmarkData.sequential.description}</p>
          <div className="grid grid-cols-2 md:grid-cols-4 gap-3 text-xs">
            <div className="p-2 rounded bg-white/5"><div className="text-muted/60">{t('research.performanceScalability.performanceTable.headers.p50Latency')}</div><div className="font-mono font-bold text-primary">{benchmarkData.sequential.p50} ms</div></div>
            <div className="p-2 rounded bg-white/5"><div className="text-muted/60"><GlossaryTerm termKey="p95">{t('research.performanceScalability.performanceTable.headers.p95Latency')}</GlossaryTerm></div><div className="font-mono font-bold text-primary">{benchmarkData.sequential.p95} ms</div></div>
            <div className="p-2 rounded bg-white/5"><div className="text-muted/60">{t('research.performanceScalability.performanceTable.headers.p99Latency')}</div><div className="font-mono font-bold text-amber-400">{t('research.performanceScalability.performanceTable.notAvailable') || 'N/A'}</div></div>
            <div className="p-2 rounded bg-white/5"><div className="text-muted/60">{t('research.performanceScalability.performanceTable.headers.requestsPerSecond')}</div><div className="font-mono font-bold text-primary">{benchmarkData.sequential.throughput}</div></div>
            <div className="p-2 rounded bg-white/5"><div className="text-muted/60">{t('research.performanceScalability.performanceTable.headers.errorRate')}</div><div className="font-mono font-bold text-green-400">{benchmarkData.sequential.errorRate}%</div></div>
          </div>

          <div className="p-3 rounded-xl bg-amber-500/10 border border-amber-500/20 space-y-2">
            <div className="flex items-center gap-2 text-amber-400 font-bold text-sm"><span>⚠️</span><span>{t('research.performanceScalability.performanceTable.loadType.concurrent')}</span></div>
            <p className="text-xs text-primary/80">{t('research.performanceScalability.performanceTable.noteConcurrentPlanned')}</p>
            <p className="text-xs text-muted/60 italic">{t('research.performanceScalability.performanceTable.noteSequential')}</p>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full min-w-[720px] text-xs border-collapse" role="table" aria-label={t('research.performanceScalability.performanceTable.title') || 'Performance Benchmarks'}>
              <thead>
                <tr className="border-b border-white/10 bg-white/5 text-muted/70 font-semibold uppercase tracking-wider text-[11px]">
                  <th scope="col" className="px-4 py-3">{t('research.performanceScalability.performanceTable.headers.concurrentClients')}</th>
                  <th scope="col" className="px-3 py-3 text-center">{t('research.performanceScalability.performanceTable.headers.requestsPerSecond')}</th>
                  <th scope="col" className="px-3 py-3 text-center">{t('research.performanceScalability.performanceTable.headers.p50Latency')}</th>
                  <th scope="col" className="px-3 py-3 text-center"><GlossaryTerm termKey="p95">{t('research.performanceScalability.performanceTable.headers.p95Latency')}</GlossaryTerm></th>
                  <th scope="col" className="px-3 py-3 text-center">{t('research.performanceScalability.performanceTable.headers.p99Latency')}</th>
                  <th scope="col" className="px-3 py-3 text-center">{t('research.performanceScalability.performanceTable.headers.errorRate')}</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-white/5">
                {performanceRows.map((row, idx) => (
                  <tr key={idx} className={`hover:bg-white/[0.02] ${idx === 0 ? 'bg-green-500/[0.03]' : ''}`}>
                    <td className="px-4 py-2.5 font-mono font-medium text-primary text-center">{row.clients}</td>
                    <td className="px-3 py-2.5 text-center font-mono text-right text-primary">{metric(row, 'throughput')}</td>
                    <td className="px-3 py-2.5 text-center font-mono text-right text-primary">{metric(row, 'p50', ' ms')}</td>
                    <td className="px-3 py-2.5 text-center font-mono text-right text-primary">{metric(row, 'p95', ' ms')}</td>
                    <td className="px-3 py-2.5 text-center font-mono text-right text-primary">{metric(row, 'p99', ' ms')}</td>
                    <td className="px-3 py-2.5 text-center font-mono text-right text-primary">{metric(row, 'errorRate', '%')}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          <p className="text-xs text-amber-400 italic mt-2">{t('research.performanceScalability.caveat')}</p>
        </div>
      </GlassCard>

      {scalabilityItems.length > 0 && (
        <GlassCard className="p-5 space-y-4">
          <div className="flex items-center justify-between border-b border-white/5 pb-3">
            <div>
              <h3 className="font-bold text-primary text-base">Scaling Dimensions</h3>
              <p className="text-xs text-muted/70">Current documented limits and the planned architecture path for each dimension</p>
            </div>
            <DataSourceBadge type="conceptual" size="sm" />
          </div>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {scalabilityItems.map((item) => (
              <div key={item.key} className="p-4 rounded-xl bg-white/[0.02] border border-white/5 space-y-3">
                <div className="flex items-center justify-between gap-3">
                  <div className="flex items-center gap-2.5">
                    <span className="text-xl" aria-hidden="true">{item.icon}</span>
                    <div>
                      <h4 className="font-bold text-primary text-sm">{item.label}</h4>
                      <p className="text-[11px] text-muted/60">{item.desc}</p>
                    </div>
                  </div>
                  <span className="px-2 py-0.5 rounded text-[10px] font-mono bg-white/5 text-sky-400 border border-white/10">
                    {item.badge}
                  </span>
                </div>
                <div className="p-2.5 rounded-xl bg-black/20 text-xs border border-white/5 space-y-1">
                  <span className="text-[10px] uppercase font-bold text-muted/60 block">Current documented limit</span>
                  <p className="text-primary font-medium">{item.details.current_limit}</p>
                </div>
                <p className="text-xs text-primary/80 leading-relaxed">
                  <span className="text-gold-400 font-semibold">Scaling path: </span>
                  {item.details.scaling_path}
                </p>
              </div>
            ))}
          </div>
          {data?.note && <p className="text-xs text-muted/60 italic">{data.note}</p>}
        </GlassCard>
      )}

      <GlassCard className="p-5 space-y-4">
        <div className="flex items-center justify-between border-b border-white/5 pb-3">
          <div><h3 className="font-bold text-primary text-base">{t('research.performanceScalability.architectureDiagram.title')}</h3><p className="text-xs text-muted/70">{t('research.performanceScalability.architectureDiagram.subtitle')}</p></div>
          <DataSourceBadge type="conceptual" size="sm" />
        </div>
        <p className="text-xs text-primary/80 leading-relaxed">{t('research.performanceScalability.architectureDiagram.description')}</p>
        <div className="flex flex-col md:flex-row items-center justify-between gap-3 flex-wrap">
          {architectureSteps.map((step, idx) => (
            <div key={idx} className="flex items-center gap-2">
              <div className="flex items-center justify-center gap-2 p-2 rounded-xl bg-white/5 border border-white/10 min-w-[120px]"><span className="text-xl">{step.icon}</span><span className="text-xs font-medium text-primary whitespace-nowrap">{step.label}</span></div>
                {idx < architectureSteps.length - 1 && <span className="text-2xl text-amber-400 font-bold" aria-hidden="true">→</span>}
            </div>
          ))}
        </div>
      </GlassCard>

      <GlassCard variant="bright" className="p-5 space-y-4">
        <div className="flex items-center justify-between border-b border-white/5 pb-3"><div><h3 className="font-bold text-primary text-base">{t('research.performanceScalability.edgeDeployment.title')}</h3><p className="text-xs text-muted/70">{t('research.performanceScalability.edgeDeployment.subtitle')}</p></div></div>
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {edgeFeatures.map((feature, idx) => (
            <div key={idx} className="p-4 rounded-xl bg-white/[0.02] border border-white/5 space-y-2">
              <h4 className="font-bold text-primary text-sm flex items-center gap-1.5"><span className="text-lg">{['🔍', '📦', '🧠', '☁️', '📡'][idx]}</span><span>{feature.title}</span></h4>
              <p className="text-xs text-primary/80 leading-relaxed">{feature.description}</p>
            </div>
          ))}
        </div>
      </GlassCard>

      <GlassCard variant="bright" className="p-4 space-y-2">
        <div className="flex items-center gap-2 text-amber-400 font-bold text-sm"><span>[!]</span><span>Caveat</span></div>
        <p className="text-xs text-primary/80 leading-relaxed">{t('research.performanceScalability.caveat')}</p>
      </GlassCard>

      <div className="p-3 rounded-xl bg-white/5 border border-white/10 text-xs text-muted/60 flex items-center justify-between"><span>Data Provenance: </span><span className="font-mono text-primary">Simulated (benchmark)</span></div>
    </motion.div>
  )
}