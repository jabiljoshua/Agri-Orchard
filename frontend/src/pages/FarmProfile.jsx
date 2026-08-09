import { useState, useEffect, useCallback } from 'react'
import { motion } from 'framer-motion'
import FarmProfileForm from '../components/FarmProfileForm'
import {
  createFarmProfile,
  getFarmProfile,
  updateFarmProfile,
  listFarmProfiles,
  deleteFarmProfile,
} from '../services/api'

export default function FarmProfile({ farmId, onFarmUpdate }) {
  const [existing, setExisting] = useState(null)
  const [currentFarmId, setCurrentFarmId] = useState(farmId)
  const [loading, setLoading] = useState(false)
  const [saved, setSaved] = useState(false)
  const [error, setError] = useState(null)
  const [profiles, setProfiles] = useState([])
  const [deleting, setDeleting] = useState(null)

  const loadProfiles = useCallback(async () => {
    try {
      const res = await listFarmProfiles()
      setProfiles(res.profiles || [])
    } catch (e) {
      console.error('Load profiles error:', e)
    }
  }, [])

  useEffect(() => {
    loadProfiles()
  }, [loadProfiles])

  useEffect(() => {
    if (farmId) {
      setCurrentFarmId(farmId)
      loadExisting(farmId)
    } else {
      setExisting(null)
      setCurrentFarmId(null)
    }
  }, [farmId])

  const loadExisting = async (id) => {
    try {
      const f = await getFarmProfile(id)
      setExisting(f)
    } catch (e) {
      console.error('Load error:', e)
    }
  }

  const handleSubmit = async (data) => {
    setLoading(true)
    setError(null)
    setSaved(false)
    try {
      let id = currentFarmId
      if (currentFarmId) {
        await updateFarmProfile(currentFarmId, data)
      } else {
        const created = await createFarmProfile(data)
        id = created.farm_id
        setCurrentFarmId(created.farm_id)
        localStorage.setItem('agri_selected_farm', created.farm_id)
      }
      setSaved(true)
      onFarmUpdate?.()
      await loadProfiles()
      if (id) await loadExisting(id)
    } catch (e) {
      setError(e.message)
    }
    setLoading(false)
  }

  const handleSelect = (id) => {
    localStorage.setItem('agri_selected_farm', id)
    setCurrentFarmId(id)
    onFarmUpdate?.()
    loadExisting(id)
  }

  const handleDelete = async (id) => {
    if (!window.confirm(`Delete farm profile ${id}? This cannot be undone.`)) return
    setDeleting(id)
    setError(null)
    try {
      await deleteFarmProfile(id)
      if (currentFarmId === id) {
        setCurrentFarmId(null)
        setExisting(null)
        localStorage.removeItem('agri_selected_farm')
      }
      await loadProfiles()
      onFarmUpdate?.()
    } catch (e) {
      setError(e.message)
    }
    setDeleting(null)
  }

  const activeId = currentFarmId || farmId

  return (
    <motion.div initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }} className="max-w-2xl">
      <div className="mb-5">
        <h1 className="text-lg font-extrabold text-primary">{currentFarmId ? 'Edit Farm Profile' : 'Create Farm Profile'}</h1>
        <p className="text-xs text-muted/70 mt-0.5">Enter your farm location and soil details. No map needed.</p>
      </div>

      {saved && (
        <div className="mb-4 p-3 rounded-xl bg-green-600/10 border border-green-500/20 text-xs text-green-400 font-medium">
          Farm profile {currentFarmId ? 'updated' : 'created'} successfully!
        </div>
      )}

      {error && (
        <div className="mb-4 p-3 rounded-xl bg-terracotta-500/10 border border-terracotta-500/20 text-xs text-terracotta-400">
          {error}
        </div>
      )}

      <div className="glass-card p-5">
        <FarmProfileForm initialData={existing} onSubmit={handleSubmit} loading={loading} />
      </div>

      <div className="glass-card p-5 mt-5">
        <div className="flex items-center justify-between mb-3">
          <h2 className="text-sm font-bold text-primary">Saved Profiles</h2>
          <span className="text-[10px] text-muted/70 uppercase tracking-wider">{profiles.length} saved</span>
        </div>

        {profiles.length === 0 ? (
          <p className="text-xs text-muted/70">No saved profiles yet — save one above and it will be listed here as history.</p>
        ) : (
          <ul className="space-y-2">
            {profiles.map((p) => {
              const active = p.farm_id === activeId
              return (
                <li
                  key={p.farm_id}
                  className={`flex items-center justify-between gap-3 p-3 rounded-xl border transition-colors ${
                    active ? 'border-gold-500/30 bg-gold-500/5' : 'border-white/10 bg-white/5'
                  }`}
                >
                  <div className="min-w-0">
                    <div className="flex items-center gap-2">
                      <span className="text-xs font-bold text-primary truncate">{p.farmer_name || p.farm_id}</span>
                      {active && <span className="badge text-[9px] text-gold-400 border border-gold-500/30">Active</span>}
                    </div>
                    <div className="text-[10px] text-muted/70 truncate">
                      {p.location?.district ? `${p.location.district}` : ''}
                      {p.location?.district && p.location?.state ? ', ' : ''}
                      {p.location?.state || ''} · {p.area_acres} acres
                    </div>
                    <div className="text-[9px] text-muted/60">
                      {p.updated_at ? `Updated ${new Date(p.updated_at).toLocaleDateString()}` : ''} · {p.farm_id}
                    </div>
                  </div>
                  <div className="flex items-center gap-1.5 shrink-0">
                    <button
                      onClick={() => handleSelect(p.farm_id)}
                      className="text-[10px] font-semibold py-1 px-2.5 rounded-lg bg-green-700/30 border border-green-600/20 text-primary hover:bg-green-700/50 transition-colors"
                    >
                      {active ? 'Reload' : 'Load'}
                    </button>
                    <button
                      onClick={() => handleDelete(p.farm_id)}
                      disabled={deleting === p.farm_id}
                      className="text-[10px] font-semibold py-1 px-2.5 rounded-lg bg-terracotta-500/10 border border-terracotta-500/20 text-terracotta-400 hover:bg-terracotta-500/20 transition-colors disabled:opacity-50"
                    >
                      {deleting === p.farm_id ? '...' : 'Delete'}
                    </button>
                  </div>
                </li>
              )
            })}
          </ul>
        )}
      </div>
    </motion.div>
  )
}
