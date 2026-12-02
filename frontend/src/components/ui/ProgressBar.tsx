export function ProgressBar({ value, max = 100, label, color = 'sage', showValue = true, size = 'md' }:
  { value: number; max?: number; label?: string
    color?: 'sage'|'mist'|'lilac'|'peach'|'rose'|'blue'|'green'|'yellow'|'red'|'indigo'
    showValue?: boolean; size?: 'sm'|'md' }) {
  const pct = Math.min(100, Math.round((value / max) * 100))
  const barClass = `progress-bar-${color}`
  const h = size === 'sm' ? 'h-1.5' : 'h-2.5'
  return (
    <div>
      {(label || showValue) && (
        <div className="flex justify-between items-center mb-1.5">
          {label && <span className="text-xs font-medium" style={{ color: 'var(--muted-foreground)' }}>{label}</span>}
          {showValue && <span className="text-xs font-bold" style={{ color: 'var(--foreground)' }}>{pct}%</span>}
        </div>
      )}
      <div className={`progress-track ${h}`}>
        <div className={`${h} rounded-full transition-all duration-700 ${barClass}`} style={{ width: `${pct}%` }} />
      </div>
    </div>
  )
}
