import { useState, useMemo } from 'react'
import { motion, AnimatePresence } from 'framer-motion'
import { useLanguage } from '../../context/LanguageContext'
import { DataSourceBadge } from '../common/InfoBanner'
import { DATASET_METADATA, GLOBAL_PROVENANCE } from '../../config/datasetMetadata'

const DATA_SOURCES = [
  {
    id: 'crop_rec',
    nameKey: 'research.dataSources.cropRec.name',
    type: 'simulated',
    sourceKey: 'research.dataSources.cropRec.source',
    records: DATASET_METADATA.cropRecommendation.records,
    crops: DATASET_METADATA.cropRecommendation.crops,
    lastUpdated: '2026-09',
    descriptionKey: 'research.dataSources.cropRec.desc',
  },
  {
    id: 'iot_telemetry',
    nameKey: 'research.dataSources.iotTelemetry.name',
    type: 'simulated',
    sourceKey: 'research.dataSources.iotTelemetry.source',
    records: DATASET_METADATA.iotTelemetry.records,
    crops: DATASET_METADATA.iotTelemetry.crops,
    lastUpdated: '2026-09',
    descriptionKey: 'research.dataSources.iotTelemetry.desc',
  },
  {
    id: 'yield_data',
    nameKey: 'research.dataSources.yieldData.name',
    type: 'simulated (literature-informed)',
    sourceKey: 'research.dataSources.yieldData.source',
    records: DATASET_METADATA.yieldData.records,
    crops: DATASET_METADATA.yieldData.crops,
    lastUpdated: '2026-08',
    descriptionKey: 'research.dataSources.yieldData.desc',
  },
  {
    id: 'weather',
    nameKey: 'research.dataSources.weather.name',
    type: 'simulated (climatology-informed)',
    sourceKey: 'research.dataSources.weather.source',
    records: DATASET_METADATA.weather.records,
    crops: DATASET_METADATA.weather.crops,
    lastUpdated: '2026-08',
    descriptionKey: 'research.dataSources.weather.desc',
  },
  {
    id: 'soil_rules',
    nameKey: 'research.dataSources.soilRules.name',
    type: 'rule-based (expert)',
    sourceKey: 'research.dataSources.soilRules.source',
    records: DATASET_METADATA.soilRules.records,
    crops: DATASET_METADATA.soilRules.crops,
    lastUpdated: '2026-08',
    descriptionKey: 'research.dataSources.soilRules.desc',
  },
  {
    id: 'market_prices',
    nameKey: 'research.dataSources.marketPrices.name',
    type: 'simulated (literature-informed)',
    sourceKey: 'research.dataSources.marketPrices.source',
    records: DATASET_METADATA.marketPrices.records,
    crops: DATASET_METADATA.marketPrices.crops,
    lastUpdated: '2026-08',
    descriptionKey: 'research.dataSources.marketPrices.desc',
  },
  {
    id: 'disease_profiles',
    nameKey: 'research.dataSources.diseaseProfiles.name',
    type: 'rule-based (expert)',
    sourceKey: 'research.dataSources.diseaseProfiles.source',
    records: DATASET_METADATA.diseaseProfiles.records,
    crops: DATASET_METADATA.diseaseProfiles.crops,
    lastUpdated: '2026-08',
    descriptionKey: 'research.dataSources.diseaseProfiles.desc',
  },
  {
    id: 'real_iot',
    nameKey: 'research.dataSources.realIot.name',
    type: 'unavailable',
    sourceKey: 'research.dataSources.realIot.source',
    records: 0,
    crops: 0,
    lastUpdated: '—',
    descriptionKey: 'research.dataSources.realIot.desc',
  },
  {
    id: 'imd_weather',
    nameKey: 'research.dataSources.imdWeather.name',
    type: 'planned',
    sourceKey: 'research.dataSources.imdWeather.source',
    records: 0,
    crops: 0,
    lastUpdated: '—',
    descriptionKey: 'research.dataSources.imdWeather.desc',
  },
  {
    id: 'field_trials',
    nameKey: 'research.dataSources.fieldTrials.name',
    type: 'planned',
    sourceKey: 'research.dataSources.fieldTrials.source',
    records: 0,
    crops: 0,
    lastUpdated: '—',
    descriptionKey: 'research.dataSources.fieldTrials.desc',
  },
]

