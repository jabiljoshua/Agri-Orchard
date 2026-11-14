import { useLanguage } from '../../context/LanguageContext'

const NODE_LABELS = {
  orchard_01: 'Node 01 (Mango)',
  orchard_02: 'Node 02 (Banana)',
  orchard_03: 'Node 03 (Pomegranate)'
}

const SENSOR_LABELS = {
  soil_moisture: 'Soil Moisture',
  canopy_temp: 'Canopy Temp',
  ambient_temp: 'Ambient Temp',
  humidity: 'Humidity',
  light_lux: 'Light (lux)',
  fruit_brix: 'Fruit Brix',
  leaf_chlorophyll: 'Leaf Chlorophyll',
  drip_flow: 'Drip Flow',
  battery: 'Battery'
}

const CATEGORY_COLORS = {
  valid: { bg: 'bg-green-500/20', text: 'text-green-300', border: 'border-green-500/30', icon: '✅' },
  missing: { bg: 'bg-gray-500/20', text: 'text-gray-300', border: 'border-gray-500/30', icon: '❓' },
  delayed: { bg: 'bg-yellow-500/20', text: 'text-yellow-300', border: 'border-yellow-500/30', icon: '⏱️' },
  outlier: { bg: 'bg-orange-500/20', text: 'text-orange-300', border: 'border-orange-500/30', icon: '⚠️' },
  low_confidence: { bg: 'bg-amber-500/20', text: 'text-amber-300', border: 'border-amber-500/30', icon: '🔶' },
  sensor_offline: { bg: 'bg-rose-500/20', text: 'text-rose-300', border: 'border-rose-500/30', icon: '🔴' }
}

