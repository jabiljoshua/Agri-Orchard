import { useState, useEffect } from 'react'
import { motion } from 'framer-motion'
import DistrictSelect from './DistrictSelect'
import VillageSelect from './VillageSelect'
import { STATIC_LOCATION_DATA, getPincodeForLocation, getCoordinatesForLocation } from '../../services/locationService'
import { useLanguage } from '../../context/LanguageContext'

const INDIAN_STATES = [
  'Tamil Nadu', 'Maharashtra', 'Karnataka', 'Uttar Pradesh', 'Andhra Pradesh',
  'Gujarat', 'Kerala', 'Punjab', 'Madhya Pradesh', 'Himachal Pradesh',
  'Jammu & Kashmir', 'West Bengal', 'Bihar', 'Telangana', 'Rajasthan', 'Odisha',
]

const INITIAL_FORM = {
  farmer_name: '',
  state_name: 'Tamil Nadu',
  district_name: '',
  village_name: '',
  pincode: '',
  latitude: '',
  longitude: '',
  area_acres: '',
}

export default function LandDetailsForm({ initialValues, onSubmit, onCancel, loading = false }) {
  const { t } = useLanguage()
  const [form, setForm] = useState(INITIAL_FORM)
  const [errors, setErrors] = useState({})

  useEffect(() => {
    if (initialValues) {
      setForm({
        farmer_name: initialValues.farmer_name || initialValues.farmerName || '',
        state_name: initialValues.state_name || initialValues.state || 'Tamil Nadu',
        district_name: initialValues.district_name || initialValues.district || '',
        village_name: initialValues.village_name || initialValues.village || '',
        pincode: initialValues.pincode || '',
        latitude: initialValues.latitude || '',
        longitude: initialValues.longitude || '',
        area_acres: initialValues.area_acres || initialValues.areaAcres || '',
      })
    }
  }, [initialValues])

  const handleChange = (field, value) => {
    setForm((prev) => {
      const updated = { ...prev, [field]: value }
      // Reset district and village if state changes
      if (field === 'state_name' && value !== prev.state_name) {
        updated.district_name = ''
        updated.village_name = ''
      }
      // Auto pincode & coordinates resolution on district change
      if (field === 'district_name' && value !== prev.district_name) {
        updated.village_name = ''
        const autoPin = getPincodeForLocation(value, '', updated.state_name)
        if (autoPin) updated.pincode = autoPin
        const coords = getCoordinatesForLocation(value, '', updated.state_name)
        if (coords.lat) updated.latitude = coords.lat
        if (coords.lng) updated.longitude = coords.lng
      }
      // Auto pincode & coordinates resolution on village change
      if (field === 'village_name' && value) {
        const autoPin = getPincodeForLocation(updated.district_name, value, updated.state_name)
        if (autoPin) updated.pincode = autoPin
        const coords = getCoordinatesForLocation(updated.district_name, value, updated.state_name)
        if (coords.lat) updated.latitude = coords.lat
        if (coords.lng) updated.longitude = coords.lng
      }
      return updated
    })
    setErrors((prev) => ({ ...prev, [field]: '', pincode: '' }))
  }

  const validate = () => {
    const errs = {}
    if (!form.state_name) errs.state_name = t('farmForm.errState')
    if (!form.district_name) errs.district_name = t('farmForm.errDistrict')
    if (!form.village_name) errs.village_name = t('landForm.errVillage')
    if (!form.area_acres || isNaN(form.area_acres) || parseFloat(form.area_acres) <= 0) {
      errs.area_acres = t('landForm.errArea')
    }
    if (form.pincode && !/^\d{6}$/.test(form.pincode)) {
      errs.pincode = t('landForm.errPincode')
    }
    setErrors(errs)
    return Object.keys(errs).length === 0
  }

  const handleSubmit = (e) => {
    e.preventDefault()
    if (!validate()) return

    const payload = {
      farmer_name: form.farmer_name || null,
      country: 'India',
      state_name: form.state_name,
      district_name: form.district_name,
      village_name: form.village_name,
      pincode: form.pincode || null,
      latitude: form.latitude ? parseFloat(form.latitude) : null,
      longitude: form.longitude ? parseFloat(form.longitude) : null,
      area_acres: parseFloat(form.area_acres),
    }

    if (onSubmit) {
      onSubmit(payload)
    }
  }

  return (
    <motion.form
      initial={{ opacity: 0, y: 10 }}
      animate={{ opacity: 1, y: 0 }}
      onSubmit={handleSubmit}
      className="bg-slate-900/90 border border-emerald-800/40 backdrop-blur-xl p-6 rounded-2xl shadow-xl space-y-6"
    >
      <div className="border-b border-emerald-800/30 pb-3 flex items-center justify-between">
        <div>
          <h3 className="text-lg font-bold text-emerald-100 flex items-center gap-2">
            <span className="w-2.5 h-2.5 rounded-full bg-emerald-400 animate-pulse"></span>
            {t('landForm.title')}
          </h3>
          <p className="text-xs text-slate-400 mt-0.5">
            {t('landForm.desc')}
          </p>
        </div>
      </div>

      {/* Farmer Name & Land Area */}
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
        <div>
          <label className="text-[11px] font-bold uppercase tracking-wider text-emerald-400/90 mb-1 block">
            {t('landForm.farmerName')}
          </label>
          <input
            type="text"
            placeholder="e.g. Rajesh Kumar"
            value={form.farmer_name}
            onChange={(e) => handleChange('farmer_name', e.target.value)}
            className="w-full px-3 py-2.5 rounded-xl border border-emerald-800/40 bg-slate-900/80 text-slate-100 placeholder-slate-500 focus:outline-none focus:border-emerald-500 text-sm"
          />
        </div>

        <div>
          <label className="text-[11px] font-bold uppercase tracking-wider text-emerald-400/90 mb-1 block">
            {t('landForm.totalArea')} <span className="text-rose-400">*</span>
          </label>
          <input
            type="number"
            step="0.1"
            min="0.1"
            placeholder="e.g. 5.5"
            value={form.area_acres}
            onChange={(e) => handleChange('area_acres', e.target.value)}
            className={`w-full px-3 py-2.5 rounded-xl border text-sm transition-all ${
              errors.area_acres
                ? 'border-rose-500 bg-rose-950/20 text-rose-200'
                : 'border-emerald-800/40 bg-slate-900/80 text-slate-100 placeholder-slate-500 focus:outline-none focus:border-emerald-500'
            }`}
          />
          {errors.area_acres && <p className="mt-1 text-[11px] text-rose-400 font-medium">{errors.area_acres}</p>}
        </div>
      </div>

      {/* Location Hierarchy Grid */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        {/* State Dropdown */}
        <div>
          <label className="text-[11px] font-bold uppercase tracking-wider text-emerald-400/90 mb-1 block">
            {t('landForm.state')} <span className="text-rose-400">*</span>
          </label>
          <select
            value={form.state_name}
            onChange={(e) => handleChange('state_name', e.target.value)}
            className="w-full px-3 py-2.5 rounded-xl border border-emerald-800/40 bg-slate-900/80 text-slate-100 text-sm focus:outline-none focus:border-emerald-500 cursor-pointer"
          >
            {INDIAN_STATES.map((st) => (
              <option key={st} value={st} className="bg-slate-900 text-slate-100">
                {st}
              </option>
            ))}
          </select>
          {errors.state_name && <p className="mt-1 text-[11px] text-rose-400 font-medium">{errors.state_name}</p>}
        </div>

        {/* District Dependent Dropdown */}
        <DistrictSelect
          state={form.state_name}
          value={form.district_name}
          onChange={(val) => handleChange('district_name', val)}
          error={errors.district_name}
          required={true}
          labelClass="text-[11px] font-bold uppercase tracking-wider text-emerald-400/90 mb-1 block"
          selectClass="w-full px-3 py-2.5 rounded-xl border border-emerald-800/40 bg-slate-900/80 text-slate-100 text-sm focus:outline-none focus:border-emerald-500 cursor-pointer"
        />

        {/* Village Dependent Dropdown */}
        <VillageSelect
          district={form.district_name}
          state={form.state_name}
          value={form.village_name}
          onChange={(val) => handleChange('village_name', val)}
          error={errors.village_name}
          required={true}
          labelClass="text-[11px] font-bold uppercase tracking-wider text-emerald-400/90 mb-1 block"
          selectClass="w-full px-3 py-2.5 rounded-xl border border-emerald-800/40 bg-slate-900/80 text-slate-100 text-sm focus:outline-none focus:border-emerald-500 cursor-pointer"
        />
      </div>

      {/* Auxiliary Coordinates & Pincode */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 pt-2 border-t border-emerald-800/20">
        <div>
          <label className="text-[11px] font-bold uppercase tracking-wider text-emerald-400/90 mb-1 block">
            {t('landForm.pincode')}
          </label>
          <input
            type="text"
            placeholder="e.g. 411001"
            value={form.pincode}
            onChange={(e) => handleChange('pincode', e.target.value)}
            className="w-full px-3 py-2 rounded-xl border border-emerald-800/40 bg-slate-900/80 text-slate-100 text-xs placeholder-slate-500 focus:outline-none focus:border-emerald-500"
          />
          {errors.pincode && <p className="mt-1 text-[11px] text-rose-400 font-medium">{errors.pincode}</p>}
        </div>

        <div>
          <label className="text-[11px] font-bold uppercase tracking-wider text-emerald-400/90 mb-1 block">
            {t('landForm.latitude')}
          </label>
          <input
            type="text"
            placeholder="e.g. 19.9975"
            value={form.latitude}
            onChange={(e) => handleChange('latitude', e.target.value)}
            className="w-full px-3 py-2 rounded-xl border border-emerald-800/40 bg-slate-900/80 text-slate-100 text-xs placeholder-slate-500 focus:outline-none focus:border-emerald-500"
          />
        </div>

        <div>
          <label className="text-[11px] font-bold uppercase tracking-wider text-emerald-400/90 mb-1 block">
            {t('landForm.longitude')}
          </label>
          <input
            type="text"
            placeholder="e.g. 73.7898"
            value={form.longitude}
            onChange={(e) => handleChange('longitude', e.target.value)}
            className="w-full px-3 py-2 rounded-xl border border-emerald-800/40 bg-slate-900/80 text-slate-100 text-xs placeholder-slate-500 focus:outline-none focus:border-emerald-500"
          />
        </div>
      </div>

      {/* Form Action Buttons */}
      <div className="flex items-center justify-end gap-3 pt-4 border-t border-emerald-800/30">
        {onCancel && (
          <button
            type="button"
            onClick={onCancel}
            className="px-4 py-2 rounded-xl text-xs font-semibold text-slate-400 hover:text-slate-200 transition-colors"
          >
            {t('landForm.cancel')}
          </button>
        )}
        <button
          type="submit"
          disabled={loading}
          className="px-6 py-2.5 rounded-xl text-xs font-bold bg-gradient-to-r from-emerald-500 to-teal-600 hover:from-emerald-400 hover:to-teal-500 text-slate-950 transition-all shadow-lg shadow-emerald-950/50 flex items-center gap-2 cursor-pointer disabled:opacity-50"
        >
          {loading ? (
            <>
              <svg className="animate-spin w-4 h-4 text-slate-950" fill="none" viewBox="0 0 24 24">
                <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4"></circle>
                <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8v8H4z"></path>
              </svg>
              <span>{t('landForm.saving')}</span>
            </>
          ) : (
            <span>{t('landForm.save')}</span>
          )}
        </button>
      </div>
    </motion.form>
  )
}
