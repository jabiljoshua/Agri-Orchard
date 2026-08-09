import { useState, useEffect } from 'react'
import { motion } from 'framer-motion'
import DistrictSelect from './location/DistrictSelect'
import VillageSelect from './location/VillageSelect'
import { getPincodeForLocation, getCoordinatesForLocation } from '../services/locationService'

const INDIAN_STATES = [
  'Andhra Pradesh', 'Arunachal Pradesh', 'Assam', 'Bihar', 'Chhattisgarh',
  'Goa', 'Gujarat', 'Haryana', 'Himachal Pradesh', 'Jharkhand', 'Karnataka',
  'Kerala', 'Madhya Pradesh', 'Maharashtra', 'Manipur', 'Meghalaya', 'Mizoram',
  'Nagaland', 'Odisha', 'Punjab', 'Rajasthan', 'Sikkim', 'Tamil Nadu',
  'Telangana', 'Tripura', 'Uttar Pradesh', 'Uttarakhand', 'West Bengal',
  'Delhi', 'Jammu & Kashmir', 'Ladakh',
]

const SOIL_TYPES = ['alluvial', 'black', 'red', 'laterite', 'sandy', 'loamy', 'clay', 'sandy_loam', 'clay_loam']
const IRRIGATION_TYPES = ['drip', 'sprinkler', 'flood', 'rainfed', 'furrow']
const WATER_SOURCES = ['borewell', 'canal', 'river', 'tank', 'other']
const WATER_AVAILABILITY = ['abundant', 'moderate', 'scarce']
const DRAINAGE_TYPES = ['well-drained', 'moderate', 'poor']

const INITIAL = {
  farmer_name: '',
  location: { country: 'India', state: '', district: '', village: '', latitude: '', longitude: '', pincode: '' },
  soil: { soil_type: '', soil_ph: '', nitrogen_mg_kg: '', phosphorus_mg_kg: '', potassium_mg_kg: '', organic_carbon_pct: '', moisture_pct: '', drainage: '' },
  area_acres: '',
  irrigation: { type: '', source: '', availability: '' },
}

