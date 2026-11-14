import api from './api'

function parseOptionalNumber(value) {
  if (value === undefined || value === null || value === '') return null
  const parsed = Number(value)
  return Number.isFinite(parsed) ? parsed : null
}

/**
 * Sends complete measured land data (coordinates, geometry, polygon, area, climate, soil) to backend for AI analysis
 */
export async function getRecommendations({
  lat,
  lon,
  village,
  district,
  state,
  pincode,
  soilType,
  soilPh,
  moisture,
  temperature,
  humidity,
  rainfallMm,
  season,
  topN = 5,
  polygon,
  lineCoords,
  polygonArea,
  polygonPerimeter,
  mapLayer,
}) {
  const payload = {
    location: {
      lat: parseOptionalNumber(lat),
      lon: parseOptionalNumber(lon),
      village: village || null,
      district: district || null,
      state: state || null,
      pincode: pincode || null,
    },
    geometry: {
      polygon: polygon && polygon.length >= 3 ? polygon : null,
      line_coords: lineCoords && lineCoords.length >= 2 ? lineCoords : null,
      area_m2: parseOptionalNumber(polygonArea),
      perimeter_m: parseOptionalNumber(polygonPerimeter),
      center_point: { lat: parseOptionalNumber(lat), lon: parseOptionalNumber(lon) },
      map_layer: mapLayer || 'satellite',
    },
    land: {
      soil_type: soilType || null,
      soil_ph: parseOptionalNumber(soilPh),
      moisture: parseOptionalNumber(moisture),
      polygon: polygon && polygon.length >= 3 ? polygon : null,
      polygon_area_m2: parseOptionalNumber(polygonArea),
    },
    climate: {
      temperature: parseOptionalNumber(temperature),
      humidity: parseOptionalNumber(humidity),
      rainfall_mm: parseOptionalNumber(rainfallMm),
    },
    season: season || null,
    top_n: topN,
  }

  const { data } = await api.post('/crops/recommend', payload)
  return data
}

export async function getCropSuitability({
  lat,
  lon,
  cropId,
  soilType,
  soilPh,
  moisture,
  temperature,
  humidity,
  rainfallMm,
}) {
  const payload = {
    location: { lat: parseOptionalNumber(lat), lon: parseOptionalNumber(lon) },
    land: {
      soil_type: soilType || null,
      soil_ph: parseOptionalNumber(soilPh),
      moisture: parseOptionalNumber(moisture),
    },
    climate: {
      temperature: parseOptionalNumber(temperature),
      humidity: parseOptionalNumber(humidity),
      rainfall_mm: parseOptionalNumber(rainfallMm),
    },
    crop_id: cropId,
  }
  const { data } = await api.post('/crops/suitability', payload)
  return data
}

export async function getClimateSummary(lat, lon) {
  const { data } = await api.get('/climate/summary', { params: { lat, lon } })
  return data
}

export async function getMarketSummary(lat, lon, cropIds) {
  const params = { lat, lon }
  if (cropIds && cropIds.length) params.crop_ids = cropIds.join(',')
  const { data } = await api.get('/market/summary', { params })
  return data
}

export async function getCropAdvice({
  cropId,
  cropName,
  suitabilityScore,
  fieldConditions,
  season,
  location,
}) {
  const payload = {
    crop_id: cropId,
    crop_name: cropName,
    suitability_score: suitabilityScore,
    field_conditions: fieldConditions || null,
    season: season || null,
    location: location || null,
  }
  const { data } = await api.post('/crops/advice', payload)
  return data
}

export async function getCropCatalog() {
  const { data } = await api.get('/crops/catalog')
  return data
}

export async function getReferenceData() {
  const { data } = await api.get('/crops/reference')
  return data
}
