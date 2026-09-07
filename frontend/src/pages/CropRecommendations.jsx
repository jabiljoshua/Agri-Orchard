import { useState, useEffect } from 'react'
import { motion } from 'framer-motion'
import { useNavigate } from 'react-router-dom'
import CropCard from '../components/CropCard'
import CropDetailModal from '../components/CropDetailModal'
import SeasonSelect from '../components/common/SeasonSelect'
import { getRecommendations } from '../services/api'
import { useLanguage } from '../context/LanguageContext'
import { seasonLabel } from '../i18n/translations'

export default function CropRecommendations({ farmId }) {
  const { t } = useLanguage()
  const navigate = useNavigate()
  const [recs, setRecs] = useState(null)
  const [season, setSeason] = useState('Rainy Season')
  const [loading, setLoading] = useState(true)
  const [selectedCrop, setSelectedCrop] = useState(null)

  useEffect(() => {
    if (farmId) {
      fetchRecs(farmId, season || 'Rainy Season')
    } else {
      setLoading(false)
    }
  }, [farmId])

  const fetchRecs = async (id, s) => {
    setLoading(true)
    try {
      const result = await getRecommendations(id, s || 'Rainy Season')
      setRecs(result)
    } catch (e) {
      console.error(e)
    }
    setLoading(false)
  }

  const handleSeasonChange = (s) => {
    setSeason(s)
    if (farmId && s) fetchRecs(farmId, s)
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
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <h1 className="text-lg font-extrabold text-primary">{t('recs.title')}</h1>
          <p className="text-xs text-muted/70">
            {recs ? t('recs.evaluated', { n: recs.total_crops_evaluated, season: seasonLabel(t, season) }) : t('recs.loading')}
          </p>
        </div>
        <div className="flex items-end gap-2">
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
        </div>
      </div>

      {loading ? (
        <div className="flex items-center justify-center h-32">
          <div className="w-6 h-6 border-2 border-gold-400 border-t-transparent rounded-full animate-spin" />
        </div>
      ) : recs?.recommendations?.length > 0 ? (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
          {recs.recommendations.map((crop, i) => (
            <CropCard key={crop.crop_id} crop={crop} rank={i + 1} onViewDetails={setSelectedCrop} />
          ))}
        </div>
      ) : (
        <div className="text-center py-12 text-sm text-muted/60">{t('recs.none')}</div>
      )}

      <CropDetailModal crop={selectedCrop} onClose={() => setSelectedCrop(null)} />
    </motion.div>
  )
}
