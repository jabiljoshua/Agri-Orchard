import { area, length, centroid, polygon } from '@turf/turf'

/**
 * Standardizes coordinate input into an array of { lat, lng } objects.
 * Supports both [{ lat, lng }] and [[lat, lng]] inputs.
 *
 * @param {Array} points - Array of coordinates
 * @returns {Array<{ lat: number, lng: number }>}
 */
export function normalizePoints(points) {
  if (!points || !Array.isArray(points)) return []
  return points
    .map((p) => {
      if (!p) return null
      if (typeof p === 'object' && !Array.isArray(p)) {
        const lat = Number(p.lat ?? p.latitude)
        const lng = Number(p.lng ?? p.longitude)
        if (!isNaN(lat) && !isNaN(lng)) {
          return { lat: Number(lat.toFixed(6)), lng: Number(lng.toFixed(6)) }
        }
      }
      if (Array.isArray(p) && p.length >= 2) {
        const lat = Number(p[0])
        const lng = Number(p[1])
        if (!isNaN(lat) && !isNaN(lng)) {
          return { lat: Number(lat.toFixed(6)), lng: Number(lng.toFixed(6)) }
        }
      }
      return null
    })
    .filter(Boolean)
}

/**
 * Converts points into backend array format: [[lat, lng], [lat, lng], ...].
 *
 * @param {Array} points
 * @returns {Array<[number, number]>}
 */
export function pointsToCoordinates(points) {
  const normalized = normalizePoints(points)
  return normalized.map((p) => [p.lat, p.lng])
}

/**
 * Converts backend array format [[lat, lng], ...] into frontend [{ lat, lng }, ...].
 *
 * @param {Array} coords
 * @returns {Array<{ lat: number, lng: number }>}
 */
export function coordinatesToPoints(coords) {
  return normalizePoints(coords)
}

/**
 * Creates a closed GeoJSON ring in [lng, lat] format for Turf.js calculations.
 *
 * @param {Array} points
 * @returns {Array<[number, number]> | null}
 */
function toTurfRing(points) {
  const normalized = normalizePoints(points)
  if (normalized.length < 3) return null

  // GeoJSON standard: [longitude, latitude]
  const ring = normalized.map((p) => [p.lng, p.lat])
  const first = ring[0]
  const last = ring[ring.length - 1]

  // Turf requires first and last positions to be identical to close the ring
  if (first[0] !== last[0] || first[1] !== last[1]) {
    ring.push([first[0], first[1]])
  }
  return ring
}

/**
 * Validates whether the given points form a valid polygon.
 *
 * @param {Array} points - Array of { lat, lng } or [lat, lng]
 * @returns {{ isValid: boolean, error: string | null, pointCount: number }}
 */
export function validatePolygon(points) {
  const normalized = normalizePoints(points)
  const pointCount = normalized.length

  if (pointCount === 0) {
    return {
      isValid: false,
      error: 'No points provided. Click on the map to add boundary points.',
      pointCount: 0,
    }
  }

  if (pointCount < 3) {
    return {
      isValid: false,
      error: `At least 3 boundary points are required to define land area. Currently placed: ${pointCount}.`,
      pointCount,
    }
  }

  // Validate latitude and longitude bounds
  for (let i = 0; i < pointCount; i++) {
    const { lat, lng } = normalized[i]
    if (lat < -90 || lat > 90) {
      return {
        isValid: false,
        error: `Point #${i + 1} has invalid latitude (${lat}). Must be between -90 and 90.`,
        pointCount,
      }
    }
    if (lng < -180 || lng > 180) {
      return {
        isValid: false,
        error: `Point #${i + 1} has invalid longitude (${lng}). Must be between -180 and 180.`,
        pointCount,
      }
    }
  }

  // Ensure there are at least 3 distinct non-overlapping vertices
  const uniqueKeys = new Set(normalized.map((p) => `${p.lat.toFixed(5)},${p.lng.toFixed(5)}`))
  if (uniqueKeys.size < 3) {
    return {
      isValid: false,
      error: 'Boundary must contain at least 3 distinct non-overlapping vertices.',
      pointCount,
    }
  }

  return { isValid: true, error: null, pointCount }
}

/**
 * Calculates accurate geodetic area of polygon in square meters using Turf.js.
 *
 * @param {Array} points - Array of { lat, lng } or [lat, lng]
 * @returns {number} Area in square meters (m²)
 */
export function calculateArea(points) {
  const ring = toTurfRing(points)
  if (!ring) return 0
  try {
    const poly = polygon([ring])
    const m2 = area(poly)
    return isNaN(m2) || m2 < 0 ? 0 : Number(m2.toFixed(2))
  } catch (e) {
    console.warn('calculateArea calculation error:', e)
    return 0
  }
}

