import { useState, useEffect, useCallback } from 'react'
import { motion } from 'framer-motion'
import { useNavigate } from 'react-router-dom'
import FarmCard from '../components/farm/FarmCard'
import FarmForm from '../components/farm/FarmForm'
import FarmSkeletonCard from '../components/farm/FarmSkeletonCard'
import EmptyState from '../components/common/EmptyState'
import ErrorBanner from '../components/common/ErrorBanner'
import LoadingSpinner from '../components/common/LoadingSpinner'
import ConfirmDialog from '../components/common/ConfirmDialog'
import {
  createFarm,
  getMyFarms,
  updateFarm,
  deleteFarm,
  activateFarm,
} from '../services/farmApi'
import { useLanguage } from '../context/LanguageContext'

export default function FarmProfile({ onFarmUpdate }) {
  const { t } = useLanguage()
  const navigate = useNavigate()
  const [farms, setFarms] = useState([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState(null)
  const [deletingId, setDeletingId] = useState(null)
  const [showForm, setShowForm] = useState(false)
  const [editingFarm, setEditingFarm] = useState(null)
  const [submitting, setSubmitting] = useState(false)
  const [formError, setFormError] = useState(null)
  const [activatingId, setActivatingId] = useState(null)
  const [deleteDialog, setDeleteDialog] = useState({ isOpen: false, farm: null })

  const loadFarms = useCallback(async () => {
    setLoading(true)
    setError(null)
    try {
      const res = await getMyFarms()
      setFarms(res.farms || res.data || res || [])
    } catch (e) {
      setError(e.message || t('farmProfile.errorLoad'))
      console.error('Load farms error:', e)
    }
    setLoading(false)
  }, [t])

  useEffect(() => {
    loadFarms()
  }, [loadFarms])

  const handleCreate = () => {
    setEditingFarm(null)
    setFormError(null)
    setShowForm(true)
  }

  const handleEdit = (farm) => {
    setEditingFarm(farm)
    setFormError(null)
    setShowForm(true)
  }

  const handleView = (farm) => {
    navigate('/recommendations', { state: { farmId: farm.farm_id || farm.id } })
  }

  const handleUseForRecommendation = (farm) => {
    navigate('/recommendations', { state: { farmId: farm.farm_id || farm.id, farmData: farm } })
  }

  const handleActivate = async (farm) => {
    const farmId = farm.farm_id || farm.id
    setActivatingId(farmId)
    setError(null)
    try {
      await activateFarm(farmId)
      await loadFarms()
      onFarmUpdate?.()
    } catch (e) {
      setError(e.message || t('farmProfile.errorActivate') || 'Failed to activate farm')
    }
    setActivatingId(null)
  }

  const handleDelete = (farm) => {
    setDeleteDialog({ isOpen: true, farm })
  }

  const handleDeleteConfirm = async () => {
    const { farm } = deleteDialog
    if (!farm) return
    const farmId = farm.farm_id || farm.id
    setDeleteDialog({ isOpen: false, farm: null })
    setDeletingId(farmId)
    setError(null)
    try {
      await deleteFarm(farmId)
      setFarms((prev) => prev.filter((f) => (f.farm_id || f.id) !== farmId))
      onFarmUpdate?.()
    } catch (e) {
      setError(e.message || t('farmProfile.errorDelete'))
    }
    setDeletingId(null)
  }

  const handleDeleteCancel = () => {
    setDeleteDialog({ isOpen: false, farm: null })
  }

  const handleFormSubmit = async (data) => {
    setSubmitting(true)
    setFormError(null)
    try {
      let result
      if (editingFarm) {
        const farmId = editingFarm.farm_id || editingFarm.id
        result = await updateFarm(farmId, data)
      } else {
        result = await createFarm(data)
      }
      setShowForm(false)
      setEditingFarm(null)
      await loadFarms()
      onFarmUpdate?.()
    } catch (e) {
      setFormError(e.message || (editingFarm ? t('farmProfile.errorUpdate') : t('farmProfile.errorCreate')))
    }
    setSubmitting(false)
  }

  const handleFormCancel = () => {
    setShowForm(false)
    setEditingFarm(null)
    setFormError(null)
  }

  if (loading) {
    return (
      <motion.div initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }} className="space-y-4">
        <div className="flex items-center justify-between">
          <h1 className="text-lg font-extrabold text-primary">{t('farmProfile.dashboardTitle')}</h1>
        </div>
        <div className="grid grid-cols-1 items-start gap-4 sm:grid-cols-2 xl:grid-cols-3">
          {[1, 2, 3, 4].map((i) => (
            <FarmSkeletonCard key={i} />
          ))}
        </div>
      </motion.div>
    )
  }

  return (
    <motion.div initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }} className="space-y-5 max-w-7xl">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-lg font-extrabold text-primary">{t('farmProfile.dashboardTitle')}</h1>
          <p className="text-xs text-muted/70 mt-0.5">
            {farms.length === 0 ? t('farmProfile.noFarmsDesc') : t('farmProfile.savedCount', { n: farms.length })}
          </p>
        </div>
        <motion.button
          onClick={handleCreate}
          whileHover={{ scale: 1.02 }}
          whileTap={{ scale: 0.98 }}
          className="btn-gold whitespace-nowrap"
        >
          + {t('farmProfile.addFarm')}
        </motion.button>
      </div>

      {error && (
        <ErrorBanner
          message={error}
          onRetry={loadFarms}
        />
      )}

      {showForm ? (
        <motion.div
          initial={{ opacity: 0, y: 12 }}
          animate={{ opacity: 1, y: 0 }}
          exit={{ opacity: 0, y: -12 }}
          className="glass-card-green p-5"
        >
          <div className="flex items-center justify-between mb-4">
            <h2 className="text-base font-extrabold text-primary">
              {editingFarm ? t('farmProfile.editTitle') : t('farmProfile.createTitle')}
            </h2>
            <button
              onClick={handleFormCancel}
              className="text-muted/70 hover:text-primary transition-colors"
            >
              ✕
            </button>
          </div>
          {formError && (
            <div className="mb-4 p-3 rounded-xl bg-red-500/10 border border-red-500/20 text-xs text-red-400" role="alert">
              {formError}
            </div>
          )}
          <FarmForm
            initialData={editingFarm}
            onSubmit={handleFormSubmit}
            onCancel={handleFormCancel}
            loading={submitting}
          />
        </motion.div>
      ) : farms.length === 0 ? (
        <motion.div initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }} className="glass-card p-10">
          <EmptyState
            icon="🌱"
            title="farmProfile.noFarms"
            description="farmProfile.noFarmsDesc"
          />
          <motion.button
            onClick={handleCreate}
            whileHover={{ scale: 1.02 }}
            whileTap={{ scale: 0.98 }}
            className="btn-primary mt-6 w-full sm:w-auto"
          >
            + {t('farmProfile.addFirstFarm')}
          </motion.button>
        </motion.div>
      ) : (
        <div className="grid grid-cols-1 items-start gap-4 sm:grid-cols-2 xl:grid-cols-3">
          {farms.map((farm) => {
            const farmId = farm.farm_id || farm.id
            const isActive = farm.is_active === true
            return (
              <FarmCard
                key={farmId}
                farm={farm}
                onView={handleView}
                onEdit={handleEdit}
                onDelete={handleDelete}
                onUseForRecommendation={handleUseForRecommendation}
                onActivate={handleActivate}
                isDeleting={deletingId === farmId}
                isActivating={activatingId === farmId}
                isActive={isActive}
              />
            )
          })}
        </div>
      )}
      <ConfirmDialog
        isOpen={deleteDialog.isOpen}
        onClose={handleDeleteCancel}
        onConfirm={handleDeleteConfirm}
        title={t('farmProfile.deleteFarmBtn') || 'Delete Farm'}
        message={deleteDialog.farm
          ? t('farmProfile.confirmDeleteFarm', { name: deleteDialog.farm.farm_name || deleteDialog.farm.name || deleteDialog.farm.farm_id || deleteDialog.farm.id })
          : t('farmProfile.confirmDeleteFarm', { name: 'this farm' })}
        confirmText={t('farmProfile.deleteFarm') || 'Delete'}
        cancelText={t('common.cancel') || 'Cancel'}
        variant="danger"
        loading={deletingId === (deleteDialog.farm?.farm_id || deleteDialog.farm?.id)}
      />
    </motion.div>
  )
}