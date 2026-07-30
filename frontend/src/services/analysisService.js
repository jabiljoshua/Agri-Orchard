import api from './api'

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
      lat: parseFloat(lat),
      lon: parseFloat(lon),
      village: village || null,
      district: district || null,
      state: state || null,
      pincode: pincode || null,
    },
    geometry: {
      polygon: polygon && polygon.length >= 3 ? polygon : null,
      line_coords: lineCoords && lineCoords.length >= 2 ? lineCoords : null,
      area_m2: polygonArea ? parseFloat(polygonArea) : null,
      perimeter_m: polygonPerimeter ? parseFloat(polygonPerimeter) : null,
      center_point: { lat: parseFloat(lat), lon: parseFloat(lon) },
      map_layer: mapLayer || 'satellite',
    },
    land: {
      soil_type: soilType || null,
      soil_ph: soilPh ? parseFloat(soilPh) : null,
      moisture: moisture ? parseFloat(moisture) : null,
      polygon: polygon && polygon.length >= 3 ? polygon : null,
      polygon_area_m2: polygonArea ? parseFloat(polygonArea) : null,
    },
    climate: {
      temperature: temperature ? parseFloat(temperature) : null,
      humidity: humidity ? parseFloat(humidity) : null,
      rainfall_mm: rainfallMm ? parseFloat(rainfallMm) : null,
    },
    season: season || null,
    top_n: topN,
  }

  const { data } = await api.post('/crops/recommend', payload)
  return data
}

/**
 * Separate service method dedicated to sending raw geometry land measurement data to backend endpoints
 */
export async function sendLandGeometryData({
  lat,
  lon,
  polygon,
  lineCoords,
  areaM2,
  perimeterM,
  mapLayer = 'satellite',
  metadata = {},
}) {
  const payload = {
    center: { lat, lon },
    polygon_coordinates: polygon || [],
    line_coordinates: lineCoords || [],
    area_m2: areaM2 || 0,
    perimeter_m: perimeterM || 0,
    map_layer: mapLayer,
    metadata,
  }

  try {
    const { data } = await api.post('/land/geometry', payload)
    return data
  } catch (err) {
    console.warn('Geometry endpoint notice (using client calculation fallback):', err.message)
    return payload
  }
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
    location: { lat, lon },
    land: {
      soil_type: soilType || null,
      soil_ph: soilPh ? parseFloat(soilPh) : null,
      moisture: moisture ? parseFloat(moisture) : null,
    },
    climate: {
      temperature: temperature ? parseFloat(temperature) : null,
      humidity: humidity ? parseFloat(humidity) : null,
      rainfall_mm: rainfallMm ? parseFloat(rainfallMm) : null,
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
