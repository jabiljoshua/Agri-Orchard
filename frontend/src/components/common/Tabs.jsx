import { useState, useMemo, useRef } from 'react'
import { motion, AnimatePresence } from 'framer-motion'
import { useLanguage } from '../../context/LanguageContext'

export function TabList({ tabs, activeTab, onChange, className = '', variant = 'default' }) {
  const { t } = useLanguage()
  const tabRefs = useRef([])

  const handleKeyDown = (event, index) => {
    let nextIndex = null
    if (event.key === 'ArrowRight' || event.key === 'ArrowDown') {
      nextIndex = (index + 1) % tabs.length
    } else if (event.key === 'ArrowLeft' || event.key === 'ArrowUp') {
      nextIndex = (index - 1 + tabs.length) % tabs.length
    } else if (event.key === 'Home') {
      nextIndex = 0
    } else if (event.key === 'End') {
      nextIndex = tabs.length - 1
    }
    if (nextIndex === null) return
    event.preventDefault()
    onChange(tabs[nextIndex].value)
    tabRefs.current[nextIndex]?.focus()
  }

  const variantStyles = {
    default: {
      container: 'bg-white/5 rounded-xl p-1',
      tab: 'rounded-lg px-4 py-2 text-sm font-medium transition-all duration-200',
      active: 'bg-green-700/30 text-green-300 shadow-sm',
      inactive: 'text-muted/70 hover:text-primary hover:bg-white/5',
    },
    underline: {
      container: 'border-b border-white/10',
      tab: 'px-4 py-3 text-sm font-medium border-b-2 transition-all duration-200',
      active: 'border-green-500 text-green-400',
      inactive: 'border-transparent text-muted/70 hover:text-primary hover:border-white/20',
    },
    pills: {
      container: 'flex gap-2 bg-white/5 rounded-xl p-1',
      tab: 'rounded-lg px-5 py-2.5 text-sm font-medium transition-all duration-200',
      active: 'bg-green-700/30 text-green-300',
      inactive: 'text-muted/70 hover:text-primary hover:bg-white/5',
    },
  }

  const styles = variantStyles[variant] || variantStyles.default

  return (
    <div className={`flex ${variant === 'underline' ? 'flex-wrap' : ''} ${className}`} role="tablist" aria-label="Tab navigation">
      {tabs.map((tab, index) => {
        const isActive = activeTab === tab.value
        return (
          <motion.button
            key={tab.value}
            ref={(node) => { tabRefs.current[index] = node }}
            type="button"
            role="tab"
            aria-selected={isActive}
            aria-controls={`tabpanel-${tab.value}`}
            id={`tab-${tab.value}`}
            tabIndex={isActive ? 0 : -1}
            onClick={() => onChange(tab.value)}
            onKeyDown={(event) => handleKeyDown(event, index)}
            className={`flex items-center gap-2 ${styles.tab} ${isActive ? styles.active : styles.inactive}`}
            whileHover={{ scale: 1.02 }}
            whileTap={{ scale: 0.98 }}
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: index * 0.05 }}
          >
            {tab.icon && <span aria-hidden="true">{tab.icon}</span>}
            <span>{tab.label}</span>
            {tab.badge && (
              <span className="px-1.5 py-0.5 text-[10px] font-bold rounded-full bg-green-500/20 text-green-400 border border-green-500/30">
                {tab.badge}
              </span>
            )}
          </motion.button>
        )
      })}
    </div>
  )
}

export function TabPanels({ tabs, activeTab, className = '' }) {
  return (
    <AnimatePresence mode="wait" initial={false}>
      {tabs.filter((tab) => tab.value === activeTab).map((tab) => (
        <motion.div
          key={tab.value}
          initial={{ opacity: 0, y: 12 }}
          animate={{ opacity: 1, y: 0 }}
          exit={{ opacity: 0, y: -12 }}
          transition={{ duration: 0.2 }}
          role="tabpanel"
          id={`tabpanel-${tab.value}`}
          aria-labelledby={`tab-${tab.value}`}
          className={className}
        >
          {tab.content}
        </motion.div>
      ))}
    </AnimatePresence>
  )
}

export function Tabs({ tabs, defaultTab, onChange, className = '', variant = 'default' }) {
  const [activeTab, setActiveTab] = useState(defaultTab || tabs[0]?.value)

  const handleChange = (value) => {
    setActiveTab(value)
    onChange?.(value)
  }

  const tabValues = useMemo(() => tabs.map(t => t.value), [tabs])

  return (
    <div className={className} data-tab-values={tabValues.join(',')}>
      <TabList tabs={tabs} activeTab={activeTab} onChange={handleChange} variant={variant} />
      <TabPanels tabs={tabs} activeTab={activeTab} />
    </div>
  )
}

export default Tabs