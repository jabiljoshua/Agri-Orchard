import { useState, useEffect } from 'react'
import { motion } from 'framer-motion'
import FarmProfileForm from '../components/FarmProfileForm'
import { createFarmProfile, getFarmProfile, updateFarmProfile } from '../services/api'

export default function FarmProfile({ farmId, onFarmUpdate }) {
  const [existing, setExisting] = useState(null)
  const [currentFarmId, setCurrentFarmId] = useState(farmId)
  const [loading, setLoading] = useState(false)
  const [saved, setSaved] = useState(false)
  const [error, setError] = useState(null)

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
      if (currentFarmId) {
        await updateFarmProfile(currentFarmId, data)
      } else {
        const created = await createFarmProfile(data)
        setCurrentFarmId(created.farm_id)
        localStorage.setItem('agri_selected_farm', created.farm_id)
      }
      setSaved(true)
      onFarmUpdate?.()
      if (currentFarmId) {
        await loadExisting(currentFarmId)
      }
    } catch (e) {
      setError(e.message)
    }
    setLoading(false)
  }

  return (
    <motion.div initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }} className="max-w-2xl">
      <div className="mb-5">
        <h1 className="text-lg font-extrabold text-cream-100">{currentFarmId ? 'Edit Farm Profile' : 'Create Farm Profile'}</h1>
        <p className="text-xs text-cream-300/40 mt-0.5">Enter your farm location and soil details. No map needed.</p>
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
    </motion.div>
  )
}
