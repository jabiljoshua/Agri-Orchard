import React, { useId } from 'react'
import { useLanguage } from '../../context/LanguageContext'

export const SEASON_OPTIONS = [
  { value: 'Summer', key: 'season.summer' },
  { value: 'Winter', key: 'season.winter' },
  { value: 'Spring', key: 'season.spring' },
  { value: 'Rainy Season', key: 'season.rainy' },
]

export default function SeasonSelect({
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
  const selectId = id || `season-${generatedId}`
  const errorId = `${selectId}-error`

  return (
    <div className={className}>
      <label htmlFor={selectId} className={labelClass}>
        {t('season.label')} {required && <span className="text-rose-400">*</span>}
      </label>
      <select
        id={selectId}
        value={value}
        disabled={disabled}
        onChange={(e) => onChange(e.target.value)}
        aria-invalid={error ? 'true' : undefined}
        aria-describedby={error ? errorId : undefined}
        className={`${selectClass} ${error ? 'border-rose-500/80' : ''}`}
      >
        <option value="" className="bg-[color:var(--surface-inset)] text-muted">
          {t('season.select')}
        </option>
        {SEASON_OPTIONS.map((opt) => (
          <option key={opt.value} value={opt.value} className="bg-[color:var(--surface-inset)] text-primary">
            {t(opt.key)}
          </option>
        ))}
      </select>
      {error && <p id={errorId} role="alert" className="mt-1 text-[10px] text-rose-400 font-medium">{error}</p>}
    </div>
  )
}