/**
 * Calculates geodetic perimeter of polygon in meters using Turf.js.
 *
 * @param {Array} points - Array of { lat, lng } or [lat, lng]
 * @returns {number} Perimeter in meters (m)
 */
export function calculatePerimeter(points) {
  const ring = toTurfRing(points)
  if (!ring) return 0
  try {
    const poly = polygon([ring])
    const meters = length(poly, { units: 'meters' })
    return isNaN(meters) || meters < 0 ? 0 : Number(meters.toFixed(2))
  } catch (e) {
    console.warn('calculatePerimeter calculation error:', e)
    return 0
  }
}

/**
 * Calculates polygon center / centroid coordinates { lat, lng } using Turf.js.
 *
 * @param {Array} points - Array of { lat, lng } or [lat, lng]
 * @returns {{ lat: number, lng: number } | null}
 */
export function calculateCenter(points) {
  const ring = toTurfRing(points)
  if (!ring) {
    const normalized = normalizePoints(points)
    if (normalized.length === 1) return normalized[0]
    if (normalized.length === 2) {
      return {
        lat: Number(((normalized[0].lat + normalized[1].lat) / 2).toFixed(6)),
        lng: Number(((normalized[0].lng + normalized[1].lng) / 2).toFixed(6)),
      }
    }
    return null
  }
  try {
    const poly = polygon([ring])
    const cent = centroid(poly)
    const [lng, lat] = cent.geometry.coordinates
    return {
      lat: Number(lat.toFixed(6)),
      lng: Number(lng.toFixed(6)),
    }
  } catch (e) {
    console.warn('calculateCenter calculation error:', e)
    return null
  }
}

/**
 * Converts area between square meters, acres, and hectares.
 *
 * Conversion factors:
 * 1 acre = 4,046.8564224 m²
 * 1 hectare = 10,000 m²
 *
 * @param {number} value - Numeric value to convert
 * @param {string} fromUnit - 'sq_m' | 'acres' | 'hectares'
 * @returns {{ sq_m: number, acres: number, hectares: number, formatted: { sq_m: string, acres: string, hectares: string } }}
 */
export function convertAreaUnits(value, fromUnit = 'sq_m') {
  const num = Math.max(0, Number(value) || 0)
  let sq_m = 0

  switch (fromUnit) {
    case 'acres':
      sq_m = num * 4046.8564224
      break
    case 'hectares':
    case 'ha':
      sq_m = num * 10000
      break
    case 'sq_m':
    case 'sq_meters':
    default:
      sq_m = num
      break
  }

  const acres = sq_m / 4046.8564224
  const hectares = sq_m / 10000

  return {
    sq_m: Number(sq_m.toFixed(2)),
    acres: Number(acres.toFixed(4)),
    hectares: Number(hectares.toFixed(4)),
    formatted: {
      sq_m: Math.round(sq_m).toLocaleString(),
      acres: acres.toFixed(3),
      hectares: hectares.toFixed(3),
    },
  }
}

/**
 * Converts perimeter distance between meters and kilometers.
 *
 * @param {number} meters - Distance in meters
 * @returns {{ meters: number, kilometers: number, formatted: { meters: string, kilometers: string } }}
 */
export function convertDistanceUnits(meters) {
  const m = Math.max(0, Number(meters) || 0)
  const km = m / 1000
  return {
    meters: Number(m.toFixed(2)),
    kilometers: Number(km.toFixed(3)),
    formatted: {
      meters: Math.round(m).toLocaleString(),
      kilometers: km.toFixed(2),
    },
  }
}

/**
 * Computes all measurements for a set of polygon points in a single unified object.
 *
 * @param {Array} points - Array of { lat, lng } or [lat, lng]
 * @returns {object} Unified measurement results
 */
export function getPolygonMeasurements(points) {
  const validation = validatePolygon(points)
  if (!validation.isValid) {
    return {
      isValid: false,
      error: validation.error,
      pointCount: validation.pointCount,
      area: {
        sq_m: 0,
        acres: 0,
        hectares: 0,
        formatted: { sq_m: '0', acres: '0', hectares: '0' },
      },
      perimeter: {
        meters: 0,
        kilometers: 0,
        formatted: { meters: '0', kilometers: '0' },
      },
      center: null,
    }
  }

  const areaM2 = calculateArea(points)
  const perimeterM = calculatePerimeter(points)
  const center = calculateCenter(points)

  return {
    isValid: true,
    error: null,
    pointCount: validation.pointCount,
    area: convertAreaUnits(areaM2, 'sq_m'),
    perimeter: convertDistanceUnits(perimeterM),
    center,
  }
}
