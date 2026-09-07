import { polygonCentroid } from './mapUtils'

export function computeCentroid(points) {
  const coords = points.map(p => [p.lat, p.lng])
  const [lat, lng] = polygonCentroid(coords)
  return { lat, lng }
}