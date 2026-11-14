import { useId, useState, useEffect } from 'react'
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
  id,
}) {
  const { t } = useLanguage()
  const generatedId = useId()
  const selectId = id || `village-${generatedId}`
  const errorId = `${selectId}-error`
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
      <label htmlFor={selectId} className={labelClass}>
        {t('loc.village')} {required && '*'}
      </label>
      <select
        id={selectId}
        value={value}
        disabled={isDisabled}
        onChange={(e) => onChange(e.target.value)}
        aria-invalid={error ? 'true' : undefined}
        aria-describedby={error ? errorId : undefined}
        className={`${selectClass} ${error ? 'border-rose-500/80' : ''} ${
          isDisabled ? 'opacity-50 cursor-not-allowed' : ''
        }`}
      >
        <option value="" className="bg-[color:var(--surface-inset)] text-muted">
          {!district
            ? t('loc.selectDistrictFirst')
            : loading
            ? t('loc.loadingVillages')
            : t('loc.selectVillage')}
        </option>
        {villages.map((v) => (
          <option key={v} value={v} className="bg-[color:var(--surface-inset)] text-primary">
            {v}
          </option>
        ))}
      </select>
      {error && <p id={errorId} role="alert" className="mt-1 text-[10px] text-rose-400 font-medium">{error}</p>}
    </div>
  )
}