export default function FarmProfileForm({ initialData, onSubmit, loading }) {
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
    if (!form.location.state) errs['location.state'] = 'State is required'
    if (!form.location.district) errs['location.district'] = 'District is required'
    if (!form.soil.soil_type) errs['soil.soil_type'] = 'Soil type is required'
    if (!form.soil.soil_ph) errs['soil.soil_ph'] = 'Soil pH is required'
    else if (isNaN(form.soil.soil_ph) || form.soil.soil_ph < 0 || form.soil.soil_ph > 14) errs['soil.soil_ph'] = 'pH must be 0-14'
    if (!form.area_acres || isNaN(form.area_acres) || form.area_acres <= 0) errs['area_acres'] = 'Valid area is required'
    if (!form.irrigation.type) errs['irrigation.type'] = 'Irrigation type is required'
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
        nitrogen_mg_kg: form.soil.nitrogen_mg_kg ? parseFloat(form.soil.nitrogen_mg_kg) : null,
        phosphorus_mg_kg: form.soil.phosphorus_mg_kg ? parseFloat(form.soil.phosphorus_mg_kg) : null,
        potassium_mg_kg: form.soil.potassium_mg_kg ? parseFloat(form.soil.potassium_mg_kg) : null,
        organic_carbon_pct: form.soil.organic_carbon_pct ? parseFloat(form.soil.organic_carbon_pct) : null,
        moisture_pct: form.soil.moisture_pct ? parseFloat(form.soil.moisture_pct) : null,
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
      <Section title="Farmer / Farm Name">
        <input
          type="text"
          placeholder="e.g., Rajesh Kumar"
          value={form.farmer_name}
          onChange={(e) => setForm((p) => ({ ...p, farmer_name: e.target.value }))}
          className="input-field"
        />
      </Section>

      <Section title="Location">
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          <div>
            <label className="text-[10px] font-bold uppercase tracking-widest text-muted/60 mb-1 block">Country</label>
            <input type="text" value={form.location.country} disabled className="input-field opacity-50" />
          </div>
          <div>
            <label className="text-[10px] font-bold uppercase tracking-widest text-muted/60 mb-1 block">State *</label>
            <select value={form.location.state} onChange={(e) => update('location', 'state', e.target.value)} className="input-field">
              <option value="">Select state</option>
              {INDIAN_STATES.map((s) => <option key={s} value={s}>{s}</option>)}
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
            <label className="text-[10px] font-bold uppercase tracking-widest text-muted/60 mb-1 block">Pincode</label>
            <input type="text" placeholder="e.g., 411001" value={form.location.pincode} onChange={(e) => update('location', 'pincode', e.target.value)} className="input-field" />
          </div>
          <div className="grid grid-cols-2 gap-2">
            <div>
              <label className="text-[10px] font-bold uppercase tracking-widest text-muted/60 mb-1 block">Latitude</label>
              <input type="text" placeholder="Optional" value={form.location.latitude} onChange={(e) => update('location', 'latitude', e.target.value)} className="input-field" />
            </div>
            <div>
              <label className="text-[10px] font-bold uppercase tracking-widest text-muted/60 mb-1 block">Longitude</label>
              <input type="text" placeholder="Optional" value={form.location.longitude} onChange={(e) => update('location', 'longitude', e.target.value)} className="input-field" />
            </div>
          </div>
        </div>
        <div className="text-[10px] text-muted/70 mt-1">No map required — just type the location details</div>
      </Section>

      <Section title="Farm Details">
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          <div>
            <label className="text-[10px] font-bold uppercase tracking-widest text-muted/60 mb-1 block">Area (acres) *</label>
            <input type="number" step="0.1" min="0.1" placeholder="e.g., 5" value={form.area_acres} onChange={(e) => setForm((p) => ({ ...p, area_acres: e.target.value }))} className="input-field" />
            {errors['area_acres'] && <Err msg={errors['area_acres']} />}
          </div>
        </div>
      </Section>

      <Section title="Soil Parameters">
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
          <div>
            <label className="text-[10px] font-bold uppercase tracking-widest text-muted/60 mb-1 block">Soil Type *</label>
            <select value={form.soil.soil_type} onChange={(e) => update('soil', 'soil_type', e.target.value)} className="input-field">
              <option value="">Select type</option>
              {SOIL_TYPES.map((t) => <option key={t} value={t}>{t}</option>)}
            </select>
            {errors['soil.soil_type'] && <Err msg={errors['soil.soil_type']} />}
          </div>
          <div>
            <label className="text-[10px] font-bold uppercase tracking-widest text-muted/60 mb-1 block">pH *</label>
            <input type="number" step="0.1" min="0" max="14" placeholder="e.g., 6.5" value={form.soil.soil_ph} onChange={(e) => update('soil', 'soil_ph', e.target.value)} className="input-field" />
            {errors['soil.soil_ph'] && <Err msg={errors['soil.soil_ph']} />}
          </div>
          <div>
            <label className="text-[10px] font-bold uppercase tracking-widest text-muted/60 mb-1 block">Drainage</label>
            <select value={form.soil.drainage} onChange={(e) => update('soil', 'drainage', e.target.value)} className="input-field">
              <option value="">Select drainage</option>
              {DRAINAGE_TYPES.map((t) => <option key={t} value={t}>{t}</option>)}
            </select>
          </div>
          <div>
            <label className="text-[10px] font-bold uppercase tracking-widest text-muted/60 mb-1 block">Nitrogen (mg/kg)</label>
            <input type="number" placeholder="e.g., 50" value={form.soil.nitrogen_mg_kg} onChange={(e) => update('soil', 'nitrogen_mg_kg', e.target.value)} className="input-field" />
          </div>
          <div>
            <label className="text-[10px] font-bold uppercase tracking-widest text-muted/60 mb-1 block">Phosphorus (mg/kg)</label>
            <input type="number" placeholder="e.g., 30" value={form.soil.phosphorus_mg_kg} onChange={(e) => update('soil', 'phosphorus_mg_kg', e.target.value)} className="input-field" />
          </div>
          <div>
            <label className="text-[10px] font-bold uppercase tracking-widest text-muted/60 mb-1 block">Potassium (mg/kg)</label>
            <input type="number" placeholder="e.g., 40" value={form.soil.potassium_mg_kg} onChange={(e) => update('soil', 'potassium_mg_kg', e.target.value)} className="input-field" />
          </div>
          <div>
            <label className="text-[10px] font-bold uppercase tracking-widest text-muted/60 mb-1 block">Organic Carbon (%)</label>
            <input type="number" step="0.1" placeholder="e.g., 1.2" value={form.soil.organic_carbon_pct} onChange={(e) => update('soil', 'organic_carbon_pct', e.target.value)} className="input-field" />
          </div>
          <div>
            <label className="text-[10px] font-bold uppercase tracking-widest text-muted/60 mb-1 block">Moisture (%)</label>
            <input type="number" placeholder="e.g., 45" value={form.soil.moisture_pct} onChange={(e) => update('soil', 'moisture_pct', e.target.value)} className="input-field" />
          </div>
        </div>
      </Section>

      <Section title="Irrigation">
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
          <div>
            <label className="text-[10px] font-bold uppercase tracking-widest text-muted/60 mb-1 block">Type *</label>
            <select value={form.irrigation.type} onChange={(e) => update('irrigation', 'type', e.target.value)} className="input-field">
              <option value="">Select type</option>
              {IRRIGATION_TYPES.map((t) => <option key={t} value={t}>{t}</option>)}
            </select>
            {errors['irrigation.type'] && <Err msg={errors['irrigation.type']} />}
          </div>
          <div>
            <label className="text-[10px] font-bold uppercase tracking-widest text-muted/60 mb-1 block">Water Source</label>
            <select value={form.irrigation.source} onChange={(e) => update('irrigation', 'source', e.target.value)} className="input-field">
              <option value="">Select source</option>
              {WATER_SOURCES.map((t) => <option key={t} value={t}>{t}</option>)}
            </select>
          </div>
          <div>
            <label className="text-[10px] font-bold uppercase tracking-widest text-muted/60 mb-1 block">Availability</label>
            <select value={form.irrigation.availability} onChange={(e) => update('irrigation', 'availability', e.target.value)} className="input-field">
              <option value="">Select availability</option>
              {WATER_AVAILABILITY.map((t) => <option key={t} value={t}>{t}</option>)}
            </select>
          </div>
        </div>
      </Section>

      {Object.keys(errors).length > 0 && (
        <div className="p-3 rounded-xl bg-terracotta-500/10 border border-terracotta-500/20 text-xs text-terracotta-400">
          Please fix the highlighted fields before submitting.
        </div>
      )}

      <motion.button
        type="submit"
        disabled={loading}
        whileHover={{ scale: 1.01 }}
        whileTap={{ scale: 0.98 }}
        className="btn-primary w-full"
      >
        {loading ? 'Saving...' : initialData ? 'Update Farm Profile' : 'Create Farm Profile'}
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
