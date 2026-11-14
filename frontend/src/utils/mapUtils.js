import {
  normalizePoints,
  pointsToCoordinates,
  coordinatesToPoints,
  validatePolygon,
  calculateArea,
  calculatePerimeter,
  calculateCenter,
  convertAreaUnits,
  convertDistanceUnits,
  getPolygonMeasurements,
} from './measurementUtils'

export {
  normalizePoints,
  pointsToCoordinates,
  coordinatesToPoints,
  validatePolygon,
  calculateArea,
  calculatePerimeter,
  calculateCenter,
  convertAreaUnits,
  convertDistanceUnits,
  getPolygonMeasurements,
}

// Backward-compatible wrappers for existing code
export function polygonAreaM2(coords) {
  return calculateArea(coords)
}

export function polygonPerimeterM(coords) {
  return calculatePerimeter(coords)
}

export function polygonCentroid(coords) {
  const center = calculateCenter(coords)
  return center ? [center.lat, center.lng] : [0, 0]
}

export function formatArea(areaM2) {
  const conv = convertAreaUnits(areaM2, 'sq_m')
  return {
    sqm: Math.round(conv.sq_m),
    acres: conv.acres,
    hectares: conv.hectares,
  }
}

export function formatPerimeter(perimeterM) {
  const conv = convertDistanceUnits(perimeterM)
  return {
    meters: Math.round(conv.meters),
    kilometers: conv.kilometers,
  }
}

export function coordsToLatLngs(coords) {
  return coordinatesToPoints(coords)
}

export function latLngsToCoords(points) {
  return pointsToCoordinates(points)
}