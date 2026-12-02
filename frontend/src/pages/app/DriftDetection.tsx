import { useState, useRef, useEffect } from 'react'
import { Activity, Upload, AlertTriangle, CheckCircle, ChevronDown, ChevronUp, Info } from 'lucide-react'
import { datasetsApi, driftApi } from '../../services/api'
import type { Dataset } from '../../types'
import { Spinner } from '../../components/ui/Spinner'

interface DriftFeature {
  feature: string
  shift: 'high' | 'medium' | 'low' | 'unknown'
  details: Record<string, unknown>
}

interface DriftResult {
  reference_dataset: string
  new_dataset: string
  features_compared: number
  has_significant_drift: boolean
  summary: { high_shift: number; medium_shift: number; low_shift: number }
  feature_drift: DriftFeature[]
  warning: string
}

const shiftColors: Record<string, string> = {
  high:    'var(--coral)',
  medium:  'var(--amber)',
  low:     'var(--teal)',
  unknown: 'var(--text-muted)',
}

const shiftBg: Record<string, string> = {
  high:    'rgba(248,113,113,0.12)',
  medium:  'rgba(251,191,36,0.12)',
  low:     'rgba(20,184,166,0.10)',
  unknown: 'var(--bg-elevated)',
}

export function DriftDetection() {
  const [datasets, setDatasets]       = useState<Dataset[]>([])
  const [loadingDs, setLoadingDs]     = useState(false)
  const [selectedDs, setSelectedDs]   = useState<string>('')
  const [newFile, setNewFile]         = useState<File | null>(null)
  const [running, setRunning]         = useState(false)
  const [result, setResult]           = useState<DriftResult | null>(null)
  const [error, setError]             = useState<string | null>(null)
  const [expanded, setExpanded]       = useState<Set<string>>(new Set())
  const fileRef = useRef<HTMLInputElement>(null)

  const loadDatasets = async () => {
    if (datasets.length > 0) return
    setLoadingDs(true)
    try {
      const res = await datasetsApi.list(0, 100)
      setDatasets((res.data.datasets as Dataset[]).filter(d => d.status === 'ready'))
    } catch {
      setError('Failed to load datasets')
    } finally {
      setLoadingDs(false)
    }
  }

  useEffect(() => { loadDatasets() }, []) // eslint-disable-line react-hooks/exhaustive-deps

  const handleCompare = async () => {
    if (!selectedDs || !newFile) return
    setRunning(true)
    setError(null)
    setResult(null)
    try {
      const res = await driftApi.compare(selectedDs, newFile)
      setResult(res.data as DriftResult)
    } catch (e: unknown) {
      const msg = (e as { response?: { data?: { detail?: string } } })?.response?.data?.detail
      setError(msg || 'Drift comparison failed')
    } finally {
      setRunning(false)
    }
  }

  const toggle = (f: string) => {
    setExpanded(prev => {
      const next = new Set(prev)
      next.has(f) ? next.delete(f) : next.add(f)
      return next
    })
  }

  const selectedDsObj = datasets.find(d => d.id === selectedDs)

  return (
    <div className="page-wrapper">
      {/* Header */}
      <div className="flex items-center gap-3">
        <div className="w-10 h-10 rounded-xl flex items-center justify-center"
          style={{ background: 'rgba(56,189,248,0.12)', border: '1px solid rgba(56,189,248,0.2)' }}>
          <Activity className="w-5 h-5" style={{ color: 'var(--sky)' }} />
        </div>
        <div>
          <h1 className="page-title">Drift Detection</h1>
          <p className="text-sm mt-0.5" style={{ color: 'var(--text-secondary)' }}>
            Compare a reference dataset against new data to detect distribution shifts
          </p>
        </div>
      </div>

      {/* Config card */}
      <div className="card p-6 space-y-5">
        <h2 className="section-title">Configure Comparison</h2>

        {/* Reference dataset */}
        <div>
          <label className="label">Reference Dataset (baseline)</label>
          <select
            className="input"
            value={selectedDs}
            onChange={e => setSelectedDs(e.target.value)}
          >
            <option value="">
              {loadingDs ? 'Loading datasets…' : '— Select a ready dataset —'}
            </option>
            {datasets.map(d => (
              <option key={d.id} value={d.id}>
                {d.original_filename} ({d.row_count?.toLocaleString()} rows, {d.column_count} cols)
              </option>
            ))}
          </select>
          {selectedDsObj && (
            <p className="text-xs mt-1.5" style={{ color: 'var(--text-muted)' }}>
              Target: <span style={{ color: 'var(--teal)' }}>{selectedDsObj.target_column ?? 'not set'}</span>
              &nbsp;·&nbsp;Task: {selectedDsObj.task_type ?? 'not set'}
            </p>
          )}
        </div>

        {/* New file upload */}
        <div>
          <label className="label">New Dataset (to compare)</label>
          <div
            onClick={() => fileRef.current?.click()}
            className="rounded-xl border-2 border-dashed flex flex-col items-center justify-center gap-2 py-8 cursor-pointer transition-colors"
            style={{ borderColor: newFile ? 'var(--teal)' : 'var(--border)', background: 'var(--bg-elevated)' }}
            onDragOver={e => e.preventDefault()}
            onDrop={e => { e.preventDefault(); const f = e.dataTransfer.files[0]; if (f) setNewFile(f) }}
          >
            <Upload className="w-6 h-6" style={{ color: newFile ? 'var(--teal)' : 'var(--text-muted)' }} />
            {newFile
              ? <p className="text-sm font-semibold" style={{ color: 'var(--teal)' }}>{newFile.name}</p>
              : <p className="text-sm" style={{ color: 'var(--text-secondary)' }}>Drop a CSV here or click to browse</p>
            }
            <p className="text-xs" style={{ color: 'var(--text-muted)' }}>Only .csv files supported</p>
          </div>
          <input
            ref={fileRef}
            type="file"
            accept=".csv"
            className="hidden"
            onChange={e => { const f = e.target.files?.[0]; if (f) setNewFile(f) }}
          />
        </div>

        {error && (
          <div className="flex items-start gap-2 p-3 rounded-xl"
            style={{ background: 'rgba(248,113,113,0.1)', border: '1px solid rgba(248,113,113,0.2)' }}>
            <AlertTriangle className="w-4 h-4 mt-0.5 flex-shrink-0" style={{ color: 'var(--coral)' }} />
            <p className="text-sm" style={{ color: 'var(--coral-light)' }}>{error}</p>
          </div>
        )}

        <button
          className="btn-primary w-full"
          disabled={!selectedDs || !newFile || running}
          onClick={handleCompare}
        >
          {running ? <><Spinner size="sm" /> Running Analysis…</> : <><Activity className="w-4 h-4" /> Run Drift Detection</>}
        </button>
      </div>

      {/* Results */}
      {result && (
        <>
          {/* Summary banner */}
          <div className="card p-5" style={{
            borderColor: result.has_significant_drift ? 'rgba(248,113,113,0.3)' : 'rgba(20,184,166,0.3)',
            background: result.has_significant_drift ? 'rgba(248,113,113,0.06)' : 'rgba(20,184,166,0.06)',
          }}>
            <div className="flex items-center gap-3 mb-3">
              {result.has_significant_drift
                ? <AlertTriangle className="w-5 h-5 flex-shrink-0" style={{ color: 'var(--coral)' }} />
                : <CheckCircle className="w-5 h-5 flex-shrink-0" style={{ color: 'var(--teal)' }} />}
              <p className="font-semibold" style={{ color: result.has_significant_drift ? 'var(--coral-light)' : 'var(--teal)' }}>
                {result.warning}
              </p>
            </div>
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 text-center">
              {[
                { label: 'Features Compared', val: result.features_compared, color: 'var(--text-primary)' },
                { label: 'High Drift', val: result.summary.high_shift, color: 'var(--coral)' },
                { label: 'Medium Drift', val: result.summary.medium_shift, color: 'var(--amber)' },
                { label: 'Low / None', val: result.summary.low_shift, color: 'var(--teal)' },
              ].map(({ label, val, color }) => (
                <div key={label} className="rounded-xl p-3" style={{ background: 'var(--bg-elevated)', border: '1px solid var(--border)' }}>
                  <p className="text-xl font-black" style={{ color }}>{val}</p>
                  <p className="text-xs mt-0.5" style={{ color: 'var(--text-muted)' }}>{label}</p>
                </div>
              ))}
            </div>
            <p className="text-xs mt-3" style={{ color: 'var(--text-muted)' }}>
              Reference: <strong style={{ color: 'var(--text-secondary)' }}>{result.reference_dataset}</strong>
              &nbsp;→&nbsp;New: <strong style={{ color: 'var(--text-secondary)' }}>{result.new_dataset}</strong>
            </p>
          </div>

          {/* Per-feature breakdown */}
          <div className="card p-5">
            <h2 className="section-title mb-4">Feature-Level Drift</h2>
            <div className="space-y-2">
              {result.feature_drift.map(f => (
                <div key={f.feature} className="rounded-xl overflow-hidden"
                  style={{ border: `1px solid var(--border)`, background: 'var(--bg-elevated)' }}>
                  <button
                    className="w-full flex items-center justify-between px-4 py-3 text-left"
                    onClick={() => toggle(f.feature)}
                  >
                    <div className="flex items-center gap-3">
                      <span
                        className="text-xs font-bold px-2 py-0.5 rounded-full uppercase tracking-wide"
                        style={{ background: shiftBg[f.shift], color: shiftColors[f.shift] }}
                      >
                        {f.shift}
                      </span>
                      <span className="text-sm font-medium" style={{ color: 'var(--text-primary)' }}>{f.feature}</span>
                    </div>
                    {expanded.has(f.feature)
                      ? <ChevronUp className="w-4 h-4" style={{ color: 'var(--text-muted)' }} />
                      : <ChevronDown className="w-4 h-4" style={{ color: 'var(--text-muted)' }} />}
                  </button>

                  {expanded.has(f.feature) && (
                    <div className="px-4 pb-4 pt-1 border-t" style={{ borderColor: 'var(--border)' }}>
                      <div className="grid grid-cols-2 sm:grid-cols-3 gap-2 mt-2">
                        {Object.entries(f.details).map(([k, v]) => (
                          <div key={k} className="rounded-lg p-2.5"
                            style={{ background: 'var(--bg-base)', border: '1px solid var(--border)' }}>
                            <p className="text-xs" style={{ color: 'var(--text-muted)' }}>
                              {k.replace(/_/g, ' ')}
                            </p>
                            <p className="text-sm font-semibold mt-0.5" style={{ color: 'var(--text-primary)' }}>
                              {Array.isArray(v)
                                ? (v as unknown[]).join(', ') || '—'
                                : typeof v === 'number'
                                  ? v.toLocaleString(undefined, { maximumFractionDigits: 4 })
                                  : String(v)}
                            </p>
                          </div>
                        ))}
                      </div>
                    </div>
                  )}
                </div>
              ))}
            </div>
          </div>

          {/* Info note */}
          <div className="flex items-start gap-2 px-1">
            <Info className="w-4 h-4 mt-0.5 flex-shrink-0" style={{ color: 'var(--text-muted)' }} />
            <p className="text-xs" style={{ color: 'var(--text-muted)' }}>
              Numerical features use the Kolmogorov–Smirnov test + normalized mean shift.
              Categorical features use Jensen–Shannon divergence. High drift is flagged at
              KS p-value &lt; 0.01 or mean shift &gt; 1σ, and JS divergence &gt; 0.2.
            </p>
          </div>
        </>
      )}
    </div>
  )
}
