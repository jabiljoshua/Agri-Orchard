import { useState, useCallback, useRef, useEffect, useMemo } from 'react'
import { computeCentroid } from '../utils/googleMapUtils'
import { polygonAreaM2, polygonPerimeterM, lineLengthM, polygonCentroid } from '../utils/mapUtils'

export default function useDrawingTools({ initialPoints = [], onPointsChange }) {
  const [points, setPoints] = useState(initialPoints)
  const pointsRef = useRef(points)
  const [mode, setMode] = useState('polygon')

  useEffect(() => {
    pointsRef.current = points
  }, [points])

  useEffect(() => {
    if (initialPoints && initialPoints.length > 0) {
      setPoints(initialPoints)
    }
  }, [initialPoints])

  const metrics = useMemo(() => {
    const coords = points.map((p) => [p.lat, p.lng])
    const areaM2 = mode === 'polygon' && coords.length >= 3 ? polygonAreaM2(coords) : 0
    const perimeterM = mode === 'polygon' && coords.length >= 3 ? polygonPerimeterM(coords) : 0
    const lineLen = mode === 'line' && coords.length >= 2 ? lineLengthM(coords) : 0
    const centroidArr = polygonCentroid(coords)
    const centroid = centroidArr[0] !== 0 || centroidArr[1] !== 0
      ? { lat: centroidArr[0], lng: centroidArr[1] }
      : null
    return { areaM2, perimeterM, lineLengthM: lineLen, centroid }
  }, [points, mode])

  const addPoint = useCallback((lat, lng) => {
    const newPt = { lat, lng }
    let updated
    if (mode === 'point') {
      updated = [newPt]
    } else {
      updated = [...pointsRef.current, newPt]
    }
    setPoints(updated)
    if (onPointsChange) {
      onPointsChange(updated.map((p) => [p.lat, p.lng]))
    }
  }, [mode, onPointsChange])

  const removePoint = useCallback((index) => {
    const updated = pointsRef.current.filter((_, i) => i !== index)
    setPoints(updated)
    if (onPointsChange) {
      onPointsChange(updated.map((p) => [p.lat, p.lng]))
    }
  }, [onPointsChange])

  const updatePoint = useCallback((index, lat, lng) => {
    const updated = [...pointsRef.current]
    updated[index] = { lat, lng }
    setPoints(updated)
    if (onPointsChange) {
      onPointsChange(updated.map((p) => [p.lat, p.lng]))
    }
  }, [onPointsChange])

  const undoLast = useCallback(() => {
    if (pointsRef.current.length === 0) return
    const updated = pointsRef.current.slice(0, -1)
    setPoints(updated)
    if (onPointsChange) {
      onPointsChange(updated.length > 0 ? updated.map((p) => [p.lat, p.lng]) : [])
    }
  }, [onPointsChange])

  const resetPoints = useCallback(() => {
    setPoints([])
    if (onPointsChange) onPointsChange([])
  }, [onPointsChange])

  const setModeAndReset = useCallback((newMode) => {
    setMode(newMode)
  }, [])

  const completeBoundary = useCallback(() => {
    if (pointsRef.current.length < 3) return
    const centroid = computeCentroid(pointsRef.current)
    return { lat: parseFloat(centroid.lat.toFixed(6)), lng: parseFloat(centroid.lng.toFixed(6)) }
  }, [])

  return {
    points,
    pointsRef,
    mode,
    metrics,
    setMode: setModeAndReset,
    addPoint,
    removePoint,
    updatePoint,
    undoLast,
    resetPoints,
    completeBoundary,
  }
}
