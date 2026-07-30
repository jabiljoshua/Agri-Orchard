import { Link } from 'react-router-dom'

export default function Header({ farmName, location, farmList, selectedFarmId, onFarmChange }) {
  return (
    <header className="h-14 bg-olive-900/40 backdrop-blur-xl border-b border-white/5 flex items-center justify-between px-6 sticky top-0 z-40">
      <div className="flex items-center gap-3">
        {farmName ? (
          <>
            <span className="text-sm font-bold text-cream-100">{farmName}</span>
            {location && (
              <span className="text-xs text-cream-300/40 font-medium hidden sm:inline">
                {location}
              </span>
            )}
          </>
        ) : (
          <Link to="/farm-profile" className="text-xs text-gold-400/70 hover:text-gold-300 font-medium">
            + Set up your farm
          </Link>
        )}
      </div>

      <div className="flex items-center gap-3">
        {farmList && farmList.length > 1 && (
          <select
            value={selectedFarmId || ''}
            onChange={(e) => onFarmChange?.(e.target.value)}
            className="input-field text-xs py-1.5 px-2.5 w-auto max-w-[160px]"
          >
            {farmList.map((f) => (
              <option key={f.farm_id} value={f.farm_id}>
                {f.farmer_name || f.farm_id} — {f.location?.district || ''}
              </option>
            ))}
          </select>
        )}
        <div className="w-7 h-7 rounded-full bg-green-700/50 flex items-center justify-center text-xs text-cream-100 font-bold border border-green-500/20">
          F
        </div>
      </div>
    </header>
  )
}
