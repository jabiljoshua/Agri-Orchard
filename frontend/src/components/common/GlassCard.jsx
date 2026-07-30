export default function GlassCard({ children, variant = 'default', className = '', ...props }) {
  const variants = {
    default: 'glass-card',
    bright: 'glass-card-bright',
    green: 'glass-card-green',
    gold: 'glass-card-gold',
    sky: 'glass-card-sky',
    terracotta: 'glass-card-terracotta',
  }

  return (
    <div className={`${variants[variant] || variants.default} p-4 ${className}`} {...props}>
      {children}
    </div>
  )
}
