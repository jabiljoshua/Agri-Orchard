import { useState, useEffect } from 'react'
import { useLanguage } from '../../context/LanguageContext'

export default function MapErrorBoundary({ children, fallback, onError }) {
  const [hasError, setHasError] = useState(false)
  const [error, setError] = useState(null)
  const { t } = useLanguage()

  useEffect(() => {
    const handler = (e) => {
      if (e.message && (e.message.includes('leaflet') || e.message.includes('map') || e.message.includes('tile'))) {
        setHasError(true)
        setError(e)
        onError?.(e)
      }
    }
    window.addEventListener('error', handler)
    return () => window.removeEventListener('error', handler)
  }, [onError])

  if (hasError) {
    if (fallback) return fallback
    return (
      <div className="flex items-center justify-center h-full min-h-[400px] bg-olive-950/50 border border-rose-500/30 rounded-xl p-6">
        <div className="text-center">
          <div className="text-4xl mb-3">🗺️</div>
          <h3 className="text-lg font-bold text-rose-400 mb-2">
            {t('farmMap.mapLoadError') || 'Failed to load map'}
          </h3>
          <p className="text-sm text-muted/70 mb-4">
            {t('farmMap.mapLoadErrorDesc') || 'Unable to load the map. This could be due to network issues, missing map tiles, or browser compatibility.'}
          </p>
          <details className="text-left text-xs text-muted/50 mb-4 max-w-md mx-auto">
            <summary className="cursor-pointer mb-1">Technical Details</summary>
            <pre className="bg-black/30 p-2 rounded overflow-auto">{error?.message || 'Unknown error'}</pre>
          </details>
          <button
            onClick={() => {
              setHasError(false)
              setError(null)
              window.location.reload()
            }}
            className="btn-primary text-sm"
          >
            {t('common.tryAgain') || 'Try Again'}
          </button>
        </div>
      </div>
    )
  }

  return children
}