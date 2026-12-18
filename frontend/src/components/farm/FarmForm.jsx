import { useState, useEffect, useRef } from 'react'
import { motion } from 'framer-motion'
import DistrictSelect from '../location/DistrictSelect'
import VillageSelect from '../location/VillageSelect'
import SeasonSelect from '../common/SeasonSelect'
import {
  SUPPORTED_STATES,
  TAMIL_NADU_STATE,
  getPincodeForLocation,
  getCoordinatesForLocation,
} from '../../services/locationService'
import { fetchSoilPh } from '../../services/api'
import { phTone, formatPh } from '../../utils/phUtils'
import { useLanguage } from '../../context/LanguageContext'
import FarmMapSelector from './FarmMapSelector'
import { validatePolygon, convertAreaUnits } from '../../utils/measurementUtils'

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
  block: '',
  district: '',
  state: TAMIL_NADU_STATE,
  pincode: '',
  latitude: '',
  longitude: '',
  land_area: '',
  area_unit: 'acres',
  area_square_meters: null,
  area_acres: null,
  area_hectares: null,
  perimeter_meters: null,
  perimeter: null,
  soil_type: '',
  soil_ph: '',
  soil_ph_manual: false,
  irrigation_type: '',
  water_source: '',
  previous_crop: '',
  preferred_season: '',
  notes: '',
  polygon_coordinates: null,
}

