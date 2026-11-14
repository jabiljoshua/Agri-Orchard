import { useState, useEffect, useRef } from 'react'
import { motion } from 'framer-motion'
import { useNavigate } from 'react-router-dom'
import CropCard from '../components/CropCard'
import CropDetailModal from '../components/CropDetailModal'
import SeasonSelect from '../components/common/SeasonSelect'
import PageHeader from '../components/common/PageHeader'
import PageSkeleton from '../components/common/PageSkeleton'
import EmptyState from '../components/common/EmptyState'
import ErrorBanner from '../components/common/ErrorBanner'
import { getRecommendations } from '../services/api'
import { useLanguage } from '../context/LanguageContext'
import { seasonLabel } from '../i18n/translations'

export default function CropRecommendations({ farmId }) {
  const { t } = useLanguage()
  const navigate = useNavigate()
  const [recs, setRecs] = useState(null)
  const [season, setSeason] = useState('Rainy Season')
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState(null)
  const [selectedCrop, setSelectedCrop] = useState(null)
  const requestIdRef = useRef(0)

  useEffect(() => {
    if (farmId) {
      fetchRecs(farmId, season || 'Rainy Season')
    } else {
      setLoading(false)
    }
  }, [farmId, season])

  useEffect(() => () => {
    requestIdRef.current += 1
  }, [])

  const fetchRecs = async (id, s) => {
    const requestId = ++requestIdRef.current
    setLoading(true)
    setError(null)
    try {
      const result = await getRecommendations(id, s || 'Rainy Season')
      if (requestId === requestIdRef.current) setRecs(result)
    } catch (e) {
      if (requestId !== requestIdRef.current) return
      console.error(e)
      setRecs(null)
      setError(e.message || t('common.errorTitle'))
    } finally {
      if (requestId === requestIdRef.current) setLoading(false)
    }
  }

  const handleSeasonChange = (s) => {
    setSeason(s)
  }

  if (!farmId) {
    return (
      <motion.div initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }} className="flex flex-col items-center justify-center h-64 text-center">
        <div className="text-4xl mb-3">🌟</div>
        <div className="text-lg font-bold text-primary mb-1">{t('recs.noFarm')}</div>
        <p className="text-sm text-muted/70 max-w-md mb-4">{t('recs.noFarmDesc')}</p>
        <button onClick={() => navigate('/farm-profile')} className="btn-primary">{t('recs.createFarm')}</button>
      </motion.div>
    )
  }

  return (
    <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} className="space-y-5">
      <PageHeader
        title={t('recs.title')}
        subtitle={recs ? t('recs.evaluated', { n: recs.total_crops_evaluated, season: seasonLabel(t, season) }) : t('recs.loading')}
        actions={
          <>
            <SeasonSelect
              value={season}
              onChange={handleSeasonChange}
              required={true}
              labelClass="hidden"
              selectClass="input-field text-xs py-1.5 px-3 w-40"
            />
            <button onClick={() => fetchRecs(farmId, season)} className="btn-primary text-xs py-2 px-4 !rounded-xl" disabled={loading || !season}>
              {loading ? t('recs.evaluating') : t('recs.get')}
            </button>
          </>
        }
      />

      {loading ? (
        <PageSkeleton cards={3} rows={3} showHeader={false} />
      ) : error ? (
        <ErrorBanner message={error} onRetry={() => fetchRecs(farmId, season)} />
      ) : recs?.recommendations?.length > 0 ? (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
          {recs.recommendations.map((crop, i) => (
            <CropCard key={crop.crop_id} crop={crop} rank={i + 1} onViewDetails={setSelectedCrop} />
          ))}
        </div>
      ) : (
        <EmptyState icon="🌟" title={t('recs.none')} description={t('recs.noneDesc')} />
      )}

      <CropDetailModal crop={selectedCrop} onClose={() => setSelectedCrop(null)} />
    </motion.div>
  )
}
