export const CATEGORY_COLORS = {
  cereal: { bg: 'bg-amber-900/30', text: 'text-amber-400', border: 'border-amber-500/30', bar: 'bg-amber-500' },
  pulse: { bg: 'bg-purple-900/30', text: 'text-purple-400', border: 'border-purple-500/30', bar: 'bg-purple-500' },
  oilseed: { bg: 'bg-orange-900/30', text: 'text-orange-400', border: 'border-orange-500/30', bar: 'bg-orange-500' },
  vegetable: { bg: 'bg-green-900/30', text: 'text-green-400', border: 'border-green-500/30', bar: 'bg-green-500' },
  fruit: { bg: 'bg-red-900/30', text: 'text-red-400', border: 'border-red-500/30', bar: 'bg-red-500' },
  cash_crop: { bg: 'bg-cyan-900/30', text: 'text-cyan-400', border: 'border-cyan-500/30', bar: 'bg-cyan-500' },
  spice: { bg: 'bg-pink-900/30', text: 'text-pink-400', border: 'border-pink-500/30', bar: 'bg-pink-500' },
}

export const CATEGORY_ICONS = {
  cereal: '🌾',
  pulse: '🫘',
  oilseed: '🌻',
  vegetable: '🥬',
  fruit: '🍎',
  cash_crop: '🏭',
  spice: '🌶️',
}

// Status color semantics used across the app:
//   green  → positive / healthy        amber → warning / uncertainty
//   red    → high risk / critical      blue  → neutral information
export const DEMAND_COLORS = {
  high: { bg: 'bg-green-500/15', text: 'text-green-300' },
  medium: { bg: 'bg-amber-500/15', text: 'text-amber-300' },
  low: { bg: 'bg-red-500/15', text: 'text-red-300' },
}

export const WATER_COLORS = {
  high: 'text-sky-400',
  moderate: 'text-teal-400',
  low: 'text-amber-400',
}

export const CONDITION_ICONS = {
  clear: '☀️',
  sunny: '☀️',
  partly_cloudy: '⛅',
  cloudy: '☁️',
  rainy: '🌧️',
  humid: '💧',
  hot: '🌡️',
  cool: '❄️',
  storm: '⛈️',
}

export function getSuitabilityColor(score) {
  if (score >= 75) return { bar: 'bg-green-500', text: 'text-green-400', bg: 'bg-green-500/15' }
  if (score >= 50) return { bar: 'bg-amber-500', text: 'text-amber-400', bg: 'bg-amber-500/15' }
  return { bar: 'bg-red-500', text: 'text-red-400', bg: 'bg-red-500/15' }
}

export function getScoreLabel(score) {
  if (score >= 80) return 'excellent'
  if (score >= 65) return 'good'
  if (score >= 45) return 'moderate'
  return 'low'
}

export function getCategoryLabel(t, category) {
  if (!category) return '—'
  const key = `category.${category.toLowerCase()}`
  const translated = t(key)
  return translated === key ? category : translated
}
