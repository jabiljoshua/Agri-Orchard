export default function LandConditionCard({ landDetails }) {
  if (!landDetails) return null

  const items = [
    { label: 'Latitude', value: landDetails.lat ? `${landDetails.lat.toFixed(4)}°` : '—' },
    { label: 'Longitude', value: landDetails.lon ? `${landDetails.lon.toFixed(4)}°` : '—' },
    { label: 'State', value: landDetails.state || '—' },
    { label: 'District', value: landDetails.district || '—' },
    { label: 'Village', value: landDetails.village || '—' },
    { label: 'Soil Type', value: landDetails.soilType ? landDetails.soilType.charAt(0).toUpperCase() + landDetails.soilType.slice(1) : '—' },
    { label: 'Soil pH', value: landDetails.soilPh || '—' },
    { label: 'Moisture', value: landDetails.moisture ? `${landDetails.moisture}%` : '—' },
    { label: 'Season', value: landDetails.season ? landDetails.season.charAt(0).toUpperCase() + landDetails.season.slice(1) : 'Any' },
  ]

  return (
    <div className="glass-card-green p-5">
      <p className="section-title">🏞️ Land Details</p>
      <div className="space-y-2">
        {items.map((item, i) => (
          <div key={i} className="flex justify-between items-center py-1.5 border-b border-white/5 last:border-0">
            <span className="text-xs text-primary/70 font-medium">{item.label}</span>
            <span className="text-xs font-bold text-primary/90">{item.value}</span>
          </div>
        ))}
      </div>
    </div>
  )
}
