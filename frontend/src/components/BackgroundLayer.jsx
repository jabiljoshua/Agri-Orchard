import { useState, useEffect, useCallback } from 'react'

const PARTICLE_COUNT = 14

const particles = Array.from({ length: PARTICLE_COUNT }, (_, i) => ({
  id: i,
  left: Math.random() * 100,
  delay: Math.random() * 20,
  duration: 16 + Math.random() * 12,
  size: 2 + Math.random() * 3,
  variant: Math.floor(Math.random() * 3) + 1,
}))

export default function BackgroundLayer() {
  const [mouse, setMouse] = useState({ x: 0, y: 0 })
  const [reduced, setReduced] = useState(false)

  useEffect(() => {
    const mq = window.matchMedia('(max-width: 768px)')
    setReduced(mq.matches)
    const handler = (e) => setReduced(e.matches)
    mq.addEventListener('change', handler)
    return () => mq.removeEventListener('change', handler)
  }, [])

  const handleMouse = useCallback((e) => {
    const x = (e.clientX / window.innerWidth - 0.5) * 2
    const y = (e.clientY / window.innerHeight - 0.5) * 2
    setMouse({ x, y })
  }, [])

  useEffect(() => {
    window.addEventListener('mousemove', handleMouse)
    return () => window.removeEventListener('mousemove', handleMouse)
  }, [handleMouse])

  const pX = (amt) => mouse.x * amt
  const pY = (amt) => mouse.y * amt

  return (
    <div className="background-layer" aria-hidden="true">
      <div
        className="bg-blob bg-blob-1"
        style={{ transform: `translate3d(${pX(3)}px, ${pY(3)}px, 0)` }}
      />
      <div
        className="bg-blob bg-blob-2"
        style={{ transform: `translate3d(${pX(-2)}px, ${pY(4)}px, 0)` }}
      />
      <div
        className="bg-blob bg-blob-3"
        style={{ transform: `translate3d(${pX(4)}px, ${pY(-2)}px, 0)` }}
      />

      <div
        className="bg-beam bg-beam-1"
        style={{ transform: `translate3d(${pX(1.5)}px, ${pY(1.5)}px, 0)` }}
      />
      <div
        className="bg-beam bg-beam-2"
        style={{ transform: `translate3d(${pX(-1)}px, ${pY(2)}px, 0)` }}
      />

      {!reduced && (
        <>
          <div className="bg-silhouette bg-silhouette-row" />
          <div className="bg-silhouette bg-silhouette-leaf" />
        </>
      )}

      {(reduced ? particles.slice(0, 6) : particles).map((p) => (
        <div
          key={p.id}
          className={`bg-particle anim-particle-dot-${p.variant}`}
          style={{
            left: `${p.left}%`,
            animationDelay: `${p.delay}s`,
            animationDuration: `${p.duration}s`,
            width: `${p.size}px`,
            height: `${p.size}px`,
          }}
        />
      ))}
    </div>
  )
}
