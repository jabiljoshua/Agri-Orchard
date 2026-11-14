import { useEffect, useRef } from 'react'
import { motion, AnimatePresence } from 'framer-motion'
import { useLanguage } from '../../context/LanguageContext'

export default function ConfirmDialog({
  isOpen,
  onClose,
  onConfirm,
  title,
  message,
  confirmText = 'Delete',
  cancelText = 'Cancel',
  variant = 'danger', // 'danger' | 'warning' | 'primary'
  loading = false,
}) {
  const { t } = useLanguage()
  const dialogRef = useRef(null)
  const cancelRef = useRef(null)
  const onCloseRef = useRef(onClose)
  const loadingRef = useRef(loading)

  useEffect(() => {
    onCloseRef.current = onClose
    loadingRef.current = loading
  }, [onClose, loading])

  useEffect(() => {
    if (!isOpen) return
    const previousFocus = document.activeElement
    cancelRef.current?.focus()

    const handleKeyDown = (event) => {
      if (event.key === 'Escape' && !loadingRef.current) {
        event.preventDefault()
        onCloseRef.current?.()
        return
      }
      if (event.key !== 'Tab') return
      const focusable = dialogRef.current?.querySelectorAll(
        'button:not([disabled]), [href], input:not([disabled]), select:not([disabled]), textarea:not([disabled]), [tabindex]:not([tabindex="-1"])'
      )
      if (!focusable?.length) return
      const first = focusable[0]
      const last = focusable[focusable.length - 1]
      if (event.shiftKey && document.activeElement === first) {
        event.preventDefault()
        last.focus()
      } else if (!event.shiftKey && document.activeElement === last) {
        event.preventDefault()
        first.focus()
      }
    }

    document.addEventListener('keydown', handleKeyDown)
    return () => {
      document.removeEventListener('keydown', handleKeyDown)
      if (previousFocus instanceof HTMLElement) previousFocus.focus()
    }
  }, [isOpen])

  if (!isOpen) return null

  const variantStyles = {
    danger: 'bg-red-500/20 border-red-500/40 text-red-400 hover:bg-red-500/30',
    warning: 'bg-amber-500/20 border-amber-500/40 text-amber-400 hover:bg-amber-500/30',
    primary: 'bg-green-500/20 border-green-500/40 text-green-300 hover:bg-green-500/30',
  }

  const iconMap = {
    danger: '⚠️',
    warning: '⚠️',
    primary: 'ℹ️',
  }

  return (
    <AnimatePresence>
      <motion.div
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        exit={{ opacity: 0 }}
        className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-sm"
        onClick={() => { if (!loading) onClose?.() }}
      >
        <motion.div
          ref={dialogRef}
          initial={{ opacity: 0, scale: 0.9, y: 20 }}
          animate={{ opacity: 1, scale: 1, y: 0 }}
          exit={{ opacity: 0, scale: 0.9, y: -20 }}
          className="app-modal backdrop-blur-xl rounded-2xl p-6 w-full max-w-md mx-4"
          onClick={(e) => e.stopPropagation()}
          role="dialog"
          aria-modal="true"
          aria-labelledby="confirm-dialog-title"
          aria-describedby="confirm-dialog-message"
          tabIndex={-1}
        >
          <div className="flex items-center gap-3 mb-4">
            <div className="w-12 h-12 rounded-full bg-white/5 flex items-center justify-center text-2xl">
              {iconMap[variant]}
            </div>
            <h3 id="confirm-dialog-title" className="text-lg font-extrabold text-primary">
              {title || t('common.confirm') || 'Confirm Action'}
            </h3>
          </div>

          <p id="confirm-dialog-message" className="text-sm text-muted/80 mb-6 leading-relaxed">
            {message}
          </p>

          <div className="flex items-center justify-end gap-3">
            <motion.button
              ref={cancelRef}
              type="button"
              onClick={onClose}
              disabled={loading}
              whileHover={{ scale: 1.02 }}
              whileTap={{ scale: 0.98 }}
              className="app-inset app-hover px-5 py-2.5 rounded-xl font-semibold text-sm text-muted/80 transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
            >
              {cancelText}
            </motion.button>
            <motion.button
              type="button"
              onClick={onConfirm}
              disabled={loading}
              whileHover={{ scale: 1.02 }}
              whileTap={{ scale: 0.98 }}
              className={`px-5 py-2.5 rounded-xl font-semibold text-sm transition-colors disabled:opacity-50 disabled:cursor-not-allowed ${variantStyles[variant]}`}
            >
              {loading ? '⏳' : confirmText}
            </motion.button>
          </div>
        </motion.div>
      </motion.div>
    </AnimatePresence>
  )
}