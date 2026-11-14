import { cloneElement, isValidElement, useEffect, useId, useRef, useState } from 'react'
import { motion, AnimatePresence } from 'framer-motion'

export default function Tooltip({ text, children, position = 'top', className = '' }) {
  const [isVisible, setIsVisible] = useState(false)
  const tooltipId = useId()
  const wrapperRef = useRef(null)

  const positions = {
    top: 'bottom-full left-1/2 -translate-x-1/2 mb-2',
    bottom: 'top-full left-1/2 -translate-x-1/2 mt-2',
    left: 'right-full top-1/2 -translate-y-1/2 mr-2',
    right: 'left-full top-1/2 -translate-y-1/2 ml-2',
  }

  useEffect(() => {
    if (!isVisible) return

    const handleKeyDown = (event) => {
      if (event.key === 'Escape') setIsVisible(false)
    }
    const handlePointerDown = (event) => {
      if (!wrapperRef.current?.contains(event.target)) setIsVisible(false)
    }

    document.addEventListener('keydown', handleKeyDown)
    document.addEventListener('pointerdown', handlePointerDown)
    return () => {
      document.removeEventListener('keydown', handleKeyDown)
      document.removeEventListener('pointerdown', handlePointerDown)
    }
  }, [isVisible])

  const describedChild = isValidElement(children)
    ? cloneElement(children, {
        'aria-describedby': [children.props['aria-describedby'], tooltipId].filter(Boolean).join(' '),
      })
    : children

  return (
    <span
      ref={wrapperRef}
      className={`relative inline-flex items-center ${className}`}
      onMouseEnter={() => setIsVisible(true)}
      onMouseLeave={() => setIsVisible(false)}
      onFocus={() => setIsVisible(true)}
      onBlur={() => setIsVisible(false)}
      onClick={() => setIsVisible(true)}
    >
      {describedChild}
      {text && <span id={tooltipId} className="sr-only">{text}</span>}
      <AnimatePresence>
        {isVisible && text && (
          <motion.span
            initial={{ opacity: 0, scale: 0.95 }}
            animate={{ opacity: 1, scale: 1 }}
            exit={{ opacity: 0, scale: 0.95 }}
            transition={{ duration: 0.15 }}
            className={`absolute ${positions[position] || positions.top} z-50 px-2.5 py-1 text-[11px] font-medium text-primary bg-olive-950/95 border border-white/10 rounded-lg shadow-xl backdrop-blur-md pointer-events-none whitespace-normal max-w-xs text-center`}
            role="tooltip"
            aria-hidden="true"
          >
            {text}
          </motion.span>
        )}
      </AnimatePresence>
    </span>
  )
}
