import { area, length, centroid, polygon } from '@turf/turf'

export function polygonAreaM2(coords) {
  if (!coords || coords.length < 3) return 0
  const poly = polygon([coords.map(([lat, lng]) => [lng, lat])])
  return area(poly)
}

export function polygonPerimeterM(coords) {
  if (!coords || coords.length < 3) return 0
  const poly = polygon([coords.map(([lat, lng]) => [lng, lat])])
  return length(poly, { units: 'meters' }) * 1000
}

export function polygonCentroid(coords) {
  if (!coords || coords.length < 3) return [0, 0]
  const poly = polygon([coords.map(([lat, lng]) => [lng, lat])])
  const cent = centroid(poly)
  return [cent.geometry.coordinates[1], cent.geometry.coordinates[0]]
}

export function formatArea(areaM2) {
  return {
    sqm: Math.round(areaM2),
    acres: Number((areaM2 / 4046.86).toFixed(4)),
    hectares: Number((areaM2 / 10000).toFixed(4)),
  }
}

export function formatPerimeter(perimeterM) {
  return {
    meters: Math.round(perimeterM),
    kilometers: Number((perimeterM / 1000).toFixed(3)),
  }
}

export function coordsToLatLngs(coords) {
  return coords.map(([lat, lng]) => ({ lat, lng }))
}

export function latLngsToCoords(points) {
  return points.map(p => [p.lat, p.lng])
}