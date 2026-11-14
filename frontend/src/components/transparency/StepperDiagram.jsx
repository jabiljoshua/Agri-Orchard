import { useState } from 'react'
import { motion, AnimatePresence } from 'framer-motion'
import { useLanguage } from '../../context/LanguageContext'

export const AGENT_STEPS = [
  {
    id: 'location',
    key: 'research.pipeline.step1',
    shortKey: 'research.pipeline.step1Short',
    icon: '📍',
    color: 'green',
    accentColor: '#52B788',
    model: 'Rule Engine + Climatology Lookup',
    inputs: 'research.pipeline.inputs.location',
    outputs: 'research.pipeline.outputs.location',
    description: 'research.pipeline.desc.location',
    technicalDetails: 'Takes farm latitude/longitude and physical soil tests (pH, moisture %, drainage category). Checks against local Indian climatological database (weather_samples.json) to derive baseline thermal unit accumulation, monsoon rainfall schedules, and historical district crop success priors.',
  },
  {
    id: 'suitability',
    key: 'research.pipeline.step2',
    shortKey: 'research.pipeline.step2Short',
    icon: '🌱',
    color: 'emerald',
    accentColor: '#40916C',
    model: 'XGBoost (40%) + Multi-Param Rules (60%)',
    inputs: 'research.pipeline.inputs.suitability',
    outputs: 'research.pipeline.outputs.suitability',
    description: 'research.pipeline.desc.suitability',
    technicalDetails: 'Evaluates 57 crops across 3 sub-indices: Climate Score (temp & humidity ranges), Soil Score (pH, texture match, electrical conductivity), and Water Score (crop water requirement vs available irrigation). Blends rule score with trained XGBoost multi-class posterior probability.',
  },
  {
    id: 'yield',
    key: 'research.pipeline.step3',
    shortKey: 'research.pipeline.step3Short',
    icon: '📈',
    color: 'gold',
    accentColor: '#e5b826',
    model: 'Ridge Regression (70%) + Literature Baselines (30%)',
    inputs: 'research.pipeline.inputs.yield',
    outputs: 'research.pipeline.outputs.yield',
    description: 'research.pipeline.desc.yield',
    technicalDetails: 'Estimates projected tonnage per acre based on soil health index and micro-climate parameters using Ridge regression. Modulates by suitability score factor and combines with market modal price data to estimate expected gross revenue and initial establishment capital per acre.',
  },
  {
    id: 'disease',
    key: 'research.pipeline.step4',
    shortKey: 'research.pipeline.step4Short',
    icon: '🛡️',
    color: 'terracotta',
    accentColor: '#d4501f',
    model: 'Gradient Boosting Classifier (40%) + Pathology Profiles (60%)',
    inputs: 'research.pipeline.inputs.disease',
    outputs: 'research.pipeline.outputs.disease',
    description: 'research.pipeline.desc.disease',
    technicalDetails: 'Assesses pathogen vulnerability for susceptible fruit crops under prevailing thermal and moisture conditions (e.g. Powdery Mildew in high humidity mango orchards, Sigatoka Leaf Spot in bananas). Generates a 0-100 severity index and maps actionable preventive biological/chemical interventions.',
  },
  {
    id: 'recommendation',
    key: 'research.pipeline.step5',
    shortKey: 'research.pipeline.step5Short',
    icon: '🎯',
    color: 'sky',
    accentColor: '#27a8bc',
    model: 'Multi-Criteria Constraint Solver & Explainer',
    inputs: 'research.pipeline.inputs.recommendation',
    outputs: 'research.pipeline.outputs.recommendation',
    description: 'research.pipeline.desc.recommendation',
    technicalDetails: 'Applies Pareto-optimal trade-off ranking across suitability, net margin, and pathogen hazard. Applies seasonal compatibility penalties (0.3x for off-season) and filters out crops with <5% overall suitability. Formulates localized, plain-language agronomic explanations with prioritized rationale.',
  },
]

const COLOR_CLASSES = {
  green: {
    bg: 'bg-green-500/20',
    border: 'border-green-500/40',
    text: 'text-green-300',
    ring: 'ring-green-500/40',
    badge: 'bg-green-950/60 text-green-300 border-green-500/30',
  },
  emerald: {
    bg: 'bg-emerald-500/20',
    border: 'border-emerald-500/40',
    text: 'text-emerald-300',
    ring: 'ring-emerald-500/40',
    badge: 'bg-emerald-950/60 text-emerald-300 border-emerald-500/30',
  },
  gold: {
    bg: 'bg-amber-500/20',
    border: 'border-amber-500/40',
    text: 'text-amber-300',
    ring: 'ring-amber-500/40',
    badge: 'bg-amber-950/60 text-amber-300 border-amber-500/30',
  },
  terracotta: {
    bg: 'bg-rose-500/20',
    border: 'border-rose-500/40',
    text: 'text-rose-300',
    ring: 'ring-rose-500/40',
    badge: 'bg-rose-950/60 text-rose-300 border-rose-500/30',
  },
  sky: {
    bg: 'bg-sky-500/20',
    border: 'border-sky-500/40',
    text: 'text-sky-300',
    ring: 'ring-sky-500/40',
    badge: 'bg-sky-950/60 text-sky-300 border-sky-500/30',
  },
}

