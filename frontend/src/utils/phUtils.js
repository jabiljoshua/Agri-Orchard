export function phTone(phClass, ph) {
  const c = (phClass || '').toLowerCase()
  if (c.includes('acidic')) return { text: 'text-orange-300', bg: 'bg-orange-500/15', border: 'border-orange-400/30', bar: 'bg-orange-400' }
  if (c.includes('alkaline')) return { text: 'text-sky-300', bg: 'bg-sky-500/15', border: 'border-sky-400/30', bar: 'bg-sky-400' }
  if (c.includes('neutral')) return { text: 'text-emerald-300', bg: 'bg-emerald-500/15', border: 'border-emerald-400/30', bar: 'bg-emerald-400' }
  if (ph == null) return { text: 'text-muted/60', bg: 'bg-white/5', border: 'border-white/10', bar: 'bg-white/20' }
  if (ph < 6.5) return { text: 'text-orange-300', bg: 'bg-orange-500/15', border: 'border-orange-400/30', bar: 'bg-orange-400' }
  if (ph > 7.5) return { text: 'text-sky-300', bg: 'bg-sky-500/15', border: 'border-sky-400/30', bar: 'bg-sky-400' }
  return { text: 'text-emerald-300', bg: 'bg-emerald-500/15', border: 'border-emerald-400/30', bar: 'bg-emerald-400' }
}

export function phScalePosition(ph) {
  const min = 4
  const max = 9
  if (ph == null || Number.isNaN(Number(ph))) return null
  const v = Math.min(max, Math.max(min, Number(ph)))
  return ((v - min) / (max - min)) * 100
}

export function formatPh(ph) {
  if (ph == null || Number.isNaN(Number(ph))) return '-'
  return Number(ph).toFixed(2).replace(/\.00$/, '.0').replace(/(\.\d)0$/, '$1')
}
