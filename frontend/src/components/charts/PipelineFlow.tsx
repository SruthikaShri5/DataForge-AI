import { Database, Filter, Scale, Shuffle, Cpu, CheckCircle, ArrowRight } from 'lucide-react'

interface PipelineConfig {
  model: string
  scaler: string
  imputer_numeric: string
  balancing?: string
  feature_selection?: string | null
  power_transform?: boolean
}

interface Step {
  icon: React.ElementType
  label: string
  value: string
  color: string
  active: boolean
}

export function PipelineFlow({ config, score, taskType }: { config: PipelineConfig; score?: number; taskType?: string }) {
  const steps: Step[] = [
    {
      icon: Database,
      label: 'Input',
      value: 'Raw CSV',
      color: '#06B6D4',
      active: true,
    },
    {
      icon: Filter,
      label: 'Imputer',
      value: config.imputer_numeric ?? 'median',
      color: '#F59E0B',
      active: true,
    },
    {
      icon: Scale,
      label: 'Scaler',
      value: config.scaler ?? 'none',
      color: '#38BDF8',
      active: (config.scaler ?? 'none') !== 'none',
    },
    {
      icon: Shuffle,
      label: 'Balancing',
      value: config.balancing ?? 'none',
      color: '#F43F5E',
      active: (config.balancing ?? 'none') !== 'none',
    },
    {
      icon: Filter,
      label: 'Feat. Selection',
      value: config.feature_selection ?? 'none',
      color: '#6EE7B7',
      active: !!config.feature_selection && config.feature_selection !== 'none',
    },
    {
      icon: Cpu,
      label: 'Model',
      value: config.model,
      color: '#10B981',
      active: true,
    },
    {
      icon: CheckCircle,
      label: 'Output',
      value: taskType === 'regression' ? 'Prediction' : 'Class + Prob',
      color: '#34D399',
      active: true,
    },
  ]

  return (
    <div className="space-y-4">
      {/* Score banner */}
      {score != null && (
        <div className="flex items-center justify-between px-4 py-3 rounded-xl"
          style={{ background: 'rgba(16,185,129,0.08)', border: '1px solid rgba(16,185,129,0.2)' }}>
          <span className="text-xs font-semibold" style={{ color: 'var(--text-muted)' }}>
            Best Pipeline · {taskType === 'regression' ? 'R²' : 'F1'} Score
          </span>
          <span className="text-lg font-black" style={{ color: 'var(--emerald-light)' }}>
            {score.toFixed(4)}
          </span>
        </div>
      )}

      {/* Flow */}
      <div className="flex flex-wrap items-center gap-2">
        {steps.map((step, i) => (
          <div key={step.label} className="flex items-center gap-2">
            {/* Step box */}
            <div
              className="flex flex-col items-center gap-1.5 px-3 py-3 rounded-xl transition-all duration-200"
              style={{
                background: step.active ? `${step.color}12` : 'rgba(255,255,255,0.02)',
                border: `1px solid ${step.active ? `${step.color}35` : 'rgba(255,255,255,0.06)'}`,
                opacity: step.active ? 1 : 0.35,
                minWidth: '80px',
              }}
            >
              <div className="w-8 h-8 rounded-lg flex items-center justify-center"
                style={{
                  background: step.active ? `${step.color}20` : 'transparent',
                  border: `1px solid ${step.active ? `${step.color}40` : 'transparent'}`,
                }}>
                <step.icon className="w-4 h-4" style={{ color: step.active ? step.color : 'var(--text-muted)' }} />
              </div>
              <p className="text-[9px] font-bold uppercase tracking-wider text-center"
                style={{ color: step.active ? 'var(--text-muted)' : 'var(--text-muted)', opacity: step.active ? 1 : 0.5 }}>
                {step.label}
              </p>
              <p className="text-[10px] font-black capitalize text-center leading-tight"
                style={{ color: step.active ? step.color : 'var(--text-muted)' }}>
                {step.value}
              </p>
            </div>
            {/* Arrow */}
            {i < steps.length - 1 && (
              <ArrowRight className="w-3.5 h-3.5 flex-shrink-0" style={{ color: 'rgba(255,255,255,0.15)' }} />
            )}
          </div>
        ))}
      </div>

      {/* Power transform note */}
      {config.power_transform && (
        <p className="text-xs px-1" style={{ color: 'var(--text-muted)' }}>
          ⚡ Power transform (Yeo-Johnson) applied to skewed numerical features
        </p>
      )}
    </div>
  )
}