export default function FarmForm({ initialData, onSubmit, onCancel, loading }) {
  const { t } = useLanguage()
  const [form, setForm] = useState(INITIAL)
  const [errors, setErrors] = useState({})
  const [touched, setTouched] = useState({})
  const [phLookup, setPhLookup] = useState({ loading: false, result: null, error: null })
  const formRef = useRef(null)

  const fieldId = (field) => `farm-${field}`
  const errorId = (field) => `farm-${field}-error`
  const fieldError = (field) => (errors[field] && touched[field] ? errors[field] : '')

  useEffect(() => {
    if (initialData) {
      setForm({
        farm_name: initialData.farm_name || initialData.name || '',
        village: initialData.village || '',
        block: initialData.block || '',
        district: initialData.district || '',
        state: TAMIL_NADU_STATE,
        pincode: initialData.pincode || '',
        latitude: initialData.latitude != null ? String(initialData.latitude) : '',
        longitude: initialData.longitude != null ? String(initialData.longitude) : '',
        land_area:
          initialData.land_area != null
            ? String(initialData.land_area)
            : initialData.area_acres != null
            ? String(initialData.area_acres)
            : '',
        area_unit: initialData.area_unit || 'acres',
        area_square_meters: initialData.area_square_meters || null,
        area_acres: initialData.area_acres || null,
        area_hectares: initialData.area_hectares || null,
        perimeter_meters: initialData.perimeter_meters || initialData.perimeter || null,
        perimeter: initialData.perimeter_meters || initialData.perimeter || null,
        soil_type: initialData.soil_type || '',
        soil_ph: initialData.soil_ph != null ? String(initialData.soil_ph) : (initialData.soil?.soil_ph != null ? String(initialData.soil.soil_ph) : ''),
        soil_ph_manual: initialData.ph_source === 'manual' || (!!(initialData.soil_ph ?? initialData.soil?.soil_ph) && !initialData.ph_source),
        irrigation_type: initialData.irrigation_type || '',
        water_source: initialData.water_source || '',
        previous_crop: initialData.previous_crop || '',
        preferred_season: initialData.preferred_season || '',
        notes: initialData.notes || '',
        polygon_coordinates: initialData.polygon_coordinates || null,
      })
    } else {
      setForm(INITIAL)
    }
    setErrors({})
    setTouched({})
    setPhLookup({ loading: false, result: null, error: null })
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

  useEffect(() => {
    if (form.soil_ph_manual) return
    if (!form.state || !form.district) {
      setPhLookup((prev) => ({ ...prev, result: null, loading: false }))
      return
    }
    let cancelled = false
    setPhLookup((prev) => ({ ...prev, loading: true, error: null }))
    const t = setTimeout(async () => {
      try {
        const res = await fetchSoilPh({ state: form.state, district: form.district, village: form.village || undefined, block: form.block || undefined })
        if (cancelled) return
        setPhLookup({ loading: false, result: res, error: null })
      } catch (e) {
        if (cancelled) return
        setPhLookup({ loading: false, result: null, error: e.message || 'lookup failed' })
      }
    }, 350)
    return () => { cancelled = true; clearTimeout(t) }
  }, [form.state, form.district, form.village, form.block, form.soil_ph_manual])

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
      case 'soil_ph':
        if (value !== '' && value !== null && value !== undefined) {
          const n = Number(value)
          if (Number.isNaN(n) || n < 0 || n > 14) error = 'Soil pH must be between 0 and 14'
        }
        break
      case 'irrigation_type':
        if (!value) error = t('farmProfile.errIrrigationType')
        break
      case 'preferred_season':
        if (!value) error = t('farmForm.errSeason')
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

    // Validate polygon coordinates if provided: must have at least 3 points
    if (form.polygon_coordinates && form.polygon_coordinates.length > 0) {
      const polyValidation = validatePolygon(form.polygon_coordinates)
      if (!polyValidation.isValid) {
        valid = false
        newErrors.polygon = polyValidation.error
      }
    }

    setErrors(newErrors)
    setTouched(fields.reduce((acc, f) => ({ ...acc, [f]: true }), {}))
    return valid
  }

  const handleSubmit = (e) => {
    e.preventDefault()
    if (!validate()) {
      requestAnimationFrame(() => {
        formRef.current?.querySelector('[aria-invalid="true"]')?.focus()
      })
      return
    }

    // Convert land_area to backend fields based on area_unit and convertAreaUnits
    const landArea = parseFloat(form.land_area)
    const converted = convertAreaUnits(landArea, form.area_unit)

    const area_acres = form.area_acres != null ? parseFloat(form.area_acres) : converted.acres
    const area_hectares = form.area_hectares != null ? parseFloat(form.area_hectares) : converted.hectares
    const area_square_meters = form.area_square_meters != null ? parseFloat(form.area_square_meters) : converted.sq_m
    const perimeter_meters = form.perimeter_meters != null
      ? parseFloat(form.perimeter_meters)
      : form.perimeter != null
      ? parseFloat(form.perimeter)
      : null

    const manualPh = form.soil_ph_manual && form.soil_ph !== '' && form.soil_ph !== null && form.soil_ph !== undefined
    const payload = {
      farm_name: form.farm_name.trim() || null,
      village: form.village || null,
      block: form.block?.trim() || null,
      district: form.district || null,
      state: form.state || null,
      pincode: form.pincode || null,
      latitude: form.latitude ? parseFloat(form.latitude) : null,
      longitude: form.longitude ? parseFloat(form.longitude) : null,
      area_acres,
      area_hectares,
      area_square_meters,
      perimeter_meters,
      soil_type: form.soil_type,
      soil_ph: manualPh ? parseFloat(form.soil_ph) : null,
      irrigation_type: form.irrigation_type,
      water_source: form.water_source || null,
      previous_crop: form.previous_crop?.trim() || null,
      preferred_season: form.preferred_season,
      notes: form.notes?.trim() || null,
      polygon_coordinates: form.polygon_coordinates,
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
    <form ref={formRef} onSubmit={handleSubmit} className="space-y-6" noValidate>
      <Section title={t('farmProfile.farmName')} htmlFor={fieldId('farm_name')}>
        <input
          id={fieldId('farm_name')}
          type="text"
          placeholder="e.g., Green Valley Farm"
          value={form.farm_name}
          onChange={(e) => update('farm_name', e.target.value)}
          onBlur={() => blur('farm_name')}
          aria-invalid={fieldError('farm_name') ? 'true' : undefined}
          aria-describedby={fieldError('farm_name') ? errorId('farm_name') : undefined}
          className={`input-field ${fieldError('farm_name') ? 'border-rose-500/80' : ''}`}
        />
        {fieldError('farm_name') && <Err id={errorId('farm_name')} msg={fieldError('farm_name')} />}
      </Section>

      <Section title={t('farmForm.location')}>
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          <div>
            <label htmlFor={fieldId('country')} className="text-[10px] font-bold uppercase tracking-widest text-muted/60 mb-1 block">
              {t('farmForm.country')}
            </label>
            <input id={fieldId('country')} type="text" value="India" disabled className="input-field opacity-50" />
          </div>
          <div>
            <label htmlFor={fieldId('state')} className="text-[10px] font-bold uppercase tracking-widest text-muted/60 mb-1 block">
              {t('farmForm.state')} <span className="text-rose-400">*</span>
            </label>
            <select
              id={fieldId('state')}
              value={form.state}
              onChange={(e) => {
                update('state', e.target.value)
                update('district', '')
                update('village', '')
              }}
              onBlur={() => blur('state')}
              aria-invalid={fieldError('state') ? 'true' : undefined}
              aria-describedby={fieldError('state') ? errorId('state') : undefined}
              className={`input-field ${fieldError('state') ? 'border-rose-500/80' : ''}`}
            >
              <option value="">{t('farmForm.selectState')}</option>
              {SUPPORTED_STATES.map((stateName) => (
                <option key={stateName} value={stateName}>{stateName}</option>
              ))}
            </select>
            {fieldError('state') && <Err id={errorId('state')} msg={fieldError('state')} />}
          </div>
          <DistrictSelect
            id={fieldId('district')}
            state={form.state}
            value={form.district}
            onChange={handleDistrictChange}
            error={fieldError('district')}
            required={true}
          />
          <VillageSelect
            id={fieldId('village')}
            district={form.district}
            state={form.state}
            value={form.village}
            onChange={handleVillageChange}
            error={fieldError('village')}
            required={false}
          />
          <div>
            <label htmlFor={fieldId('block')} className="text-[10px] font-bold uppercase tracking-widest text-muted/60 mb-1 block">
              Block / Taluk <span className="text-muted/50">({t('farmForm.optional')})</span>
            </label>
            <input
              id={fieldId('block')}
              type="text"
              placeholder="e.g., Melur"
              value={form.block}
              onChange={(e) => update('block', e.target.value)}
              className="input-field"
            />
          </div>
          <div>
            <label htmlFor={fieldId('pincode')} className="text-[10px] font-bold uppercase tracking-widest text-muted/60 mb-1 block">
              {t('farmForm.pincode')} <span className="text-rose-400">*</span>
            </label>
            <input
              id={fieldId('pincode')}
              type="text"
              placeholder="e.g., 411001"
              value={form.pincode}
              onChange={(e) => update('pincode', e.target.value)}
              onBlur={() => blur('pincode')}
              aria-invalid={fieldError('pincode') ? 'true' : undefined}
              aria-describedby={fieldError('pincode') ? errorId('pincode') : undefined}
              className={`input-field ${fieldError('pincode') ? 'border-rose-500/80' : ''}`}
              maxLength={6}
            />
            {fieldError('pincode') && <Err id={errorId('pincode')} msg={fieldError('pincode')} />}
          </div>
          <div className="grid grid-cols-2 gap-2">
            <div>
              <label htmlFor={fieldId('latitude')} className="text-[10px] font-bold uppercase tracking-widest text-muted/60 mb-1 block">
                {t('farmForm.latitude')} <span className="text-muted/50">({t('farmForm.optional')})</span>
              </label>
              <input
                id={fieldId('latitude')}
                type="text"
                placeholder="e.g., 12.9716"
                value={form.latitude}
                onChange={(e) => update('latitude', e.target.value)}
                onBlur={() => blur('latitude')}
                aria-invalid={fieldError('latitude') ? 'true' : undefined}
                aria-describedby={fieldError('latitude') ? errorId('latitude') : undefined}
                className={`input-field ${fieldError('latitude') ? 'border-rose-500/80' : ''}`}
              />
              {fieldError('latitude') && <Err id={errorId('latitude')} msg={fieldError('latitude')} />}
            </div>
            <div>
              <label htmlFor={fieldId('longitude')} className="text-[10px] font-bold uppercase tracking-widest text-muted/60 mb-1 block">
                {t('farmForm.longitude')} <span className="text-muted/50">({t('farmForm.optional')})</span>
              </label>
              <input
                id={fieldId('longitude')}
                type="text"
                placeholder="e.g., 77.5946"
                value={form.longitude}
                onChange={(e) => update('longitude', e.target.value)}
                onBlur={() => blur('longitude')}
                aria-invalid={fieldError('longitude') ? 'true' : undefined}
                aria-describedby={fieldError('longitude') ? errorId('longitude') : undefined}
                className={`input-field ${fieldError('longitude') ? 'border-rose-500/80' : ''}`}
              />
              {fieldError('longitude') && <Err id={errorId('longitude')} msg={fieldError('longitude')} />}
            </div>
          </div>
        </div>
        <div className="mt-3 rounded-xl border border-emerald-500/20 bg-emerald-950/20 p-3">
          <div className="flex items-center justify-between gap-3">
            <div>
              <div className="text-[10px] font-bold uppercase tracking-widest text-muted/60">Detected soil pH</div>
              {phLookup.loading ? (
                <div className="text-xs text-muted/70 mt-1">Detecting soil pH...</div>
              ) : phLookup.result && phLookup.result.ph != null ? (
                <div className="mt-1 flex flex-wrap items-center gap-2">
                  <span className="text-lg font-extrabold text-primary">{formatPh(phLookup.result.ph)}</span>
                  <span className={`text-[10px] font-bold px-2 py-0.5 rounded-full border ${phTone(phLookup.result.ph_class, phLookup.result.ph).bg} ${phTone(phLookup.result.ph_class, phLookup.result.ph).text} ${phTone(phLookup.result.ph_class, phLookup.result.ph).border}`}>
                    {phLookup.result.ph_class}
                  </span>
                  <span className="text-[10px] text-muted/70">
                    {phLookup.result.match_level === 'village_exact' ? 'Exact village match' :
                     phLookup.result.match_level === 'village_fuzzy' ? `Closest village match (${phLookup.result.matched_name || 'similar'})` :
                     phLookup.result.match_level === 'block' ? 'Block average' :
                     phLookup.result.match_level === 'district' ? 'District average' :
                     phLookup.result.match_level === 'state' ? 'State average' : 'Match'}
                    {phLookup.result.data_year ? ` ? ${phLookup.result.data_year}` : ''}
                  </span>
                </div>
              ) : (
                <div className="text-xs text-amber-300 mt-1">pH not available - enter manually</div>
              )}
              {(phLookup.result?.match_level === 'district' || phLookup.result?.match_level === 'state') && (
                <div className="text-[10px] text-amber-300/90 mt-1">Approximate - district average</div>
              )}
            </div>
            {form.soil_ph_manual && (
              <button type="button" className="text-[10px] text-green-300 hover:text-green-200 underline" onClick={() => setForm((p) => ({ ...p, soil_ph_manual: false, soil_ph: '' }))}>
                Use auto-detect
              </button>
            )}
          </div>
        </div>
        <div className="text-[10px] text-muted/70 mt-1">{t('farmForm.noMap')}</div>
        <FarmMapSelector
          latitude={form.latitude}
          longitude={form.longitude}
          land_area={form.land_area}
          area_unit={form.area_unit}
          polygon_coordinates={form.polygon_coordinates}
          area_square_meters={form.area_square_meters}
          area_acres={form.area_acres}
          area_hectares={form.area_hectares}
          perimeter_meters={form.perimeter_meters}
          perimeter={form.perimeter}
          onMapDataChange={(data) => {
            setForm((prev) => ({
              ...prev,
              ...data,
            }))
            setErrors((prev) => ({
              ...prev,
              latitude: '',
              longitude: '',
              land_area: '',
              polygon: '',
            }))
          }}
          disabled={loading}
        />
        {errors.polygon && <Err msg={errors.polygon} />}
      </Section>

      <Section title={t('farmForm.farmDetails')}>
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          <div>
            <label htmlFor={fieldId('land_area')} className="text-[10px] font-bold uppercase tracking-widest text-muted/60 mb-1 block">
              {t('farmProfile.landArea')} <span className="text-rose-400">*</span>
            </label>
            <input
              id={fieldId('land_area')}
              type="number"
              step="0.01"
              min="0.01"
              placeholder="e.g., 5.5"
              value={form.land_area}
              onChange={(e) => update('land_area', e.target.value)}
              onBlur={() => blur('land_area')}
              aria-invalid={fieldError('land_area') ? 'true' : undefined}
              aria-describedby={fieldError('land_area') ? errorId('land_area') : undefined}
              className={`input-field ${fieldError('land_area') ? 'border-rose-500/80' : ''}`}
            />
            {fieldError('land_area') && <Err id={errorId('land_area')} msg={fieldError('land_area')} />}
          </div>
          <div>
            <label htmlFor={fieldId('area_unit')} className="text-[10px] font-bold uppercase tracking-widest text-muted/60 mb-1 block">
              {t('farmProfile.areaUnit')} <span className="text-rose-400">*</span>
            </label>
            <select
              id={fieldId('area_unit')}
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
            <label htmlFor={fieldId('soil_type')} className="text-[10px] font-bold uppercase tracking-widest text-muted/60 mb-1 block">
              {t('farmForm.soilType')} <span className="text-rose-400">*</span>
            </label>
            <select
              id={fieldId('soil_type')}
              value={form.soil_type}
              onChange={(e) => update('soil_type', e.target.value)}
              onBlur={() => blur('soil_type')}
              aria-invalid={fieldError('soil_type') ? 'true' : undefined}
              aria-describedby={fieldError('soil_type') ? errorId('soil_type') : undefined}
              className={`input-field ${fieldError('soil_type') ? 'border-rose-500/80' : ''}`}
            >
              <option value="">{t('farmForm.selectType')}</option>
              {SOIL_TYPES.map((ty) => (
                <option key={ty} value={ty}>{t(`soilType.${ty}`)}</option>
              ))}
            </select>
            {fieldError('soil_type') && <Err id={errorId('soil_type')} msg={fieldError('soil_type')} />}
          </div>
          <div>
            <label htmlFor={fieldId('soil_ph')} className="text-[10px] font-bold uppercase tracking-widest text-muted/60 mb-1 block">
              Soil pH <span className="text-muted/50">({t('farmForm.optional')} - manual override)</span>
            </label>
            <input
              id={fieldId('soil_ph')}
              type="number"
              step="0.1"
              min="0"
              max="14"
              placeholder={phLookup.result?.ph != null ? `Detected: ${formatPh(phLookup.result.ph)}` : 'e.g., 6.5'}
              value={form.soil_ph}
              onChange={(e) => {
                const v = e.target.value
                setForm((prev) => ({ ...prev, soil_ph: v, soil_ph_manual: v !== '' }))
              }}
              onBlur={() => blur('soil_ph')}
              aria-invalid={fieldError('soil_ph') ? 'true' : undefined}
              aria-describedby={fieldError('soil_ph') ? errorId('soil_ph') : undefined}
              className={`input-field ${fieldError('soil_ph') ? 'border-rose-500/80' : ''}`}
            />
            {fieldError('soil_ph') && <Err id={errorId('soil_ph')} msg={fieldError('soil_ph')} />}
            {!form.soil_ph_manual && phLookup.result?.ph != null && (
              <p className="text-[10px] text-muted/60 mt-1">Leave blank to use detected pH.</p>
            )}
          </div>
        </div>
      </Section>

      <Section title={t('farmForm.irrigation')}>
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
          <div>
            <label htmlFor={fieldId('irrigation_type')} className="text-[10px] font-bold uppercase tracking-widest text-muted/60 mb-1 block">
              {t('farmForm.type')} <span className="text-rose-400">*</span>
            </label>
            <select
              id={fieldId('irrigation_type')}
              value={form.irrigation_type}
              onChange={(e) => update('irrigation_type', e.target.value)}
              onBlur={() => blur('irrigation_type')}
              aria-invalid={fieldError('irrigation_type') ? 'true' : undefined}
              aria-describedby={fieldError('irrigation_type') ? errorId('irrigation_type') : undefined}
              className={`input-field ${fieldError('irrigation_type') ? 'border-rose-500/80' : ''}`}
            >
              <option value="">{t('farmForm.selectType')}</option>
              {IRRIGATION_TYPES.map((ty) => (
                <option key={ty} value={ty}>{t(`irrigationType.${ty}`)}</option>
              ))}
            </select>
            {fieldError('irrigation_type') && <Err id={errorId('irrigation_type')} msg={fieldError('irrigation_type')} />}
          </div>
          <div>
            <label htmlFor={fieldId('water_source')} className="text-[10px] font-bold uppercase tracking-widest text-muted/60 mb-1 block">
              {t('farmForm.waterSource')}
            </label>
            <select
              id={fieldId('water_source')}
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

      <Section title={t('farmProfile.previousCrop')} htmlFor={fieldId('previous_crop')}>
        <input
          id={fieldId('previous_crop')}
          type="text"
          placeholder="e.g., Paddy, Sugarcane"
          value={form.previous_crop}
          onChange={(e) => update('previous_crop', e.target.value)}
          className="input-field"
        />
      </Section>

      <Section title={t('farmProfile.preferredSeason')}>
        <SeasonSelect
          id={fieldId('preferred_season')}
          value={form.preferred_season}
          onChange={(val) => update('preferred_season', val)}
          error={fieldError('preferred_season')}
          required={true}
          selectClass={`input-field ${fieldError('preferred_season') ? 'border-rose-500/80' : ''}`}
        />
      </Section>

      <Section title={t('farmProfile.notes')} htmlFor={fieldId('notes')}>
        <textarea
          id={fieldId('notes')}
          rows={3}
          placeholder="Any additional notes about your farm..."
          value={form.notes}
          onChange={(e) => update('notes', e.target.value)}
          className="input-field resize-y min-h-[80px]"
        />
      </Section>

      {Object.keys(errors).some((k) => errors[k] && touched[k]) && (
        <div className="p-3 rounded-xl bg-red-500/10 border border-red-500/20 text-xs text-red-400" role="alert">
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
            className="app-inset app-hover flex-1 px-6 py-3 rounded-xl font-semibold text-sm text-muted/80 transition-colors"
          >
            {t('landForm.cancel')}
          </motion.button>
        )}
      </div>
    </form>
  )
}

function Section({ title, htmlFor, children }) {
  const Title = htmlFor ? 'label' : 'div'
  const titleProps = htmlFor ? { htmlFor } : {}
  return (
    <div>
      <Title {...titleProps} className="text-[10px] font-bold uppercase tracking-widest text-muted/60 mb-2 block">{title}</Title>
      {children}
    </div>
  )
}

function Err({ id, msg }) {
  return <div id={id} role="alert" className="text-[10px] text-red-400 mt-0.5">{msg}</div>
}