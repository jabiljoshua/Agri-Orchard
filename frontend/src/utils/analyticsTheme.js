export const CHART_COLORS = {
  primary: '#74C69D',
  primaryBright: '#95D5B2',
  teal: '#42C5D6',
  tealBright: '#7FDDE7',
  lavender: '#A78BFA',
  lavenderLight: '#C4B5FD',
  amber: '#E5B826',
  amberLight: '#F0D060',
  green: '#52B788',
  red: '#F87171',
  grid: 'rgba(149, 213, 178, 0.16)',
  axis: '#A7C4B0',
  axisStrong: '#D8F3DC',
  cursor: 'rgba(82, 183, 136, 0.12)',
  surfaceStroke: '#132418',
}

export const RISK_COLORS = {
  low: { color: '#4ADE80', bar: '#22C55E', soft: 'rgba(34, 197, 94, 0.16)', text: '#86EFAC', border: 'rgba(74, 222, 128, 0.35)' },
  moderate: { color: '#FBBF24', bar: '#F59E0B', soft: 'rgba(245, 158, 11, 0.16)', text: '#FCD34D', border: 'rgba(251, 191, 36, 0.35)' },
  high: { color: '#F87171', bar: '#EF4444', soft: 'rgba(239, 68, 68, 0.16)', text: '#FCA5A5', border: 'rgba(248, 113, 113, 0.35)' },
}

export const AXIS_TICK = { fill: CHART_COLORS.axis, fontSize: 12, fontWeight: 500 }
export const AXIS_TICK_STRONG = { fill: CHART_COLORS.axisStrong, fontSize: 12, fontWeight: 600 }
export const CHART_MARGIN = { top: 8, right: 24, bottom: 8, left: 8 }
export const HORIZONTAL_CHART_MARGIN = { top: 8, right: 28, bottom: 8, left: 8 }

export function getRiskStyle(level) {
  return RISK_COLORS[level] || RISK_COLORS.high
}

export function formatPercent(value) {
  const number = Number(value)
  if (!Number.isFinite(number)) return '—'
  return `${Math.round(number)}%`
}

export function formatTons(value) {
  const number = Number(value)
  if (!Number.isFinite(number)) return '—'
  return `${number.toFixed(1)} t/acre`
}

export function formatCurrency(value) {
  const number = Number(value)
  if (!Number.isFinite(number)) return '—'
  return `₹${new Intl.NumberFormat('en-IN', { maximumFractionDigits: 0 }).format(number)}`
}

export function formatCompactCurrency(value) {
  const number = Number(value)
  if (!Number.isFinite(number)) return '—'
  if (Math.abs(number) >= 10000000) return `₹${(number / 10000000).toFixed(1)}Cr`
  if (Math.abs(number) >= 100000) return `₹${(number / 100000).toFixed(1)}L`
  if (Math.abs(number) >= 1000) return `₹${(number / 1000).toFixed(0)}K`
  return `₹${Math.round(number)}`
}

export function formatRiskScore(value) {
  const number = Number(value)
  if (!Number.isFinite(number)) return '—'
  return `${Math.round(number)}/100`
}
