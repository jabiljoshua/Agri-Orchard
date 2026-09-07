import { useState, useEffect } from 'react'
import { motion } from 'framer-motion'
import DistrictSelect from '../location/DistrictSelect'
import VillageSelect from '../location/VillageSelect'
import SeasonSelect from '../common/SeasonSelect'
import { getPincodeForLocation, getCoordinatesForLocation } from '../../services/locationService'
import { useLanguage } from '../../context/LanguageContext'
import FarmMapSelector from './FarmMapSelector'

const STATE_KEYS = [
  { key: 'andhraPradesh', en: 'Andhra Pradesh' },
  { key: 'arunachalPradesh', en: 'Arunachal Pradesh' },
  { key: 'assam', en: 'Assam' },
  { key: 'bihar', en: 'Bihar' },
  { key: 'chhattisgarh', en: 'Chhattisgarh' },
  { key: 'goa', en: 'Goa' },
  { key: 'gujarat', en: 'Gujarat' },
  { key: 'haryana', en: 'Haryana' },
  { key: 'himachalPradesh', en: 'Himachal Pradesh' },
  { key: 'jharkhand', en: 'Jharkhand' },
  { key: 'karnataka', en: 'Karnataka' },
  { key: 'kerala', en: 'Kerala' },
  { key: 'madhyaPradesh', en: 'Madhya Pradesh' },
  { key: 'maharashtra', en: 'Maharashtra' },
  { key: 'manipur', en: 'Manipur' },
  { key: 'meghalaya', en: 'Meghalaya' },
  { key: 'mizoram', en: 'Mizoram' },
  { key: 'nagaland', en: 'Nagaland' },
  { key: 'odisha', en: 'Odisha' },
  { key: 'punjab', en: 'Punjab' },
  { key: 'rajasthan', en: 'Rajasthan' },
  { key: 'sikkim', en: 'Sikkim' },
  { key: 'tamilNadu', en: 'Tamil Nadu' },
  { key: 'telangana', en: 'Telangana' },
  { key: 'tripura', en: 'Tripura' },
  { key: 'uttarPradesh', en: 'Uttar Pradesh' },
  { key: 'uttarakhand', en: 'Uttarakhand' },
  { key: 'westBengal', en: 'West Bengal' },
  { key: 'delhi', en: 'Delhi' },
  { key: 'jammuKashmir', en: 'Jammu & Kashmir' },
  { key: 'ladakh', en: 'Ladakh' },
]

const SOIL_TYPES = ['alluvial', 'black', 'red', 'laterite', 'sandy', 'loamy', 'clay', 'sandy_loam', 'clay_loam']
const IRRIGATION_TYPES = ['drip', 'sprinkler', 'flood', 'rainfed', 'furrow']
const WATER_SOURCES = ['borewell', 'canal', 'river', 'tank', 'other']
const AREA_UNITS = [
  { value: 'acres', key: 'farmProfile.areaUnitAcres' },
  { value: 'hectares', key: 'farmProfile.areaUnitHectares' },
  { value: 'sq_m', key: 'farmProfile.areaUnitSqM' },
]

const INITIAL = {
  farm_name: '',
  village: '',
  district: '',
  state: '',
  pincode: '',
  latitude: '',
  longitude: '',
  land_area: '',
  area_unit: 'acres',
  soil_type: '',
  irrigation_type: '',
  water_source: '',
  previous_crop: '',
  preferred_season: '',
  notes: '',
  polygon_coordinates: null,
  perimeter: null,
}

