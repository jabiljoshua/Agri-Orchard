import { useState, useCallback, useRef, useEffect, useMemo } from 'react'
import { polygonAreaM2, polygonPerimeterM, polygonCentroid, formatArea, formatPerimeter, latLngsToCoords } from '../utils/mapUtils'

export default function useMapDrawing({ initialPoints = [], onGeometryChange }) {
  const [points, setPoints] = useState(initialPoints)
  const pointsRef = useRef(points)
  const [mode, setMode] = useState('draw')

  useEffect(() => { pointsRef.current = points }, [points])
  useEffect(() => { if (initialPoints?.length) setPoints(initialPoints) }, [initialPoints])

  const metrics = useMemo(() => {
    const coords = latLngsToCoords(pointsRef.current)
    const areaM2 = coords.length >= 3 ? polygonAreaM2(coords) : 0
    const perimeterM = coords.length >= 3 ? polygonPerimeterM(coords) : 0
    const centroid = coords.length >= 3 ? polygonCentroid(coords) : null
    return { areaM2, perimeterM, centroid, formattedArea: formatArea(areaM2), formattedPerimeter: formatPerimeter(perimeterM) }
  }, [points])

  const addPoint = useCallback((lat, lng) => {
    const updated = [...pointsRef.current, { lat, lng }]
    setPoints(updated)
    onGeometryChange?.(latLngsToCoords(updated))
  }, [onGeometryChange])

  const removePoint = useCallback((index) => {
    const updated = pointsRef.current.filter((_, i) => i !== index)
    setPoints(updated)
    onGeometryChange?.(latLngsToCoords(updated))
  }, [onGeometryChange])

  const updatePoint = useCallback((index, lat, lng) => {
    const updated = [...pointsRef.current]
    updated[index] = { lat, lng }
    setPoints(updated)
    onGeometryChange?.(latLngsToCoords(updated))
  }, [onGeometryChange])

  const undoLast = useCallback(() => {
    if (pointsRef.current.length === 0) return
    const updated = pointsRef.current.slice(0, -1)
    setPoints(updated)
    onGeometryChange?.(latLngsToCoords(updated))
  }, [onGeometryChange])

  const resetPoints = useCallback(() => {
    setPoints([])
    onGeometryChange?.([])
  }, [onGeometryChange])

  const completeBoundary = useCallback(() => {
    if (pointsRef.current.length < 3) return null
    const centroid = metrics.centroid
    return centroid ? { lat: parseFloat(centroid[0].toFixed(6)), lng: parseFloat(centroid[1].toFixed(6)) } : null
  }, [metrics.centroid])

  return { points, mode, setMode, metrics, addPoint, removePoint, updatePoint, undoLast, resetPoints, completeBoundary }
}