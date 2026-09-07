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

export const DEMAND_COLORS = {
  high: { bg: 'bg-green-50', text: 'text-green-700' },
  medium: { bg: 'bg-yellow-50', text: 'text-yellow-700' },
  low: { bg: 'bg-red-50', text: 'text-red-700' },
}

export const WATER_COLORS = {
  high: 'text-blue-600',
  moderate: 'text-cyan-600',
  low: 'text-teal-600',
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
  if (score >= 75) return { bar: 'bg-green-500', text: 'text-green-700', bg: 'bg-green-50' }
  if (score >= 50) return { bar: 'bg-yellow-500', text: 'text-yellow-700', bg: 'bg-yellow-50' }
  return { bar: 'bg-red-500', text: 'text-red-700', bg: 'bg-red-50' }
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
