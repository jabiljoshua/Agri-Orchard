import { useState, useEffect } from 'react'
import { fetchVillages } from '../../services/locationService'
import { useLanguage } from '../../context/LanguageContext'

export default function VillageSelect({
  district = '',
  state = '',
  value = '',
  onChange,
  error = '',
  disabled = false,
  required = false,
  className = '',
  labelClass = 'text-[10px] font-bold uppercase tracking-widest text-muted/60 mb-1 block',
  selectClass = 'input-field',
}) {
  const { t } = useLanguage()
  const [villages, setVillages] = useState([])
  const [loading, setLoading] = useState(false)

  useEffect(() => {
    let isMounted = true
    if (!district) {
      setVillages([])
      return
    }
    async function load() {
      setLoading(true)
      try {
        const list = await fetchVillages(district, state)
        if (isMounted) setVillages(list)
      } catch (err) {
        console.error('Error loading villages:', err)
      } finally {
        if (isMounted) setLoading(false)
      }
    }
    load()
    return () => {
      isMounted = false
    }
  }, [district, state])

  const isDisabled = disabled || !district || loading

  return (
    <div className={className}>
      <label className={labelClass}>
        {t('loc.village')} {required && '*'}
      </label>
      <select
        value={value}
        disabled={isDisabled}
        onChange={(e) => onChange(e.target.value)}
        className={`${selectClass} ${error ? 'border-rose-500/80' : ''} ${
          isDisabled ? 'opacity-50 cursor-not-allowed' : ''
        }`}
      >
        <option value="" className="bg-slate-900 text-slate-400">
          {!district
            ? t('loc.selectDistrictFirst')
            : loading
            ? t('loc.loadingVillages')
            : t('loc.selectVillage')}
        </option>
        {villages.map((v) => (
          <option key={v} value={v} className="bg-slate-900 text-slate-100">
            {v}
          </option>
        ))}
      </select>
      {error && <p className="mt-1 text-[10px] text-rose-400 font-medium">{error}</p>}
    </div>
  )
}
