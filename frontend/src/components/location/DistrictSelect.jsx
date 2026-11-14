import { useId, useState, useEffect } from 'react'
import { fetchDistricts } from '../../services/locationService'
import { useLanguage } from '../../context/LanguageContext'

export default function DistrictSelect({
  state = '',
  value = '',
  onChange,
  error = '',
  disabled = false,
  required = true,
  className = '',
  labelClass = 'text-[10px] font-bold uppercase tracking-widest text-muted/60 mb-1 block',
  selectClass = 'input-field',
  id,
}) {
  const { t } = useLanguage()
  const generatedId = useId()
  const selectId = id || `district-${generatedId}`
  const errorId = `${selectId}-error`
  const [districts, setDistricts] = useState([])
  const [loading, setLoading] = useState(false)

  useEffect(() => {
    let isMounted = true
    async function load() {
      setLoading(true)
      try {
        const list = await fetchDistricts(state)
        if (isMounted) setDistricts(list)
      } catch (err) {
        console.error('Error loading districts:', err)
      } finally {
        if (isMounted) setLoading(false)
      }
    }
    load()
    return () => {
      isMounted = false
    }
  }, [state])

  return (
    <div className={className}>
      <label htmlFor={selectId} className={labelClass}>
        {t('loc.district')} {required && '*'}
      </label>
      <select
        id={selectId}
        value={value}
        disabled={disabled || loading}
        onChange={(e) => onChange(e.target.value)}
        aria-invalid={error ? 'true' : undefined}
        aria-describedby={error ? errorId : undefined}
        className={`${selectClass} ${error ? 'border-rose-500/80' : ''}`}
      >
        <option value="" className="bg-[color:var(--surface-inset)] text-muted">
          {loading ? t('loc.loadingDistricts') : t('loc.selectDistrict')}
        </option>
        {districts.map((d) => (
          <option key={d} value={d} className="bg-[color:var(--surface-inset)] text-primary">
            {d}
          </option>
        ))}
      </select>
      {error && <p id={errorId} role="alert" className="mt-1 text-[10px] text-rose-400 font-medium">{error}</p>}
    </div>
  )
}
