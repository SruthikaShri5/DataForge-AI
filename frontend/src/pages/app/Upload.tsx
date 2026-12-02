import { useState, useRef, useCallback } from 'react'
import { useNavigate } from 'react-router-dom'
import { Upload as UploadIcon, FileText, X, CheckCircle, CloudUpload, Sparkles } from 'lucide-react'
import { datasetsApi } from '../../services/api'
import { useToast } from '../../components/ui/Toast'
import { formatBytes } from '../../utils/format'

const DEMO_FILES = [
  { label: 'Imbalanced Classification', file: 'imbalanced_classification.csv', color: 'var(--emerald)', desc: '3000 rows · 18 features · 92/8 class split' },
  { label: 'Missing Values', file: 'missing_values_classification.csv', color: 'var(--cyan)', desc: '2000 rows · 15 features · up to 25% missing' },
  { label: 'Redundant Features', file: 'redundant_features_classification.csv', color: 'var(--amber)', desc: '2500 rows · 30 features · 20 redundant' },
  { label: 'Regression Dataset', file: 'regression_dataset.csv', color: 'var(--emerald)', desc: '2000 rows · 20 features · skewed target' },
]

export function Upload() {
  const navigate = useNavigate()
  const fileRef = useRef<HTMLInputElement>(null)
  const [file, setFile] = useState<File|null>(null)
  const [dragging, setDragging] = useState(false)
  const [uploading, setUploading] = useState(false)
  const [uploadPct, setUploadPct] = useState(0)
  const [error, setError] = useState('')
  const [done, setDone] = useState(false)
  const [datasetId, setDatasetId] = useState('')
  const toast = useToast()

  const loadDemo = async (filename: string) => {
    setError('')
    try {
      const res = await fetch(`/demo/${filename}`)
      if (!res.ok) throw new Error('Demo file not found')
      const blob = await res.blob()
      const f = new File([blob], filename, { type: 'text/csv' })
      handleFile(f)
      toast.info(`Demo loaded: ${filename}`)
    } catch {
      toast.error('Could not load demo file. Make sure the backend is running.')
    }
  }

  const validate=(f:File)=>{ if (!f.name.toLowerCase().endsWith('.csv')) return 'Only CSV files are supported'; if (f.size===0) return 'File is empty'; if (f.size>50*1024*1024) return `File exceeds 50 MB`; return '' }
  const handleFile=(f:File)=>{ setError(''); const e=validate(f); if(e){setError(e);return}; setFile(f) }
  const onDrop=useCallback((e:React.DragEvent)=>{ e.preventDefault();setDragging(false);const f=e.dataTransfer.files[0];if(f)handleFile(f) },[])

  const handleUpload=async()=>{
    if(!file)return; setError('');setUploading(true);setUploadPct(0)
    try {
      const r=await datasetsApi.upload(file,p=>setUploadPct(p))
      setDatasetId(r.data.id)
      setDone(true)
      toast.success('Dataset uploaded! Analysis started.')
    }
    catch(err:unknown){
      const msg=(err as {response?:{data?:{detail?:string}}})?.response?.data?.detail||'Upload failed.'
      setError(msg)
      toast.error(msg)
    }
    finally { setUploading(false) }
  }

  if (done) return (
    <div className="page-wrapper flex items-center justify-center min-h-[60vh]">
      <div className="card p-10 text-center max-w-md w-full">
        <div className="w-16 h-16 rounded-2xl flex items-center justify-center mx-auto mb-5" style={{background:'rgba(16,185,129,0.15)',border:'1px solid rgba(16,185,129,0.3)'}}>
          <CheckCircle className="w-8 h-8" style={{color:'var(--emerald)'}}/>
        </div>
        <h2 className="text-xl font-black mb-2" style={{color:'var(--text-primary)'}}>Upload Successful!</h2>
        <p className="text-sm leading-relaxed mb-8" style={{color:'var(--text-secondary)'}}>Your dataset is being analyzed. The full fingerprint and Health Score will be ready in seconds.</p>
        <div className="flex gap-3 justify-center">
          <button onClick={()=>navigate(`/app/datasets/${datasetId}`)} className="btn-primary">View Analysis →</button>
          <button onClick={()=>{setFile(null);setDone(false)}} className="btn-secondary">Upload Another</button>
        </div>
      </div>
    </div>
  )

  return (
    <div className="page-wrapper">
      <div>
        <h1 className="page-title">Upload Dataset</h1>
        <p className="text-sm mt-1" style={{color:'var(--text-secondary)'}}>Upload a CSV file to begin automatic ML readiness analysis</p>
      </div>
      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        <div className="space-y-4">
          {error&&<div className="flex items-center gap-2 p-3 rounded-xl text-sm"
            style={{background:'rgba(248,113,113,0.1)',border:'1px solid rgba(248,113,113,0.25)',color:'var(--coral-light)'}}>
            <span className="flex-1">{error}</span>
            <button onClick={()=>setError('')} className="opacity-50 hover:opacity-100 transition-opacity">✕</button>
          </div>}
          <div onClick={()=>fileRef.current?.click()}
            onDragOver={e=>{e.preventDefault();setDragging(true)}} onDragLeave={()=>setDragging(false)} onDrop={onDrop}
            className="cursor-pointer rounded-2xl p-10 text-center transition-all duration-200"
            style={{background:dragging?'rgba(16,185,129,0.08)':'var(--bg-card)',border:`2px dashed ${dragging?'var(--emerald)':'rgba(255,255,255,0.1)'}`}}>
            <input ref={fileRef} type="file" accept=".csv" className="hidden" onChange={e=>e.target.files?.[0]&&handleFile(e.target.files[0])}/>
            <div className="w-14 h-14 rounded-2xl flex items-center justify-center mx-auto mb-4 transition-all"
              style={{background:dragging?'var(--emerald)':'rgba(16,185,129,0.12)',border:'1px solid rgba(16,185,129,0.25)',transform:dragging?'scale(1.08)':'scale(1)'}}>
              <CloudUpload className="w-7 h-7" style={{color:dragging?'white':'var(--emerald)'}}/>
            </div>
            <p className="text-sm font-semibold mb-1" style={{color:'var(--text-primary)'}}>{dragging?'Drop it here!':'Drop your CSV here'}</p>
            <p className="text-xs" style={{color:'var(--text-secondary)'}}>or <span className="font-semibold" style={{color:'var(--emerald-light)'}}>browse files</span> · Max 50 MB · CSV only</p>
          </div>
          {file&&!uploading&&(
            <div className="rounded-xl p-4 flex items-center gap-3" style={{background:'rgba(16,185,129,0.08)',border:'1px solid rgba(16,185,129,0.2)'}}>
              <div className="w-9 h-9 rounded-lg flex items-center justify-center flex-shrink-0" style={{background:'rgba(16,185,129,0.15)',border:'1px solid rgba(16,185,129,0.3)'}}>
                <FileText className="w-4.5 h-4.5" style={{color:'var(--emerald)'}}/>
              </div>
              <div className="flex-1 min-w-0">
                <p className="text-sm font-semibold truncate" style={{color:'var(--text-primary)'}}>{file.name}</p>
                <p className="text-xs" style={{color:'var(--text-secondary)'}}>{formatBytes(file.size)}</p>
              </div>
              <button onClick={()=>setFile(null)} className="w-6 h-6 rounded-md flex items-center justify-center opacity-40 hover:opacity-80 transition-opacity" style={{color:'var(--text-primary)'}}>
                <X className="w-3.5 h-3.5"/>
              </button>
            </div>
          )}
          {uploading&&(
            <div className="rounded-xl p-4" style={{background:'rgba(16,185,129,0.08)',border:'1px solid rgba(16,185,129,0.2)'}}>
              <div className="flex items-center justify-between mb-3">
                <p className="text-sm font-medium truncate" style={{color:'var(--text-primary)'}}>{file?.name}</p>
                <span className="text-sm font-bold" style={{color:'var(--emerald-light)'}}>{uploadPct}%</span>
              </div>
              <div className="progress-track h-2"><div className="h-2 rounded-full progress-bar-emerald transition-all duration-300" style={{width:`${uploadPct}%`}}/></div>
            </div>
          )}
          {file&&!uploading&&<button onClick={handleUpload} className="btn-primary w-full justify-center py-3"><UploadIcon className="w-4 h-4"/>Upload & Analyze Dataset</button>}
          {/* Demo datasets */}
          <div className="card p-5">
            <div className="flex items-center gap-2 mb-3">
              <Sparkles className="w-4 h-4" style={{color:'var(--emerald)'}}/>
              <h3 className="text-sm font-semibold" style={{color:'var(--text-primary)'}}>Try a Demo Dataset</h3>
            </div>
            <div className="grid grid-cols-2 gap-2">
              {DEMO_FILES.map(d=>(
                <button key={d.file} onClick={()=>loadDemo(d.file)}
                  className="text-left rounded-xl p-3 transition-all hover:opacity-90"
                  style={{background:`${d.color}12`,border:`1px solid ${d.color}30`}}>
                  <p className="text-xs font-semibold" style={{color:d.color}}>{d.label}</p>
                  <p className="text-[10px] mt-0.5" style={{color:'var(--text-muted)'}}>{d.desc}</p>
                </button>
              ))}
            </div>
          </div>
          <div className="card p-5">
            <h3 className="text-sm font-semibold mb-3" style={{color:'var(--text-primary)'}}>File Requirements</h3>
            <div className="space-y-2">
              {['CSV format (.csv)','At least 2 columns and 10 rows','No duplicate column names','Max size: 50 MB'].map(r=>(
                <div key={r} className="flex items-center gap-2 text-xs" style={{color:'var(--text-secondary)'}}>
                  <CheckCircle className="w-3.5 h-3.5 flex-shrink-0" style={{color:'var(--emerald)'}}/>{r}
                </div>
              ))}
            </div>
          </div>
        </div>
        <div className="card p-6">
          <h3 className="text-sm font-semibold mb-5" style={{color:'var(--text-primary)'}}>What happens after upload?</h3>
          <div className="space-y-4">
            {[
              {n:'01',t:'Automatic Profiling',    d:'Every feature statistically analyzed — mean, std, missingness, outliers.',c:'var(--cyan)'},
              {n:'02',t:'Dataset Fingerprint',    d:'20+ characteristics computed — the foundation of all recommendations.',c:'var(--emerald)'},
              {n:'03',t:'Health Score (0–100)',   d:'Six-component score: completeness, uniqueness, balance and more.',c:'var(--emerald)'},
              {n:'04',t:'Risk Detection',         d:'Missing data, outliers, imbalance, redundancy, leakage signals.',c:'var(--rose)'},
              {n:'05',t:'Recommendations',        d:'Preprocessing techniques matched to your dataset characteristics.',c:'var(--amber)'},
              {n:'06',t:'Ready to Optimize',      d:'Set task + target → run Auto Optimize or manual pipeline.',c:'var(--emerald)'},
            ].map(s=>(
              <div key={s.n} className="flex items-start gap-3">
                <div className="w-6 h-6 rounded-lg flex items-center justify-center text-[10px] font-black flex-shrink-0 mt-0.5 text-white" style={{background:s.c}}>{s.n}</div>
                <div>
                  <p className="text-xs font-semibold" style={{color:'var(--text-primary)'}}>{s.t}</p>
                  <p className="text-xs mt-0.5 leading-relaxed" style={{color:'var(--text-muted)'}}>{s.d}</p>
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  )
}
