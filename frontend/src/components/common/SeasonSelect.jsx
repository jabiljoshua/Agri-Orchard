import React from 'react'

export const SEASON_OPTIONS = [
  { value: 'Summer', label: 'Summer' },
  { value: 'Winter', label: 'Winter' },
  { value: 'Spring', label: 'Spring' },
  { value: 'Rainy Season', label: 'Rainy Season' },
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
  return (
    <div className={className}>
      <label className={labelClass}>
        Season {required && <span className="text-rose-400">*</span>}
      </label>
      <select
        value={value}
        disabled={disabled}
        onChange={(e) => onChange(e.target.value)}
        className={`${selectClass} ${error ? 'border-rose-500/80' : ''}`}
      >
        <option value="" className="bg-slate-900 text-slate-400">
          Select season
        </option>
        {SEASON_OPTIONS.map((opt) => (
          <option key={opt.value} value={opt.value} className="bg-slate-900 text-slate-100">
            {opt.label}
          </option>
        ))}
      </select>
      {error && <p className="mt-1 text-[10px] text-rose-400 font-medium">{error}</p>}
    </div>
  )
}