export default function FarmForm({ initialData, onSubmit, onCancel, loading }) {
  const { t } = useLanguage()
  const [form, setForm] = useState(INITIAL)
  const [errors, setErrors] = useState({})
  const [touched, setTouched] = useState({})

  useEffect(() => {
    if (initialData) {
      setForm({
        farm_name: initialData.farm_name || initialData.name || '',
        village: initialData.village || '',
        district: initialData.district || '',
        state: initialData.state || '',
        pincode: initialData.pincode || '',
        latitude: initialData.latitude || '',
        longitude: initialData.longitude || '',
        land_area: initialData.land_area || '',
        area_unit: initialData.area_unit || 'acres',
        soil_type: initialData.soil_type || '',
        irrigation_type: initialData.irrigation_type || '',
        water_source: initialData.water_source || '',
        previous_crop: initialData.previous_crop || '',
        preferred_season: initialData.preferred_season || '',
        notes: initialData.notes || '',
        polygon_coordinates: initialData.polygon_coordinates || null,
        perimeter: initialData.perimeter || null,
      })
    } else {
      setForm(INITIAL)
    }
    setErrors({})
    setTouched({})
  }, [initialData])

  const update = (field, value) => {
    setForm((prev) => ({ ...prev, [field]: value }))
    if (touched[field]) {
      setErrors((prev) => ({ ...prev, [field]: '' }))
    }
  }

  const blur = (field) => {
    setTouched((prev) => ({ ...prev, [field]: true }))
    validateField(field)
  }

  const validateField = (field) => {
    const value = form[field]
    let error = ''

    switch (field) {
      case 'farm_name':
        if (!value?.trim()) error = t('farmProfile.errFarmName')
        break
      case 'state':
        if (!value) error = t('farmForm.errState')
        break
      case 'district':
        if (!value) error = t('farmForm.errDistrict')
        break
      case 'pincode':
        if (value && !/^\d{6}$/.test(value)) error = t('farmProfile.errPincode')
        break
      case 'latitude':
        if (value && (isNaN(value) || value < -90 || value > 90)) error = t('farmProfile.errLat')
        break
      case 'longitude':
        if (value && (isNaN(value) || value < -180 || value > 180)) error = t('farmProfile.errLng')
        break
      case 'land_area':
        if (!value || isNaN(value) || Number(value) <= 0) error = t('farmProfile.errArea')
        break
      case 'soil_type':
        if (!value) error = t('farmProfile.errSoilType')
        break
      case 'irrigation_type':
        if (!value) error = t('farmProfile.errIrrigationType')
        break
      case 'preferred_season':
        if (!value) error = t('farmProfile.errSeason')
        break
      default:
        break
    }

    setErrors((prev) => ({ ...prev, [field]: error }))
    return !error
  }

  const validate = () => {
    const fields = [
      'farm_name', 'state', 'district', 'pincode', 'latitude', 'longitude',
      'land_area', 'soil_type', 'irrigation_type', 'preferred_season'
    ]
    let valid = true
    const newErrors = {}

    fields.forEach((field) => {
      const value = form[field]
      let error = ''

      switch (field) {
        case 'farm_name':
          if (!value?.trim()) error = t('farmProfile.errFarmName')
          break
        case 'state':
          if (!value) error = t('farmForm.errState')
          break
        case 'district':
          if (!value) error = t('farmForm.errDistrict')
          break
        case 'pincode':
          if (value && !/^\d{6}$/.test(value)) error = t('farmProfile.errPincode')
          break
        case 'latitude':
          if (value && (isNaN(value) || value < -90 || value > 90)) error = t('farmProfile.errLat')
          break
        case 'longitude':
          if (value && (isNaN(value) || value < -180 || value > 180)) error = t('farmProfile.errLng')
          break
        case 'land_area':
          if (!value || isNaN(value) || Number(value) <= 0) error = t('farmProfile.errArea')
          break
        case 'soil_type':
          if (!value) error = t('farmProfile.errSoilType')
          break
        case 'irrigation_type':
          if (!value) error = t('farmProfile.errIrrigationType')
          break
        case 'preferred_season':
          if (!value) error = t('farmProfile.errSeason')
          break
        default:
          break
      }

      if (error) {
        valid = false
        newErrors[field] = error
      }
    })

    setErrors(newErrors)
    setTouched(fields.reduce((acc, f) => ({ ...acc, [f]: true }), {}))
    return valid
  }

  const handleSubmit = (e) => {
    e.preventDefault()
    if (!validate()) return

    const payload = {
      farm_name: form.farm_name.trim() || null,
      village: form.village || null,
      district: form.district || null,
      state: form.state || null,
      pincode: form.pincode || null,
      latitude: form.latitude ? parseFloat(form.latitude) : null,
      longitude: form.longitude ? parseFloat(form.longitude) : null,
      land_area: parseFloat(form.land_area),
      area_unit: form.area_unit,
      soil_type: form.soil_type,
      irrigation_type: form.irrigation_type,
      water_source: form.water_source || null,
      previous_crop: form.previous_crop?.trim() || null,
      preferred_season: form.preferred_season,
      notes: form.notes?.trim() || null,
      polygon_coordinates: form.polygon_coordinates,
      perimeter: form.perimeter ? parseFloat(form.perimeter) : null,
    }

    onSubmit(payload)
  }

  const handleDistrictChange = (val) => {
    const autoPin = getPincodeForLocation(val, '', form.state)
    const coords = getCoordinatesForLocation(val, '', form.state)
    setForm((prev) => ({
      ...prev,
      district: val,
      village: '',
      pincode: autoPin || prev.pincode,
      latitude: coords.lat || prev.latitude,
      longitude: coords.lng || prev.longitude,
    }))
    setErrors((prev) => ({ ...prev, district: '', village: '' }))
  }

  const handleVillageChange = (val) => {
    const autoPin = getPincodeForLocation(form.district, val, form.state)
    const coords = getCoordinatesForLocation(form.district, val, form.state)
    setForm((prev) => ({
      ...prev,
      village: val,
      pincode: autoPin || prev.pincode,
      latitude: coords.lat || prev.latitude,
      longitude: coords.lng || prev.longitude,
    }))
    setErrors((prev) => ({ ...prev, village: '' }))
  }

  return (
    <form onSubmit={handleSubmit} className="space-y-6" noValidate>
      <Section title={t('farmProfile.farmName')}>
        <input
          type="text"
          placeholder="e.g., Green Valley Farm"
          value={form.farm_name}
          onChange={(e) => update('farm_name', e.target.value)}
          onBlur={() => blur('farm_name')}
          className={`input-field ${errors.farm_name && touched.farm_name ? 'border-rose-500/80' : ''}`}
        />
        {errors.farm_name && touched.farm_name && <Err msg={errors.farm_name} />}
      </Section>

      <Section title={t('farmForm.location')}>
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          <div>
            <label className="text-[10px] font-bold uppercase tracking-widest text-muted/60 mb-1 block">
              {t('farmForm.country')}
            </label>
            <input type="text" value="India" disabled className="input-field opacity-50" />
          </div>
          <div>
            <label className="text-[10px] font-bold uppercase tracking-widest text-muted/60 mb-1 block">
              {t('farmForm.state')} <span className="text-rose-400">*</span>
            </label>
            <select
              value={form.state}
              onChange={(e) => {
                update('state', e.target.value)
                update('district', '')
                update('village', '')
              }}
              onBlur={() => blur('state')}
              className={`input-field ${errors.state && touched.state ? 'border-rose-500/80' : ''}`}
            >
              <option value="">{t('farmForm.selectState')}</option>
              {STATE_KEYS.map((s) => (
                <option key={s.key} value={s.en}>{t(`stateNames.${s.key}`)}</option>
              ))}
            </select>
            {errors.state && touched.state && <Err msg={errors.state} />}
          </div>
          <DistrictSelect
            state={form.state}
            value={form.district}
            onChange={handleDistrictChange}
            error={errors.district && touched.district ? errors.district : ''}
            required={true}
          />
          <VillageSelect
            district={form.district}
            state={form.state}
            value={form.village}
            onChange={handleVillageChange}
            error={errors.village && touched.village ? errors.village : ''}
            required={false}
          />
          <div>
            <label className="text-[10px] font-bold uppercase tracking-widest text-muted/60 mb-1 block">
              {t('farmForm.pincode')} <span className="text-rose-400">*</span>
            </label>
            <input
              type="text"
              placeholder="e.g., 411001"
              value={form.pincode}
              onChange={(e) => update('pincode', e.target.value)}
              onBlur={() => blur('pincode')}
              className={`input-field ${errors.pincode && touched.pincode ? 'border-rose-500/80' : ''}`}
              maxLength={6}
            />
            {errors.pincode && touched.pincode && <Err msg={errors.pincode} />}
          </div>
          <div className="grid grid-cols-2 gap-2">
            <div>
              <label className="text-[10px] font-bold uppercase tracking-widest text-muted/60 mb-1 block">
                {t('farmForm.latitude')} <span className="text-muted/50">({t('farmForm.optional')})</span>
              </label>
              <input
                type="text"
                placeholder="e.g., 12.9716"
                value={form.latitude}
                onChange={(e) => update('latitude', e.target.value)}
                onBlur={() => blur('latitude')}
                className={`input-field ${errors.latitude && touched.latitude ? 'border-rose-500/80' : ''}`}
              />
              {errors.latitude && touched.latitude && <Err msg={errors.latitude} />}
            </div>
            <div>
              <label className="text-[10px] font-bold uppercase tracking-widest text-muted/60 mb-1 block">
                {t('farmForm.longitude')} <span className="text-muted/50">({t('farmForm.optional')})</span>
              </label>
              <input
                type="text"
                placeholder="e.g., 77.5946"
                value={form.longitude}
                onChange={(e) => update('longitude', e.target.value)}
                onBlur={() => blur('longitude')}
                className={`input-field ${errors.longitude && touched.longitude ? 'border-rose-500/80' : ''}`}
              />
              {errors.longitude && touched.longitude && <Err msg={errors.longitude} />}
            </div>
          </div>
        </div>
        <div className="text-[10px] text-muted/70 mt-1">{t('farmForm.noMap')}</div>
        <FarmMapSelector
          latitude={form.latitude}
          longitude={form.longitude}
          land_area={form.land_area}
          area_unit={form.area_unit}
          polygon_coordinates={form.polygon_coordinates}
          perimeter={form.perimeter}
          onMapDataChange={(data) => {
            Object.keys(data).forEach(key => update(key, data[key]))
          }}
          disabled={loading}
        />
      </Section>

      <Section title={t('farmForm.farmDetails')}>
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          <div>
            <label className="text-[10px] font-bold uppercase tracking-widest text-muted/60 mb-1 block">
              {t('farmProfile.landArea')} <span className="text-rose-400">*</span>
            </label>
            <input
              type="number"
              step="0.01"
              min="0.01"
              placeholder="e.g., 5.5"
              value={form.land_area}
              onChange={(e) => update('land_area', e.target.value)}
              onBlur={() => blur('land_area')}
              className={`input-field ${errors.land_area && touched.land_area ? 'border-rose-500/80' : ''}`}
            />
            {errors.land_area && touched.land_area && <Err msg={errors.land_area} />}
          </div>
          <div>
            <label className="text-[10px] font-bold uppercase tracking-widest text-muted/60 mb-1 block">
              {t('farmProfile.areaUnit')} <span className="text-rose-400">*</span>
            </label>
            <select
              value={form.area_unit}
              onChange={(e) => update('area_unit', e.target.value)}
              className="input-field"
            >
              {AREA_UNITS.map((u) => (
                <option key={u.value} value={u.value}>{t(u.key)}</option>
              ))}
            </select>
          </div>
        </div>
      </Section>

      <Section title={t('farmForm.soilParams')}>
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          <div>
            <label className="text-[10px] font-bold uppercase tracking-widest text-muted/60 mb-1 block">
              {t('farmForm.soilType')} <span className="text-rose-400">*</span>
            </label>
            <select
              value={form.soil_type}
              onChange={(e) => update('soil_type', e.target.value)}
              onBlur={() => blur('soil_type')}
              className={`input-field ${errors.soil_type && touched.soil_type ? 'border-rose-500/80' : ''}`}
            >
              <option value="">{t('farmForm.selectType')}</option>
              {SOIL_TYPES.map((ty) => (
                <option key={ty} value={ty}>{t(`soilType.${ty}`)}</option>
              ))}
            </select>
            {errors.soil_type && touched.soil_type && <Err msg={errors.soil_type} />}
          </div>
        </div>
      </Section>

      <Section title={t('farmForm.irrigation')}>
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
          <div>
            <label className="text-[10px] font-bold uppercase tracking-widest text-muted/60 mb-1 block">
              {t('farmForm.type')} <span className="text-rose-400">*</span>
            </label>
            <select
              value={form.irrigation_type}
              onChange={(e) => update('irrigation_type', e.target.value)}
              onBlur={() => blur('irrigation_type')}
              className={`input-field ${errors.irrigation_type && touched.irrigation_type ? 'border-rose-500/80' : ''}`}
            >
              <option value="">{t('farmForm.selectType')}</option>
              {IRRIGATION_TYPES.map((ty) => (
                <option key={ty} value={ty}>{t(`irrigationType.${ty}`)}</option>
              ))}
            </select>
            {errors.irrigation_type && touched.irrigation_type && <Err msg={errors.irrigation_type} />}
          </div>
          <div>
            <label className="text-[10px] font-bold uppercase tracking-widest text-muted/60 mb-1 block">
              {t('farmForm.waterSource')}
            </label>
            <select
              value={form.water_source}
              onChange={(e) => update('water_source', e.target.value)}
              className="input-field"
            >
              <option value="">{t('farmForm.selectSource')}</option>
              {WATER_SOURCES.map((ty) => (
                <option key={ty} value={ty}>{t(`waterSource.${ty}`)}</option>
              ))}
            </select>
          </div>
        </div>
      </Section>

      <Section title={t('farmProfile.previousCrop')}>
        <input
          type="text"
          placeholder="e.g., Paddy, Sugarcane"
          value={form.previous_crop}
          onChange={(e) => update('previous_crop', e.target.value)}
          className="input-field"
        />
      </Section>

      <Section title={t('farmProfile.preferredSeason')}>
        <SeasonSelect
          value={form.preferred_season}
          onChange={(val) => update('preferred_season', val)}
          error={errors.preferred_season && touched.preferred_season ? errors.preferred_season : ''}
          required={true}
          selectClass={`input-field ${errors.preferred_season && touched.preferred_season ? 'border-rose-500/80' : ''}`}
        />
        {errors.preferred_season && touched.preferred_season && <Err msg={errors.preferred_season} />}
      </Section>

      <Section title={t('farmProfile.notes')}>
        <textarea
          rows={3}
          placeholder="Any additional notes about your farm..."
          value={form.notes}
          onChange={(e) => update('notes', e.target.value)}
          className="input-field resize-y min-h-[80px]"
        />
      </Section>

      {Object.keys(errors).some((k) => errors[k] && touched[k]) && (
        <div className="p-3 rounded-xl bg-terracotta-500/10 border border-terracotta-500/20 text-xs text-terracotta-400">
          {t('farmForm.fixFields')}
        </div>
      )}

      <div className="flex items-center gap-3 pt-2">
        <motion.button
          type="submit"
          disabled={loading}
          whileHover={{ scale: 1.01 }}
          whileTap={{ scale: 0.98 }}
          className="btn-primary flex-1"
        >
          {loading ? t('farmForm.saving') : initialData ? t('farmForm.update') : t('farmForm.create')}
        </motion.button>
        {onCancel && (
          <motion.button
            type="button"
            onClick={onCancel}
            whileHover={{ scale: 1.01 }}
            whileTap={{ scale: 0.98 }}
            className="flex-1 px-6 py-3 rounded-xl font-semibold text-sm text-muted/80 bg-white/5 border border-white/10 hover:bg-white/10 transition-colors"
          >
            {t('landForm.cancel')}
          </motion.button>
        )}
      </div>
    </form>
  )
}

function Section({ title, children }) {
  return (
    <div>
      <div className="text-[10px] font-bold uppercase tracking-widest text-muted/60 mb-2">{title}</div>
      {children}
    </div>
  )
}

function Err({ msg }) {
  return <div className="text-[10px] text-terracotta-400 mt-0.5">{msg}</div>
}