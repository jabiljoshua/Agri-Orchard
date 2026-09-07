import React from 'react'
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
}) {
  const { t } = useLanguage()

  return (
    <div className={className}>
      <label className={labelClass}>
        {t('season.label')} {required && <span className="text-rose-400">*</span>}
      </label>
      <select
        value={value}
        disabled={disabled}
        onChange={(e) => onChange(e.target.value)}
        className={`${selectClass} ${error ? 'border-rose-500/80' : ''}`}
      >
        <option value="" className="bg-slate-900 text-slate-400">
          {t('season.select')}
        </option>
        {SEASON_OPTIONS.map((opt) => (
          <option key={opt.value} value={opt.value} className="bg-slate-900 text-slate-100">
            {t(opt.key)}
          </option>
        ))}
      </select>
      {error && <p className="mt-1 text-[10px] text-rose-400 font-medium">{error}</p>}
    </div>
  )
}
