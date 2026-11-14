import { useState, useId } from 'react'
import { motion, AnimatePresence } from 'framer-motion'
import { useLanguage } from '../../context/LanguageContext'

export function AccordionItem({ title, children, defaultOpen = false, icon, className = '' }) {
  const [isOpen, setIsOpen] = useState(defaultOpen)
  const { t } = useLanguage()
  const contentId = useId()
  const titleId = useId()

  return (
    <div className={`border-b border-white/5 ${className}`}>
      <button
        type="button"
        onClick={() => setIsOpen(!isOpen)}
        className="w-full flex items-center justify-between p-4 text-left focus:outline-none focus-visible:ring-2 focus-visible:ring-green-500/50 focus-visible:ring-offset-2 focus-visible:ring-offset-olive-950"
        aria-expanded={isOpen}
        aria-controls={contentId}
        id={titleId}
      >
        <div className="flex items-center gap-3">
          {icon && <span className="text-base" aria-hidden="true">{icon}</span>}
          <h3 className="text-sm font-bold text-primary">{title}</h3>
        </div>
        <span className={`transition-transform duration-200 ${isOpen ? 'rotate-180' : ''}`} aria-hidden="true">
          ▼
        </span>
      </button>
      <AnimatePresence>
        {isOpen && (
          <motion.div
            id={contentId}
            initial={{ height: 0, opacity: 0 }}
            animate={{ height: 'auto', opacity: 1 }}
            exit={{ height: 0, opacity: 0 }}
            className="overflow-hidden"
            role="region"
            aria-labelledby={titleId}
          >
            <div className="p-4 pt-0">
              {children}
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  )
}

export function Accordion({ items, className = '', allowMultiple = false }) {
  const accordionId = useId()
  const [openItems, setOpenItems] = useState(
    () => items.filter(i => i.defaultOpen).map(i => i.title)
  )

  const toggleItem = (title) => {
    setOpenItems(prev => {
      if (allowMultiple) {
        return prev.includes(title) ? prev.filter(t => t !== title) : [...prev, title]
      }
      return prev.includes(title) ? [] : [title]
    })
  }

  return (
    <div className={`glass-card ${className}`} role="region" aria-label="Accordion">
      {items.map((item, index) => {
        const isOpen = openItems.includes(item.title)
        return (
          <div key={index} className="border-b border-white/5 last:border-0">
            <button
              type="button"
              onClick={() => toggleItem(item.title)}
              className="w-full flex items-center justify-between p-4 text-left focus:outline-none focus-visible:ring-2 focus-visible:ring-green-500/50 focus-visible:ring-offset-2 focus-visible:ring-offset-olive-950"
              aria-expanded={isOpen}
              aria-controls={`${accordionId}-content-${index}`}
              id={`${accordionId}-title-${index}`}
            >
              <div className="flex items-center gap-3">
                {item.icon && <span className="text-base" aria-hidden="true">{item.icon}</span>}
                <h3 className="text-sm font-bold text-primary">{item.title}</h3>
              </div>
              <span className={`transition-transform duration-200 ${isOpen ? 'rotate-180' : ''}`} aria-hidden="true">
                ▼
              </span>
            </button>
            <AnimatePresence>
              {isOpen && (
                <motion.div
                  id={`${accordionId}-content-${index}`}
                  initial={{ height: 0, opacity: 0 }}
                  animate={{ height: 'auto', opacity: 1 }}
                  exit={{ height: 0, opacity: 0 }}
                  className="overflow-hidden"
                  role="region"
                  aria-labelledby={`${accordionId}-title-${index}`}
                >
                  <div className="p-4 pt-0">
                    {item.content}
                  </div>
                </motion.div>
              )}
            </AnimatePresence>
          </div>
        )
      })}
    </div>
  )
}

export default Accordion