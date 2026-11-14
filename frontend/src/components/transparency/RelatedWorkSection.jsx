import { useLanguage } from '../../context/LanguageContext'
import GlassCard from '../common/GlassCard'
import TechText from '../common/TechText'
import GlossaryTerm from '../common/GlossaryTerm'

const CATEGORY_KEYS = [
  'iotPrecision',
  'cropRec',
  'hybridMlRules',
  'xaiAgri',
  'multiAgent',
  'edgeSmart',
  'tsForecasting',
]

export default function RelatedWorkSection({ data }) {
  const { t } = useLanguage()

  const translatedCategories = t('research.relatedWork.categories')
  const categories = Array.isArray(translatedCategories)
    ? translatedCategories.map((cat, i) => ({ id: CATEGORY_KEYS[i], ...cat }))
    : data?.categories || []

  const translatedTable = t('research.relatedWork.comparisonTable')
  const headers = translatedTable?.headers || {}
  const rows = Array.isArray(data?.comparisonTable?.rows)
    ? data.comparisonTable.rows
    : Array.isArray(translatedTable?.rows)
      ? translatedTable.rows
      : []

  const noveltyStatement = t('research.relatedWork.noveltyStatement')
  const citationNote = t('research.relatedWork.citationNote')

  const renderCheck = (value) => {
    if (value === 'Yes') return <span className="text-green-400 font-mono">✓</span>
    if (value === 'Partial') return <span className="text-amber-400 font-mono">◐</span>
    return <span className="text-rose-400 font-mono">✗</span>
  }

  if (!categories.length || !rows.length) {
    return (
      <div className="p-4 rounded-xl bg-amber-950/30 border border-amber-500/30 text-xs text-amber-300">
        {t('research.relatedWork.status.empty')}
      </div>
    )
  }

  return (
    <div className="space-y-6">
      {/* Section Header */}
      <div className="flex items-center justify-between border-b border-white/5 pb-4">
        <div>
          <h3 className="font-bold text-primary text-base flex items-center gap-2">
            <span>📚</span>
            <span>{t('research.relatedWork.title')}</span>
          </h3>
          <p className="text-xs text-muted/70 mt-1">{t('research.relatedWork.subtitle')}</p>
        </div>
        <span className="px-2.5 py-1 text-xs font-bold rounded-full bg-sky-500/20 text-sky-300 border border-sky-500/30">
          Positioning
        </span>
      </div>

      {/* Citation Note */}
      <div className="p-3 rounded-xl bg-sky-950/30 border border-sky-500/30 text-xs text-sky-300">
        <span className="font-medium">ℹ️ </span>
        <span>{citationNote}</span>
      </div>

      {/* Categories Grid */}
      <GlassCard className="p-5 space-y-4">
        <h4 className="font-bold text-primary text-sm border-b border-white/5 pb-3">
          {t('research.relatedWork.categoriesHeading')}
        </h4>
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {categories.map((cat) => (
            <div key={cat.id} className="p-4 rounded-xl bg-white/[0.02] border border-white/5 space-y-3">
              <div className="flex items-start gap-2">
                <span className="text-xl flex-shrink-0">📄</span>
                <h5 className="font-bold text-primary text-xs leading-tight">{cat.title}</h5>
              </div>
                <p className="text-xs text-primary/80 leading-relaxed"><TechText text={cat.description} /></p>
                <div className="p-2.5 rounded bg-green-500/10 border border-green-500/20 space-y-1">
                  <span className="text-[10px] font-bold text-green-400 uppercase tracking-wider">
                    Agri Orchard Differentiation
                  </span>
                  <p className="text-xs text-primary/80 leading-relaxed"><TechText text={cat.differentiators} /></p>
                </div>
              <div className="space-y-1">
                <span className="text-[10px] font-bold text-amber-400 uppercase tracking-wider">Key References</span>
                <ul className="space-y-0.5 text-[11px] text-amber-300/80">
                  {(cat.citations || []).map((cite, cIdx) => (
                    <li key={cIdx} className="font-mono">{cite}</li>
                  ))}
                </ul>
              </div>
            </div>
          ))}
        </div>
      </GlassCard>

      {/* Comparison Table */}
      <GlassCard className="p-5 space-y-4">
        <div className="border-b border-white/5 pb-3">
          <h4 className="font-bold text-primary text-sm">{translatedTable?.title}</h4>
          <p className="text-xs text-muted/70">{translatedTable?.subtitle}</p>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full min-w-[760px] text-xs border-collapse" role="table" aria-label={translatedTable?.title || 'Related Work Comparison'}>
            <thead>
              <tr className="border-b border-white/10 bg-white/5 text-muted/70 font-semibold uppercase tracking-wider text-[11px]">
                <th scope="col" className="px-3 py-2.5 text-left">{headers.approach}</th>
                <th scope="col" className="px-3 py-2.5 text-center"><GlossaryTerm termKey="iotTelemetry">{headers.iotTelemetry}</GlossaryTerm></th>
                <th scope="col" className="px-3 py-2.5 text-center">{headers.forecasting}</th>
                <th scope="col" className="px-3 py-2.5 text-center">{headers.mlRecommendation}</th>
                <th scope="col" className="px-3 py-2.5 text-center">{headers.ruleBased}</th>
                <th scope="col" className="px-3 py-2.5 text-center">{headers.multiAgent}</th>
                <th scope="col" className="px-3 py-2.5 text-center">{headers.explainable}</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-white/5">
              {rows.map((row) => (
                <tr
                  key={row.name}
                  className={`hover:bg-white/[0.02] ${row.name === 'Agri Orchard' ? 'bg-green-500/[0.05]' : ''}`}
                >
                  <td className={`px-3 py-2.5 font-medium text-left ${row.name === 'Agri Orchard' ? 'text-green-400' : 'text-primary'}`}>
                    {row.name}
                  </td>
                  <td className="px-3 py-2.5 text-center">{renderCheck(row.iot)}</td>
                  <td className="px-3 py-2.5 text-center">{renderCheck(row.forecasting)}</td>
                  <td className="px-3 py-2.5 text-center">{renderCheck(row.ml)}</td>
                  <td className="px-3 py-2.5 text-center">{renderCheck(row.rules)}</td>
                  <td className="px-3 py-2.5 text-center">{renderCheck(row.agents)}</td>
                  <td className="px-3 py-2.5 text-center">{renderCheck(row.explainable)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        <p className="text-[10px] text-muted/60 flex items-center gap-1">
          <span className="text-green-400">✓</span> Yes
          <span className="text-amber-400 mx-1">◐</span> Partial
          <span className="text-rose-400">✗</span> No
        </p>
      </GlassCard>

      {/* Novelty Statement */}
      <div className="p-4 rounded-xl bg-green-950/30 border border-green-500/30" role="note">
        <div className="flex items-center gap-2 text-green-300 font-bold text-xs mb-2">
          <span>🎯</span>
          <span>Novelty Statement</span>
        </div>
        <p className="text-xs text-primary/80 leading-relaxed font-medium"><TechText text={noveltyStatement} /></p>
      </div>

      {/* Legend for citations */}
      <div className="p-3 rounded-xl bg-amber-950/30 border border-amber-500/30 text-xs text-amber-300">
        <span className="font-bold">📝 Citation Placeholders: </span>
        <span>
          All references marked with{' '}
          <code className="font-mono bg-black/30 px-1 rounded">[Citation needed: ...]</code> are placeholders.
          Verified citations from peer-reviewed literature should replace these before publication.
        </span>
      </div>
    </div>
  )
}
