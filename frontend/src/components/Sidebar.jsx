import { NavLink } from 'react-router-dom'

const NAV_ITEMS = [
  { to: '/', label: 'Dashboard', icon: '📊' },
  { to: '/farm-profile', label: 'Farm Profile', icon: '🌾' },
  { to: '/recommendations', label: 'Recommendations', icon: '🌟' },
  { to: '/analytics', label: 'Analytics', icon: '📈' },
  { to: '/disease-risk', label: 'Disease Risk', icon: '🛡️' },
  { to: '/settings', label: 'Settings', icon: '⚙️' },
]

export default function Sidebar() {
  return (
    <aside className="w-56 bg-olive-900/60 backdrop-blur-xl border-r border-white/5 flex flex-col shrink-0 h-screen sticky top-0">
      <div className="flex items-center gap-2.5 px-5 py-4 border-b border-white/5">
        <div className="w-8 h-8 rounded-lg flex items-center justify-center text-base" style={{ background: 'linear-gradient(135deg, #2D6A4F, #52B788)' }}>
          🌱
        </div>
        <div>
          <span className="text-sm font-extrabold text-cream-100 tracking-tight">Agri<span className="text-gold-400">Orchard</span></span>
        </div>
      </div>
      <nav className="flex-1 py-3 px-2 space-y-0.5 overflow-y-auto">
        {NAV_ITEMS.map((item) => (
          <NavLink
            key={item.to}
            to={item.to}
            end={item.to === '/'}
            className={({ isActive }) =>
              `flex items-center gap-3 px-3 py-2.5 rounded-lg text-sm font-medium transition-all duration-200 ${
                isActive
                  ? 'bg-green-700/30 text-gold-300 border border-green-600/20'
                  : 'text-cream-300/50 hover:text-cream-100 hover:bg-white/5'
              }`
            }
          >
            <span className="text-base">{item.icon}</span>
            <span>{item.label}</span>
          </NavLink>
        ))}
      </nav>
      <div className="px-4 py-3 border-t border-white/5">
        <div className="text-[10px] text-cream-300/20 font-medium tracking-wider uppercase">AgriOrchard AI v2.0</div>
      </div>
    </aside>
  )
}