export function StepperDiagram({ activeStep: propActiveStep, onStepClick, className = '' }) {
  const { t } = useLanguage()
  const [internalActiveStep, setInternalActiveStep] = useState('location')
  const activeStep = propActiveStep || internalActiveStep

  const handleSelectStep = (id) => {
    setInternalActiveStep(id)
    onStepClick?.(id)
  }

  const selectedStepData = AGENT_STEPS.find((s) => s.id === activeStep) || AGENT_STEPS[0]
  const selectedColors = COLOR_CLASSES[selectedStepData.color] || COLOR_CLASSES.green

  return (
    <div className={`space-y-6 ${className}`} role="region" aria-label="Five-Agent Pipeline Architecture">
      {/* Visual Stepper Bar */}
      <div className="p-4 rounded-2xl glass-card overflow-x-auto">
        <div className="flex items-center justify-between min-w-[640px] relative px-4 py-2">
          {/* Connecting line behind icons */}
          <div className="absolute top-1/2 left-8 right-8 -translate-y-1/2 h-0.5 bg-gradient-to-r from-green-500/30 via-gold-500/30 to-sky-500/30 z-0" />

          {AGENT_STEPS.map((step, index) => {
            const isSelected = activeStep === step.id
            const colors = COLOR_CLASSES[step.color]

            return (
              <button
                key={step.id}
                type="button"
                onClick={() => handleSelectStep(step.id)}
                className="relative z-10 flex flex-col items-center group focus:outline-none"
                aria-pressed={isSelected}
                aria-label={`Step ${index + 1}: ${t(step.shortKey) || step.id}`}
              >
                <div
                  className={`w-12 h-12 rounded-2xl flex items-center justify-center text-xl transition-all duration-300 border-2 ${
                    isSelected
                      ? `${colors.bg} ${colors.border} scale-110 shadow-lg ring-2 ${colors.ring}`
                      : 'bg-olive-950/90 border-white/10 hover:border-white/30 text-muted/60'
                  }`}
                >
                  <span aria-hidden="true">{step.icon}</span>
                </div>
                <span className="text-[11px] font-bold mt-2 text-center text-primary group-hover:text-gold-400 transition-colors max-w-[100px] truncate">
                  {t(step.shortKey) || step.id}
                </span>
                <span className="text-[10px] text-muted/60 font-mono">
                  Agent 0{index + 1}
                </span>
              </button>
            )
          })}
        </div>
      </div>

      {/* Active Agent Interactive Detail Card */}
      <AnimatePresence mode="wait">
        <motion.div
          key={selectedStepData.id}
          initial={{ opacity: 0, y: 8 }}
          animate={{ opacity: 1, y: 0 }}
          exit={{ opacity: 0, y: -8 }}
          transition={{ duration: 0.2 }}
          className={`p-5 rounded-2xl border ${selectedColors.border} ${selectedColors.bg} glass-card`}
        >
          <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3 border-b border-white/10 pb-4 mb-4">
            <div className="flex items-center gap-3">
              <span className="w-12 h-12 rounded-xl bg-white/10 flex items-center justify-center text-2xl border border-white/10">
                {selectedStepData.icon}
              </span>
              <div>
                <div className="flex items-center gap-2">
                  <span className="text-xs uppercase tracking-wider font-bold text-gold-400 font-mono">
                    Step 0{AGENT_STEPS.findIndex((s) => s.id === selectedStepData.id) + 1} of 05
                  </span>
                  <span className={`text-[10px] px-2 py-0.5 rounded-full border font-mono ${selectedColors.badge}`}>
                    {selectedStepData.model}
                  </span>
                </div>
                <h3 className="text-lg font-bold text-primary">
                  {t(selectedStepData.key) || selectedStepData.id}
                </h3>
              </div>
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4 text-xs">
            <div className="space-y-3">
              <div className="p-3 rounded-xl bg-black/20 border border-white/5">
                <span className="text-muted/60 uppercase font-bold tracking-wider text-[10px] block mb-1">
                  📥 {t('research.pipeline.inputsLabel') || 'Agent Inputs'}
                </span>
                <p className="text-primary font-medium">{t(selectedStepData.inputs)}</p>
              </div>

              <div className="p-3 rounded-xl bg-black/20 border border-white/5">
                <span className="text-muted/60 uppercase font-bold tracking-wider text-[10px] block mb-1">
                  📤 {t('research.pipeline.outputsLabel') || 'Agent Outputs'}
                </span>
                <p className="text-primary font-medium">{t(selectedStepData.outputs)}</p>
              </div>
            </div>

            <div className="p-3 rounded-xl bg-black/20 border border-white/5 flex flex-col justify-between">
              <div>
                <span className="text-muted/60 uppercase font-bold tracking-wider text-[10px] block mb-1">
                  ⚙️ Agronomic & Algorithmic Rationale
                </span>
                <p className="text-primary/90 leading-relaxed mb-3">
                  {t(selectedStepData.description)}
                </p>
                <p className="text-muted/80 leading-relaxed text-[11px] border-t border-white/5 pt-2">
                  {selectedStepData.technicalDetails}
                </p>
              </div>
            </div>
          </div>
        </motion.div>
      </AnimatePresence>
    </div>
  )
}

export default StepperDiagram