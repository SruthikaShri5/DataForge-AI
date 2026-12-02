import { useState, useEffect } from 'react'
import { useParams, Link } from 'react-router-dom'
import { Brain, Download, ArrowLeft, Loader2, CheckCircle, AlertCircle } from 'lucide-react'
import { experimentsApi, datasetsApi } from '../../services/api'
import { useToast } from '../../components/ui/Toast'
import { downloadBlob } from '../../utils/format'
import type { Experiment } from '../../types'

export function Predict() {
  const { id } = useParams<{ id: string }>()
  const toast = useToast()
  const [exp, setExp] = useState<Experiment | null>(null)
  const [features, setFeatures] = useState<Record<string, string>>({})
  const [result, setResult] = useState<{ prediction: string | number; probabilities: Record<string, number> | null; task_type: string } | null>(null)
  const [loading, setLoading] = useState(true)
  const [predicting, setPredicting] = useState(false)
  const [exporting, setExporting] = useState(false)
  const [error, setError] = useState('')

  useEffect(() => {
    if (!id) return
    experimentsApi.get(id).then(r => {
      setExp(r.data)
      const cols = [...(r.data.numeric_features || []), ...(r.data.categorical_features || [])]
      setFeatures(Object.fromEntries(cols.map((c: string) => [c, ''])))
    }).catch(() => setError('Failed to load experiment')).finally(() => setLoading(false))
  }, [id])

  const handlePredict = async () => {
    if (!id || !exp) return
    setError('')
    const parsed: Record<string, unknown> = {}
    for (const [k, v] of Object.entries(features)) {
      const n = Number(v)
      parsed[k] = v === '' ? null : isNaN(n) ? v : n
    }
    setPredicting(true)
    try {
      const r = await experimentsApi.predict(id, parsed)
      setResult(r.data)
    } catch (e: unknown) {
      const msg = (e as { response?: { data?: { detail?: string } } })?.response?.data?.detail || 'Prediction failed'
      setError(msg)
    } finally { setPredicting(false) }
  }

  const handleExportModel = async () => {
    if (!id || !exp) return
    setExporting(true)
    toast.info('Building and exporting model…')
    try {
      const r = await experimentsApi.downloadModel(id)
      const modelName = exp.selected_pipeline?.config?.model ?? 'model'
      downloadBlob(r.data, `${modelName}_${id.slice(0, 8)}.pkl`)
      toast.success('Model exported!')
    } catch { toast.error('Export failed') }
    finally { setExporting(false) }
  }

  const handleDownloadCleaned = async () => {
    if (!exp) return
    try {
      const r = await datasetsApi.downloadCleaned(exp.dataset_id)
      downloadBlob(r.data, `cleaned_dataset.csv`)
      toast.success('Cleaned CSV downloaded!')
    } catch { toast.error('Download failed') }
  }

  if (loading) return <div className="page-wrapper flex items-center justify-center"><Loader2 className="w-6 h-6 animate-spin" style={{ color: 'var(--emerald)' }} /></div>
  if (!exp) return <div className="page-wrapper"><p style={{ color: 'var(--text-muted)' }}>Experiment not found.</p></div>
  if (exp.status !== 'completed') return (
    <div className="page-wrapper">
      <div className="card p-8 text-center max-w-md mx-auto">
        <AlertCircle className="w-10 h-10 mx-auto mb-3" style={{ color: 'var(--amber)' }} />
        <p className="font-semibold" style={{ color: 'var(--text-primary)' }}>Experiment not completed yet</p>
        <p className="text-sm mt-1" style={{ color: 'var(--text-muted)' }}>Run the experiment first, then come back to predict.</p>
        <Link to={`/app/experiments/${id}`} className="btn-primary mt-4 inline-flex">View Experiment</Link>
      </div>
    </div>
  )

  const allCols = [...(exp.numeric_features || []), ...(exp.categorical_features || [])]
  const isClass = exp.task_type === 'classification'

  const getConfidence = (probs: Record<string, number> | null) => {
    if (!probs) return null
    const top = Math.max(...Object.values(probs))
    if (top >= 0.80) return { label: 'High Confidence', color: '#10B981', bg: 'rgba(16,185,129,0.1)', border: 'rgba(16,185,129,0.25)', icon: '🟢' }
    if (top >= 0.55) return { label: 'Medium Confidence', color: '#F59E0B', bg: 'rgba(245,158,11,0.1)', border: 'rgba(245,158,11,0.25)', icon: '🟡' }
    return { label: 'Low Confidence', color: '#F43F5E', bg: 'rgba(244,63,94,0.1)', border: 'rgba(244,63,94,0.25)', icon: '🔴' }
  }

  return (
    <div className="page-wrapper">
      <div className="flex items-center gap-3 flex-wrap justify-between">
        <div className="flex items-center gap-3">
          <Link to={`/app/experiments/${id}`} className="btn-secondary p-2"><ArrowLeft className="w-4 h-4" /></Link>
          <div className="w-10 h-10 rounded-xl flex items-center justify-center" style={{ background: 'rgba(16,185,129,0.12)', border: '1px solid rgba(16,185,129,0.2)' }}>
            <Brain className="w-5 h-5" style={{ color: 'var(--emerald)' }} />
          </div>
          <div>
            <h1 className="page-title mt-0">Predict</h1>
            <p className="text-xs" style={{ color: 'var(--text-muted)' }}>{exp.name} · {exp.selected_pipeline?.config?.model} · {exp.task_type}</p>
          </div>
        </div>
        <div className="flex gap-2">
          <button onClick={handleDownloadCleaned} className="btn-secondary text-xs">
            <Download className="w-3.5 h-3.5" /> Cleaned CSV
          </button>
          <button onClick={handleExportModel} disabled={exporting} className="btn-secondary text-xs">
            {exporting ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <Download className="w-3.5 h-3.5" />}
            Export .pkl
          </button>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Input form */}
        <div className="card p-6 space-y-4">
          <h2 className="section-title">Enter Feature Values</h2>
          <p className="text-xs" style={{ color: 'var(--text-muted)' }}>Fill in values for each feature. Leave blank to use median/mode imputation.</p>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 max-h-[480px] overflow-y-auto pr-1">
            {allCols.map(col => (
              <div key={col}>
                <label className="label truncate" title={col}>{col}</label>
                <input
                  className="input text-sm"
                  placeholder={exp.numeric_features?.includes(col) ? 'numeric' : 'text'}
                  value={features[col] ?? ''}
                  onChange={e => setFeatures(f => ({ ...f, [col]: e.target.value }))}
                />
              </div>
            ))}
          </div>
          {error && (
            <div className="flex items-center gap-2 p-3 rounded-xl text-sm" style={{ background: 'rgba(248,113,113,0.1)', border: '1px solid rgba(248,113,113,0.25)', color: 'var(--rose-light)' }}>
              <AlertCircle className="w-4 h-4 flex-shrink-0" />{error}
            </div>
          )}
          <button onClick={handlePredict} disabled={predicting} className="btn-primary w-full justify-center py-3">
            {predicting ? <><Loader2 className="w-4 h-4 animate-spin" />Predicting…</> : <><Brain className="w-4 h-4" />Run Prediction</>}
          </button>
        </div>

        {/* Result */}
        <div className="card p-6 flex flex-col gap-5">
          <h2 className="section-title">Prediction Result</h2>
          {!result ? (
            <div className="flex-1 flex flex-col items-center justify-center text-center py-16">
              <Brain className="w-12 h-12 mb-3 opacity-20" style={{ color: 'var(--emerald)' }} />
              <p className="text-sm" style={{ color: 'var(--text-muted)' }}>Fill in the features and click Run Prediction</p>
            </div>
          ) : (
            <>
              <div className="rounded-2xl p-6 text-center" style={{ background: 'rgba(16,185,129,0.08)', border: '1px solid rgba(16,185,129,0.25)' }}>
                <div className="flex items-center justify-center gap-2 mb-2">
                  <CheckCircle className="w-5 h-5" style={{ color: 'var(--emerald)' }} />
                  <p className="text-xs font-bold uppercase tracking-widest" style={{ color: 'var(--emerald-light)' }}>Predicted {exp.target_column}</p>
                </div>
                <p className="text-4xl font-black mt-1" style={{ color: 'var(--text-primary)' }}>{String(result.prediction)}</p>
                <p className="text-xs mt-2" style={{ color: 'var(--text-muted)' }}>Model: {exp.selected_pipeline?.config?.model}</p>
                {/* Confidence Meter */}
                {isClass && result.probabilities && (() => {
                  const conf = getConfidence(result.probabilities)
                  return conf ? (
                    <div className="inline-flex items-center gap-2 mt-3 px-3 py-1.5 rounded-full text-xs font-bold"
                      style={{ background: conf.bg, border: `1px solid ${conf.border}`, color: conf.color }}>
                      <span>{conf.icon}</span>{conf.label}
                    </div>
                  ) : null
                })()}
              </div>

              {isClass && result.probabilities && (
                <div>
                  <p className="text-xs font-bold uppercase tracking-wider mb-3" style={{ color: 'var(--text-muted)' }}>Class Probabilities</p>
                  <div className="space-y-2">
                    {Object.entries(result.probabilities)
                      .sort(([, a], [, b]) => b - a)
                      .map(([cls, prob]) => (
                        <div key={cls}>
                          <div className="flex justify-between text-xs mb-1">
                            <span style={{ color: 'var(--text-secondary)' }}>{cls}</span>
                            <span className="font-bold" style={{ color: 'var(--emerald-light)' }}>{(prob * 100).toFixed(1)}%</span>
                          </div>
                          <div className="progress-track h-2">
                            <div className="h-2 rounded-full progress-bar-emerald transition-all duration-500" style={{ width: `${prob * 100}%` }} />
                          </div>
                        </div>
                      ))}
                  </div>
                </div>
              )}

              {!isClass && (
                <div className="rounded-xl p-4" style={{ background: 'var(--bg-elevated)', border: '1px solid var(--border)' }}>
                  <p className="text-xs" style={{ color: 'var(--text-muted)' }}>
                    Regression prediction using <strong style={{ color: 'var(--text-primary)' }}>{exp.selected_pipeline?.config?.model}</strong> trained on the full dataset with the best pipeline configuration found during optimization.
                  </p>
                </div>
              )}
            </>
          )}
        </div>
      </div>
    </div>
  )
}