export default function SensorQualityStatus({ categories, nodeQuality, t }) {
  if (!categories || !nodeQuality) return null

  const nodes = Object.keys(nodeQuality)
  const sensors = Object.keys(SENSOR_LABELS)

  // For demo, we'll assign some simulated statuses
  // In reality, this would come from real-time analysis
  const getSimulatedStatus = (nodeId, sensor) => {
    // Demo data - simulate some issues
    if (nodeId === 'orchard_02' && sensor === 'humidity') return 'outlier'
    if (nodeId === 'orchard_03' && sensor === 'battery') return 'low_confidence'
    return 'valid'
  }

  const getNodeStatus = (nodeId) => {
    const quality = nodeQuality[nodeId]
    if (!quality) return 'unknown'
    if (quality.status === 'offline') return 'sensor_offline'
    if (quality.issues && quality.issues.length > 0) return 'low_confidence'
    return 'valid'
  }

  return (
    <div className="space-y-4">
      {/* Legend */}
      <div className="p-3 rounded-xl bg-white/[0.02] border border-white/5">
        <span className="text-xs font-bold text-muted/60 uppercase tracking-wider block mb-2">
          {t('research.preprocessing.sensorQuality.legend') || 'Status Categories'}
        </span>
        <div className="flex flex-wrap gap-3 text-xs">
          {categories.map((cat) => {
            const colors = CATEGORY_COLORS[cat.id] || CATEGORY_COLORS.valid
            return (
              <span key={cat.id} className="flex items-center gap-1.5 px-2.5 py-1 rounded-full border font-mono"
                style={{ backgroundColor: colors.bg.replace('bg-', '').replace('/20', '').replace('500', '950') }}>
                <span aria-hidden="true">{colors.icon}</span>
                <span className={colors.text}>{cat.name}</span>
              </span>
            )
          })}
        </div>
      </div>

      {/* Quality Grid */}
      <div className="overflow-x-auto rounded-xl border border-white/5">
        <table className="w-full min-w-[640px] text-xs text-left border-collapse" role="table" aria-label={t('research.preprocessing.sensorQuality.title') || 'Sensor Quality Status'}>
          <thead>
            <tr className="border-b border-white/10 bg-white/5 text-muted/70 font-semibold uppercase tracking-wider text-[11px] sticky top-0">
              <th scope="col" className="px-3 py-2.5 w-40 sticky left-0 z-10 bg-white/5">{t('research.preprocessing.sensorQuality.node') || 'Node'}</th>
              {sensors.map((sensor) => (
                <th key={sensor} scope="col" className="px-2 py-2.5 text-center min-w-[80px]">
                  {SENSOR_LABELS[sensor]}
                </th>
              ))}
              <th scope="col" className="px-3 py-2.5 text-center">{t('research.preprocessing.sensorQuality.overall') || 'Overall'}</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-white/5">
            {nodes.map((nodeId) => {
              const quality = nodeQuality[nodeId]
              const nodeStatus = getNodeStatus(nodeId)
              const nodeColors = CATEGORY_COLORS[nodeStatus] || CATEGORY_COLORS.valid

              return (
                <tr key={nodeId} className="hover:bg-white/[0.02]">
                  <td className="px-3 py-2.5 font-medium text-primary sticky left-0 z-10 bg-white/[0.02]">
                    <div className="flex items-center gap-2">
                      <span className={`w-2.5 h-2.5 rounded-full ${quality.status === 'online' ? 'bg-green-400' : 'bg-rose-400'}`} />
                      <span>{NODE_LABELS[nodeId] || nodeId}</span>
                    </div>
                  </td>
                  {sensors.map((sensor) => {
                    const status = getSimulatedStatus(nodeId, sensor)
                    const colors = CATEGORY_COLORS[status] || CATEGORY_COLORS.valid
                    return (
                      <td key={sensor} className="px-2 py-2 text-center">
                        <span className={`inline-flex items-center justify-center gap-1 px-2 py-1 rounded-full border font-mono ${colors.bg} ${colors.border} ${colors.text}`}>
                          <span aria-hidden="true">{colors.icon}</span>
                          <span className="hidden sm:inline">{categories.find(c => c.id === status)?.name || status}</span>
                        </span>
                      </td>
                    )
                  })}
                  <td className="px-3 py-2.5 text-center font-mono">
                    <span className={`inline-flex items-center justify-center gap-1 px-2.5 py-1 rounded-full border font-mono ${nodeColors.bg} ${nodeColors.border} ${nodeColors.text}`}>
                      <span aria-hidden="true">{nodeColors.icon}</span>
                      <span>{categories.find(c => c.id === nodeStatus)?.name || nodeStatus}</span>
                    </span>
                    {quality.issues && quality.issues.length > 0 && (
                      <div className="mt-1 text-[10px] text-amber-300 truncate max-w-[100px] mx-auto" title={quality.issues.join(', ')}>
                        {quality.issues.join(', ')}
                      </div>
                    )}
                  </td>
                </tr>
              )
            })}
          </tbody>
        </table>
      </div>

      {/* Node Details */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
        {nodes.map((nodeId) => {
          const quality = nodeQuality[nodeId]
          return (
            <div key={nodeId} className="p-3 rounded-xl bg-black/20 border border-white/5">
              <div className="flex items-center justify-between mb-2">
                <span className="font-semibold text-primary">{NODE_LABELS[nodeId] || nodeId}</span>
                <span className={`px-2 py-0.5 rounded-full text-[10px] font-bold ${
                  quality.status === 'online' ? 'bg-green-500/20 text-green-300 border-green-500/30' : 'bg-rose-500/20 text-rose-300 border-rose-500/30'
                }`}>
                  {quality.status}
                </span>
              </div>
              <div className="space-y-1 text-xs">
                <div className="flex justify-between text-muted/70">
                  <span>{t('research.preprocessing.sensorQuality.lastSeen') || 'Last Seen'}</span>
                  <span className="text-primary font-mono">{quality.last_seen}</span>
                </div>
                <div className="flex justify-between text-muted/70">
                  <span>{t('research.preprocessing.sensorQuality.qualityScore') || 'Quality Score'}</span>
                  <span className="text-primary font-mono">{(quality.quality_score * 100).toFixed(0)}%</span>
                </div>
                {quality.issues && quality.issues.length > 0 && (
                  <div className="pt-1 border-t border-white/5">
                    <span className="text-amber-300 font-medium block mb-1">
                      {t('research.preprocessing.sensorQuality.issues') || 'Issues'}:
                    </span>
                    <ul className="space-y-0.5 text-primary/80">
                      {quality.issues.map((issue, idx) => (
                        <li key={idx} className="flex items-start gap-1.5">
                          <span className="text-amber-300">•</span>
                          <span className="truncate">{issue}</span>
                        </li>
                      ))}
                    </ul>
                  </div>
                )}
              </div>
            </div>
          )
        })}
      </div>

      {/* Demo Notice */}
      <div className="p-3 rounded-xl bg-amber-950/20 border border-amber-500/20 text-xs text-amber-300">
        <strong>📋 Demo Notice: </strong>
        {t('research.preprocessing.sensorQuality.demoNotice') || 'DEMONSTRATION DATA - Real-time quality classification requires deployed hardware. Current system simulates 0% missing data. Status values above are simulated for UI demonstration.'}
      </div>
    </div>
  )
}