export function DataSourceTable({ className = '' }) {
  const { t } = useLanguage()
  const [sortKey, setSortKey] = useState('nameKey')
  const [sortDirection, setSortDirection] = useState('asc')
  const [filterType, setFilterType] = useState('all')
  const [expandedRow, setExpandedRow] = useState(null)

  const sortedAndFilteredData = useMemo(() => {
    let data = [...DATA_SOURCES]

    if (filterType !== 'all') {
      data = data.filter((d) => d.type === filterType)
    }

    data.sort((a, b) => {
      let aVal = a[sortKey]
      let bVal = b[sortKey]

      if (sortKey === 'nameKey') {
        aVal = t(a.nameKey)
        bVal = t(b.nameKey)
      }

      if (typeof aVal === 'string') {
        aVal = aVal.toLowerCase()
        bVal = (bVal || '').toLowerCase()
      }

      if (aVal < bVal) return sortDirection === 'asc' ? -1 : 1
      if (aVal > bVal) return sortDirection === 'asc' ? 1 : -1
      return 0
    })

    return data
  }, [sortKey, sortDirection, filterType, t])

  const handleSort = (key) => {
    if (sortKey === key) {
      setSortDirection((prev) => (prev === 'asc' ? 'desc' : 'asc'))
    } else {
      setSortKey(key)
      setSortDirection('asc')
    }
  }

  const typeCounts = useMemo(() => {
    const counts = { all: DATA_SOURCES.length, simulated: 0, 'simulated (literature-informed)': 0, 'simulated (climatology-informed)': 0, 'rule-based (expert)': 0, real: 0, unavailable: 0, planned: 0 }
    DATA_SOURCES.forEach((d) => {
      counts[d.type] = (counts[d.type] || 0) + 1
    })
    return counts
  }, [])

  const getTypeDisplay = (type) => {
    if (type === 'simulated' || type === 'simulated (literature-informed)' || type === 'simulated (climatology-informed)') return 'simulated'
    if (type === 'rule-based (expert)') return 'ruleBased'
    return type
  }

  const getFilterKey = (type) => {
    if (type === 'simulated' || type === 'simulated (literature-informed)' || type === 'simulated (climatology-informed)') return 'simulated'
    if (type === 'rule-based (expert)') return 'rule-based (expert)'
    return type
  }

  return (
    <div className={`space-y-4 ${className}`} role="region" aria-label="Dataset Provenance">
      {/* Summary filter buttons */}
      <div className="flex flex-wrap gap-2" role="group" aria-label="Data source type filters">
        {[
          { key: 'all', icon: '🌐', label: t('research.filter.all') || 'All Sources', count: typeCounts.all },
          { key: 'simulated', icon: '🟡', label: t('research.filter.simulated') || 'Simulated', count: typeCounts.simulated + typeCounts['simulated (literature-informed)'] + typeCounts['simulated (climatology-informed)'] },
          { key: 'rule-based (expert)', icon: '🟢', label: t('research.filter.ruleBased') || 'Rule-based', count: typeCounts['rule-based (expert)'] },
          { key: 'unavailable', icon: '🔴', label: t('research.filter.unavailable') || 'Unavailable', count: typeCounts.unavailable },
          { key: 'planned', icon: '🔵', label: t('research.filter.planned') || 'Planned', count: typeCounts.planned },
        ].map((f) => (
          <button
            key={f.key}
            type="button"
            onClick={() => setFilterType(f.key)}
            className={`px-3 py-1.5 rounded-full text-xs font-medium transition-all duration-200 flex items-center gap-1.5 focus:outline-none focus-visible:ring-2 focus-visible:ring-gold-400 ${
              filterType === f.key
                ? 'bg-green-700/40 text-green-300 border border-green-500/40 shadow-sm'
                : 'text-muted/70 hover:text-primary hover:bg-white/5 border border-white/5'
            }`}
            aria-pressed={filterType === f.key}
          >
            <span aria-hidden="true">{f.icon}</span>
            <span>{f.label}</span>
            <span className="px-1.5 py-0.2 text-[10px] font-bold rounded-full bg-white/10 text-primary">
              {f.count}
            </span>
          </button>
        ))}
      </div>

      {/* Table */}
      <div className="overflow-x-auto rounded-xl border border-white/5 bg-white/[0.02]">
        <table className="w-full min-w-[860px] text-left text-xs border-collapse" role="table" aria-label={t('research.provenance.title') || 'Dataset Provenance'}>
          <thead>
            <tr className="border-b border-white/10 bg-white/5 text-muted/70 font-semibold uppercase tracking-wider text-[11px]">
              <th
                scope="col"
                aria-sort={sortKey === 'nameKey' ? (sortDirection === 'asc' ? 'ascending' : 'descending') : 'none'}
                className="px-3 py-2.5"
              >
                <button type="button" onClick={() => handleSort('nameKey')} className="flex items-center gap-1 hover:text-primary focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-gold-400 rounded">
                  <span>{t('research.provenance.table.dataset') || 'Dataset'}</span>
                  {sortKey === 'nameKey' && <span aria-hidden="true">{sortDirection === 'asc' ? '▲' : '▼'}</span>}
                </button>
              </th>
              <th
                scope="col"
                aria-sort={sortKey === 'type' ? (sortDirection === 'asc' ? 'ascending' : 'descending') : 'none'}
                className="px-3 py-2.5"
              >
                <button type="button" onClick={() => handleSort('type')} className="flex items-center gap-1 hover:text-primary focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-gold-400 rounded">
                  <span>{t('research.provenance.table.type') || 'Type'}</span>
                  {sortKey === 'type' && <span aria-hidden="true">{sortDirection === 'asc' ? '▲' : '▼'}</span>}
                </button>
              </th>
              <th scope="col" className="px-3 py-2.5">
                {t('research.provenance.table.source') || 'Source'}
              </th>
              <th
                scope="col"
                aria-sort={sortKey === 'records' ? (sortDirection === 'asc' ? 'ascending' : 'descending') : 'none'}
                className="px-3 py-2.5 text-right"
              >
                <button type="button" onClick={() => handleSort('records')} className="flex items-center justify-end gap-1 w-full hover:text-primary focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-gold-400 rounded">
                  <span>{t('research.provenance.table.records') || 'Records'}</span>
                  {sortKey === 'records' && <span aria-hidden="true">{sortDirection === 'asc' ? '▲' : '▼'}</span>}
                </button>
              </th>
              <th
                scope="col"
                aria-sort={sortKey === 'crops' ? (sortDirection === 'asc' ? 'ascending' : 'descending') : 'none'}
                className="px-3 py-2.5 text-right"
              >
                <button type="button" onClick={() => handleSort('crops')} className="flex items-center justify-end gap-1 w-full hover:text-primary focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-gold-400 rounded">
                  <span>{t('research.provenance.table.crops') || 'Crops'}</span>
                  {sortKey === 'crops' && <span aria-hidden="true">{sortDirection === 'asc' ? '▲' : '▼'}</span>}
                </button>
              </th>
              <th scope="col" className="px-3 py-2.5">
                {t('research.provenance.table.status') || 'Status'}
              </th>
              <th scope="col" className="px-3 py-2.5 text-center">
                {t('research.table.actions') || 'Details'}
              </th>
            </tr>
          </thead>
          <tbody className="divide-y divide-white/5">
            {sortedAndFilteredData.map((source, index) => {
              const isExpanded = expandedRow === source.id
              return (
                <tr
                  key={source.id}
                  className={`hover:bg-white/[0.04] transition-colors ${
                    isExpanded ? 'bg-white/[0.05]' : ''
                  }`}
                >
                  <td className="px-3 py-3 font-semibold text-primary">
                    <div className="flex items-center gap-2">
                      <span>{t(source.nameKey)}</span>
                    </div>
                  </td>
                  <td className="px-3 py-3">
                    <DataSourceBadge type={getTypeDisplay(source.type)} size="sm" />
                  </td>
                  <td className="px-3 py-3 text-muted/80 max-w-[240px] truncate" title={t(source.sourceKey)}>
                    {t(source.sourceKey)}
                  </td>
                  <td className="px-3 py-3 font-mono text-primary text-right font-medium">
                    {source.records > 0 ? source.records.toLocaleString() : '—'}
                  </td>
                  <td className="px-3 py-3 font-mono text-primary text-right font-medium">
                    {source.crops > 0 ? source.crops : 'N/A'}
                  </td>
                  <td className="px-3 py-3">
                    <span className={`px-2 py-0.5 rounded-full text-[10px] font-mono ${
                      source.type === 'simulated' || source.type.includes('simulated') ? 'bg-amber-500/20 text-amber-300 border border-amber-500/30' :
                      source.type === 'rule-based (expert)' ? 'bg-emerald-500/20 text-emerald-300 border border-emerald-500/30' :
                      source.type === 'unavailable' ? 'bg-rose-500/20 text-rose-300 border border-rose-500/30' :
                      'bg-sky-500/20 text-sky-300 border border-sky-500/30'
                    }`}>
                      {source.type}
                    </span>
                  </td>
                  <td className="px-3 py-3 text-center">
                    <button
                      type="button"
                      onClick={() => setExpandedRow(isExpanded ? null : source.id)}
                      className="text-xs text-gold-400 hover:text-gold-300 font-medium px-2 py-1 rounded hover:bg-white/5 focus:outline-none focus-visible:ring-1 focus-visible:ring-gold-400"
                      aria-expanded={isExpanded}
                      aria-controls="dataset-source-details"
                      aria-label={`${isExpanded ? 'Collapse' : 'Expand'} details for ${t(source.nameKey)}`}
                    >
                      {isExpanded ? '▲ ' + (t('research.table.hideDetails') || 'Hide') : '▼ ' + (t('research.table.showDetails') || 'View')}
                    </button>
                  </td>
                </tr>
              )
            })}
          </tbody>
        </table>
      </div>

      {/* Expanded card detail view */}
      <AnimatePresence>
        {expandedRow && (
          <motion.div
            id="dataset-source-details"
            key={expandedRow}
            initial={{ opacity: 0, y: -6 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -6 }}
            className="p-4 rounded-xl border border-gold-500/20 bg-gold-950/20 glass-card-gold"
          >
            {(() => {
              const src = DATA_SOURCES.find((s) => s.id === expandedRow)
              if (!src) return null
              return (
                <div className="space-y-2">
                  <div className="flex items-center justify-between">
                    <h4 className="font-bold text-primary text-sm flex items-center gap-2">
                      <span>📄</span>
                      <span>{t(src.nameKey)}</span>
                    </h4>
                    <DataSourceBadge type={getTypeDisplay(src.type)} size="sm" />
                  </div>
                  <p className="text-sm text-primary/80">{t(src.descriptionKey)}</p>
                  <div className="flex flex-wrap gap-2 text-xs pt-1 border-t border-white/5">
                    <span className="px-2 py-0.5 rounded bg-white/5 text-muted/80">
                      {t('research.table.recordCount') || 'Records'}: <strong className="text-primary font-mono">{src.records > 0 ? src.records.toLocaleString() : 'N/A'}</strong>
                    </span>
                    <span className="px-2 py-0.5 rounded bg-white/5 text-muted/80">
                      {t('research.table.cropCoverage') || 'Crops'}: <strong className="text-primary font-mono">{src.crops > 0 ? src.crops + ' crops' : 'Global / Climatology'}</strong>
                    </span>
                    <span className="px-2 py-0.5 rounded bg-white/5 text-muted/80">
                      {t('research.table.source') || 'Origin'}: <strong className="text-primary">{t(src.sourceKey)}</strong>
                    </span>
                  </div>
                </div>
              )
            })()}
          </motion.div>
        )}
      </AnimatePresence>

      {sortedAndFilteredData.length === 0 && (
        <div className="text-center py-10 text-sm text-muted/60 glass-card">
          {t('research.table.noResults') || 'No datasets found for this filter.'}
        </div>
      )}
    </div>
  )
}

export default DataSourceTable