import { useState, useEffect } from 'react'
import { motion } from 'framer-motion'
import DistrictSelect from './location/DistrictSelect'
import VillageSelect from './location/VillageSelect'
import { getPincodeForLocation, getCoordinatesForLocation } from '../services/locationService'
import { useLanguage } from '../context/LanguageContext'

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
const WATER_AVAILABILITY = ['abundant', 'moderate', 'scarce']
const DRAINAGE_TYPES = ['well-drained', 'moderate', 'poor']

const INITIAL = {
  farmer_name: '',
  location: { country: 'India', state: '', district: '', village: '', latitude: '', longitude: '', pincode: '' },
  soil: { soil_type: '', soil_ph: '', drainage: '' },
  area_acres: '',
  irrigation: { type: '', source: '', availability: '' },
}

export default function FarmProfileForm({ initialData, onSubmit, loading }) {
  const { t } = useLanguage()
  const [form, setForm] = useState(INITIAL)
  const [errors, setErrors] = useState({})

  useEffect(() => {
    if (initialData) {
      setForm({
        farmer_name: initialData.farmer_name || '',
        location: { ...INITIAL.location, ...initialData.location },
        soil: { ...INITIAL.soil, ...initialData.soil },
        area_acres: initialData.area_acres || '',
        irrigation: { ...INITIAL.irrigation, ...initialData.irrigation },
      })
    }
  }, [initialData])

  const update = (section, field, value) => {
    setForm((prev) => ({
      ...prev,
      [section]: section === 'farmer_name' || section === 'area_acres' ? value : { ...prev[section], [field]: value },
    }))
    setErrors((prev) => ({ ...prev, [section + '.' + field]: '' }))
  }

  const validate = () => {
    const errs = {}
    if (!form.location.state) errs['location.state'] = t('farmForm.errState')
    if (!form.location.district) errs['location.district'] = t('farmForm.errDistrict')
    if (!form.soil.soil_type) errs['soil.soil_type'] = t('farmForm.errSoilType')
    if (!form.soil.soil_ph) errs['soil.soil_ph'] = t('farmForm.errPh')
    else if (isNaN(form.soil.soil_ph) || form.soil.soil_ph < 0 || form.soil.soil_ph > 14) errs['soil.soil_ph'] = t('farmForm.errPhRange')
    if (!form.area_acres || isNaN(form.area_acres) || form.area_acres <= 0) errs['area_acres'] = t('farmForm.errArea')
    if (!form.irrigation.type) errs['irrigation.type'] = t('farmForm.errIrrigation')
    setErrors(errs)
    return Object.keys(errs).length === 0
  }

  const handleSubmit = (e) => {
    e.preventDefault()
    if (!validate()) return
    const payload = {
      farmer_name: form.farmer_name || null,
      location: {
        country: form.location.country,
        state: form.location.state,
        district: form.location.district,
        village: form.location.village || null,
        latitude: form.location.latitude || null,
        longitude: form.location.longitude || null,
        pincode: form.location.pincode || null,
      },
      soil: {
        soil_type: form.soil.soil_type,
        soil_ph: parseFloat(form.soil.soil_ph),
        drainage: form.soil.drainage || null,
      },
      area_acres: parseFloat(form.area_acres),
      irrigation: {
        type: form.irrigation.type,
        source: form.irrigation.source || null,
        availability: form.irrigation.availability || null,
      },
    }
    onSubmit(payload)
  }

  return (
    <form onSubmit={handleSubmit} className="space-y-6">
      <Section title={t('farmForm.farmerName')}>
        <input
          type="text"
          placeholder="e.g., Rajesh Kumar"
          value={form.farmer_name}
          onChange={(e) => setForm((p) => ({ ...p, farmer_name: e.target.value }))}
          className="input-field"
        />
      </Section>

      <Section title={t('farmForm.location')}>
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          <div>
            <label className="text-[10px] font-bold uppercase tracking-widest text-muted/60 mb-1 block">{t('farmForm.country')}</label>
            <input type="text" value={form.location.country} disabled className="input-field opacity-50" />
          </div>
          <div>
            <label className="text-[10px] font-bold uppercase tracking-widest text-muted/60 mb-1 block">{t('farmForm.state')} *</label>
            <select value={form.location.state} onChange={(e) => update('location', 'state', e.target.value)} className="input-field">
              <option value="">{t('farmForm.selectState')}</option>
              {STATE_KEYS.map((s) => <option key={s.key} value={s.en}>{t(`stateNames.${s.key}`)}</option>)}
            </select>
            {errors['location.state'] && <Err msg={errors['location.state']} />}
          </div>
          <DistrictSelect
            state={form.location.state}
            value={form.location.district}
            onChange={(val) => {
              const autoPin = getPincodeForLocation(val, '', form.location.state)
              const coords = getCoordinatesForLocation(val, '', form.location.state)
              setForm((prev) => ({
                ...prev,
                location: {
                  ...prev.location,
                  district: val,
                  village: '',
                  pincode: autoPin || prev.location.pincode,
                  latitude: coords.lat || prev.location.latitude,
                  longitude: coords.lng || prev.location.longitude,
                }
              }))
              setErrors((prev) => ({ ...prev, 'location.district': '', 'location.village': '' }))
            }}
            error={errors['location.district']}
            required={true}
          />
          <VillageSelect
            district={form.location.district}
            state={form.location.state}
            value={form.location.village}
            onChange={(val) => {
              const autoPin = getPincodeForLocation(form.location.district, val, form.location.state)
              const coords = getCoordinatesForLocation(form.location.district, val, form.location.state)
              setForm((prev) => ({
                ...prev,
                location: {
                  ...prev.location,
                  village: val,
                  pincode: autoPin || prev.location.pincode,
                  latitude: coords.lat || prev.location.latitude,
                  longitude: coords.lng || prev.location.longitude,
                }
              }))
              setErrors((prev) => ({ ...prev, 'location.village': '' }))
            }}
            error={errors['location.village']}
            required={false}
          />
          <div>
            <label className="text-[10px] font-bold uppercase tracking-widest text-muted/60 mb-1 block">{t('farmForm.pincode')}</label>
            <input type="text" placeholder="e.g., 411001" value={form.location.pincode} onChange={(e) => update('location', 'pincode', e.target.value)} className="input-field" />
          </div>
          <div className="grid grid-cols-2 gap-2">
            <div>
              <label className="text-[10px] font-bold uppercase tracking-widest text-muted/60 mb-1 block">{t('farmForm.latitude')}</label>
              <input type="text" placeholder={t('farmForm.optional')} value={form.location.latitude} onChange={(e) => update('location', 'latitude', e.target.value)} className="input-field" />
            </div>
            <div>
              <label className="text-[10px] font-bold uppercase tracking-widest text-muted/60 mb-1 block">{t('farmForm.longitude')}</label>
              <input type="text" placeholder={t('farmForm.optional')} value={form.location.longitude} onChange={(e) => update('location', 'longitude', e.target.value)} className="input-field" />
            </div>
          </div>
        </div>
        <div className="text-[10px] text-muted/70 mt-1">{t('farmForm.noMap')}</div>
      </Section>

      <Section title={t('farmForm.farmDetails')}>
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          <div>
            <label className="text-[10px] font-bold uppercase tracking-widest text-muted/60 mb-1 block">{t('farmForm.areaAcres')} *</label>
            <input type="number" step="0.1" min="0.1" placeholder="e.g., 5" value={form.area_acres} onChange={(e) => setForm((p) => ({ ...p, area_acres: e.target.value }))} className="input-field" />
            {errors['area_acres'] && <Err msg={errors['area_acres']} />}
          </div>
        </div>
      </Section>

      <Section title={t('farmForm.soilParams')}>
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
          <div>
            <label className="text-[10px] font-bold uppercase tracking-widest text-muted/60 mb-1 block">{t('farmForm.soilType')} *</label>
            <select value={form.soil.soil_type} onChange={(e) => update('soil', 'soil_type', e.target.value)} className="input-field">
              <option value="">{t('farmForm.selectType')}</option>
              {SOIL_TYPES.map((ty) => <option key={ty} value={ty}>{t(`soilType.${ty}`)}</option>)}
            </select>
            {errors['soil.soil_type'] && <Err msg={errors['soil.soil_type']} />}
          </div>
          <div>
            <label className="text-[10px] font-bold uppercase tracking-widest text-muted/60 mb-1 block">{t('farmForm.ph')} *</label>
            <input type="number" step="0.1" min="0" max="14" placeholder="e.g., 6.5" value={form.soil.soil_ph} onChange={(e) => update('soil', 'soil_ph', e.target.value)} className="input-field" />
            {errors['soil.soil_ph'] && <Err msg={errors['soil.soil_ph']} />}
          </div>
          <div>
            <label className="text-[10px] font-bold uppercase tracking-widest text-muted/60 mb-1 block">{t('farmForm.drainage')}</label>
            <select value={form.soil.drainage} onChange={(e) => update('soil', 'drainage', e.target.value)} className="input-field">
              <option value="">{t('farmForm.selectDrainage')}</option>
              {DRAINAGE_TYPES.map((ty) => <option key={ty} value={ty}>{t(`drainage.${ty}`)}</option>)}
            </select>
          </div>
        </div>
      </Section>

      <Section title={t('farmForm.irrigation')}>
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
          <div>
            <label className="text-[10px] font-bold uppercase tracking-widest text-muted/60 mb-1 block">{t('farmForm.type')} *</label>
            <select value={form.irrigation.type} onChange={(e) => update('irrigation', 'type', e.target.value)} className="input-field">
              <option value="">{t('farmForm.selectType')}</option>
              {IRRIGATION_TYPES.map((ty) => <option key={ty} value={ty}>{t(`irrigationType.${ty}`)}</option>)}
            </select>
            {errors['irrigation.type'] && <Err msg={errors['irrigation.type']} />}
          </div>
          <div>
            <label className="text-[10px] font-bold uppercase tracking-widest text-muted/60 mb-1 block">{t('farmForm.waterSource')}</label>
            <select value={form.irrigation.source} onChange={(e) => update('irrigation', 'source', e.target.value)} className="input-field">
              <option value="">{t('farmForm.selectSource')}</option>
              {WATER_SOURCES.map((ty) => <option key={ty} value={ty}>{t(`waterSource.${ty}`)}</option>)}
            </select>
          </div>
          <div>
            <label className="text-[10px] font-bold uppercase tracking-widest text-muted/60 mb-1 block">{t('farmForm.availability')}</label>
            <select value={form.irrigation.availability} onChange={(e) => update('irrigation', 'availability', e.target.value)} className="input-field">
              <option value="">{t('farmForm.selectAvailability')}</option>
              {WATER_AVAILABILITY.map((ty) => <option key={ty} value={ty}>{t(`waterAvail.${ty}`)}</option>)}
            </select>
          </div>
        </div>
      </Section>

      {Object.keys(errors).length > 0 && (
        <div className="p-3 rounded-xl bg-terracotta-500/10 border border-terracotta-500/20 text-xs text-terracotta-400">
          {t('farmForm.fixFields')}
        </div>
      )}

      <motion.button
        type="submit"
        disabled={loading}
        whileHover={{ scale: 1.01 }}
        whileTap={{ scale: 0.98 }}
        className="btn-primary w-full"
      >
        {loading ? t('farmForm.saving') : initialData ? t('farmForm.update') : t('farmForm.create')}
      </motion.button>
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
