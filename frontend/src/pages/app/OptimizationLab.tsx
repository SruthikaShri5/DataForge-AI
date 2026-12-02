import { useEffect, useState } from 'react'
import { useSearchParams, useNavigate, Link } from 'react-router-dom'
import { Zap, Settings2, Play, Database, AlertCircle } from 'lucide-react'
import { datasetsApi, experimentsApi } from '../../services/api'
import { Spinner } from '../../components/ui/Spinner'
import { Alert } from '../../components/ui/Alert'
import { useToast } from '../../components/ui/Toast'
import type { Dataset, DatasetProfile } from '../../types'

const MODELS_CLASS=['RandomForest','XGBoost','LogisticRegression','DecisionTree','SVM','KNN']
const MODELS_REG  =['RandomForest','XGBoost','LinearRegression','GradientBoosting']
const SCALERS     =['standard','robust','minmax','none']
const IMPUTERS    =['median','mean','knn']
const BALANCING   =['none','smote','class_weight','adasyn']
const FEAT_SEL    =['none','mutual_info','tree_importance']

function RadioGroup({name,options,value,onChange,color='var(--teal)'}:{name:string;options:string[];value:string;onChange:(v:string)=>void;color?:string}) {
  return (
    <div className="space-y-2">
      {options.map(opt=>(
        <label key={opt} className="flex items-center gap-2.5 cursor-pointer group">
          <div className="w-4 h-4 rounded-full border-2 flex items-center justify-center flex-shrink-0 transition-all"
            style={{borderColor:value===opt?color:'rgba(255,255,255,0.15)',background:value===opt?color:'transparent'}}>
            {value===opt&&<div className="w-1.5 h-1.5 rounded-full bg-white"/>}
          </div>
          <input type="radio" name={name} value={opt} checked={value===opt} onChange={e=>onChange(e.target.value)} className="hidden"/>
          <span className="text-sm capitalize transition-colors" style={{color:value===opt?'var(--text-primary)':'var(--text-secondary)',fontWeight:value===opt?600:400}}>{opt}</span>
        </label>
      ))}
    </div>
  )
}

export function OptimizationLab() {
  const [searchParams]=useSearchParams(); const navigate=useNavigate()
  const preselect=searchParams.get('dataset')??''
  const [datasets,setDatasets]=useState<Dataset[]>([])
  const [selected,setSelected]=useState(preselect)
  const [profile,setProfile]=useState<DatasetProfile|null>(null)
  const [mode,setMode]=useState<'auto'|'manual'>('auto')
  const [expName,setExpName]=useState('')
  const [loading,setLoading]=useState(false)
  const [profLoading,setProfLoading]=useState(false)
  const [error,setError]=useState('')
  const toast = useToast()
  const [cfg,setCfg]=useState({model:'RandomForest',imputer_numeric:'median',imputer_categorical:'mode',scaler:'standard',balancing:'none',feature_selection:'none',power_transform:false,encode_categorical:true})

  useEffect(()=>{ datasetsApi.list(0,50).then(r=>setDatasets((r.data.datasets as Dataset[]).filter(d=>d.status==='ready'&&d.task_type&&d.target_column))) },[])
  useEffect(()=>{ if(!selected){setProfile(null);return}; setProfLoading(true); datasetsApi.getProfile(selected).then(r=>setProfile(r.data)).catch(()=>setProfile(null)).finally(()=>setProfLoading(false)) },[selected])

  const dataset=datasets.find(d=>d.id===selected)
  const models=dataset?.task_type==='regression'?MODELS_REG:MODELS_CLASS
  const isClass=dataset?.task_type==='classification'

  const handleRun=async()=>{
    if(!selected){setError('Please select a dataset');toast.error('Please select a dataset');return}
    setError('');setLoading(true)
    try {
      const payload:Record<string,unknown>={dataset_id:selected,mode,name:expName||undefined}
      if(mode==='manual')payload.manual_config={...cfg,feature_selection:cfg.feature_selection==='none'?null:cfg.feature_selection}
      const res=await experimentsApi.create(payload as Parameters<typeof experimentsApi.create>[0])
      toast.success('Experiment started!')
      navigate(`/app/experiments/${res.data.id}`)
    } catch(e:unknown){
      const msg=(e as {response?:{data?:{detail?:string}}})?.response?.data?.detail||'Failed to start'
      setError(msg)
      toast.error(msg)
    }
    finally{setLoading(false)}
  }

  return (
    <div className="page-wrapper">
      <div><h1 className="page-title">Optimization Lab</h1><p className="text-sm mt-1" style={{color:'var(--text-secondary)'}}>Configure and run ML optimization experiments</p></div>
      {error&&<Alert type="error" message={error} dismissible/>}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
        <div className="md:col-span-2 space-y-5">
          {/* Dataset */}
          <div className="card p-5">
            <div className="flex items-center gap-2.5 mb-4">
              <div className="w-7 h-7 rounded-lg flex items-center justify-center" style={{background:'rgba(56,189,248,0.12)',border:'1px solid rgba(56,189,248,0.2)'}}><Database className="w-3.5 h-3.5" style={{color:'var(--sky)'}}/></div>
              <h2 className="section-title text-sm">Select Dataset</h2>
            </div>
            {datasets.length===0?(
              <div className="flex items-center gap-3 p-4 rounded-xl" style={{background:'rgba(245,158,11,0.08)',border:'1px solid rgba(245,158,11,0.2)'}}>
                <AlertCircle className="w-4 h-4 flex-shrink-0" style={{color:'var(--amber)'}}/>
                <p className="text-sm" style={{color:'var(--amber-light)'}}>No ready datasets. <Link to="/app/upload" className="underline font-semibold" style={{color:'var(--teal-light)'}}>Upload one</Link> and configure its task first.</p>
              </div>
            ):(
              <select className="input" value={selected} onChange={e=>setSelected(e.target.value)}>
                <option value="">— Select a dataset —</option>
                {datasets.map(d=><option key={d.id} value={d.id}>{d.original_filename} ({d.task_type} · target: {d.target_column})</option>)}
              </select>
            )}
            {profLoading&&<div className="mt-3"><Spinner size="sm"/></div>}
            {profile&&dataset&&(
              <div className="mt-4 grid grid-cols-4 gap-2">
                {[{l:'Rows',v:profile.fingerprint.row_count.toLocaleString(),c:'var(--sky)'},{l:'Features',v:profile.fingerprint.column_count,c:'var(--sky)'},{l:'Health',v:`${profile.health_score.overall}/100`,c:profile.health_score.overall>=70?'var(--teal)':'var(--amber)'},{l:'Missing',v:`${profile.fingerprint.missing_pct.toFixed(1)}%`,c:profile.fingerprint.missing_pct>10?'var(--coral)':'var(--teal)'}].map(s=>(
                  <div key={s.l} className="p-2.5 rounded-xl text-center" style={{background:'var(--bg-elevated)',border:'1px solid var(--border)'}}>
                    <p className="text-[10px] uppercase tracking-wider" style={{color:'var(--text-muted)'}}>{s.l}</p>
                    <p className="text-sm font-bold mt-0.5" style={{color:s.c}}>{s.v}</p>
                  </div>
                ))}
              </div>
            )}
            {profile?.health_score.overall!=null&&profile.health_score.overall<60&&<div className="mt-3"><Alert type="warning" message="Health score below 60 — consider fixing data quality issues first."/></div>}
          </div>

          {/* Name */}
          <div className="card p-5">
            <label className="label">Experiment Name <span className="normal-case font-normal" style={{color:'var(--text-muted)'}}>(optional)</span></label>
            <input className="input" placeholder="e.g. SMOTE vs class weight comparison" value={expName} onChange={e=>setExpName(e.target.value)}/>
          </div>

          {/* Mode */}
          <div className="card p-5">
            <h2 className="section-title mb-4">Optimization Mode</h2>
            <div className="grid grid-cols-2 gap-3">
              {[{id:'auto',icon:Zap,title:'Auto Optimize',desc:'Generates & benchmarks up to 8 pipelines via cross-validation.',c:'var(--teal)',g:'rgba(20,184,166,0.12)'},{id:'manual',icon:Settings2,title:'Manual Pipeline',desc:'Configure every step yourself — full control.',c:'var(--violet)',g:'rgba(139,92,246,0.12)'}].map(m=>(
                <button key={m.id} onClick={()=>setMode(m.id as 'auto'|'manual')} className="p-4 rounded-xl text-left transition-all duration-150"
                  style={{background:mode===m.id?m.g:'var(--bg-elevated)',border:`2px solid ${mode===m.id?m.c:'rgba(255,255,255,0.07)'}`,boxShadow:mode===m.id?`0 0 20px ${m.g}`:undefined}}>
                  <div className="w-8 h-8 rounded-lg flex items-center justify-center mb-2" style={{background:mode===m.id?m.g:'rgba(255,255,255,0.05)',border:`1px solid ${mode===m.id?m.c:'rgba(255,255,255,0.07)'}`}}>
                    <m.icon className="w-4 h-4" style={{color:mode===m.id?m.c:'var(--text-muted)'}}/>
                  </div>
                  <p className="text-sm font-semibold" style={{color:'var(--text-primary)'}}>{m.title}</p>
                  <p className="text-xs mt-0.5 leading-relaxed" style={{color:'var(--text-muted)'}}>{m.desc}</p>
                </button>
              ))}
            </div>
          </div>

          {/* Manual */}
          {mode==='manual'&&(
            <div className="card p-5">
              <h2 className="section-title mb-5">Pipeline Configuration</h2>
              <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
                <div className="p-4 rounded-xl" style={{background:'var(--bg-elevated)',border:'1px solid var(--border)'}}><p className="label mb-3">Model</p><RadioGroup name="model" options={models} value={cfg.model} onChange={v=>setCfg({...cfg,model:v})} color="var(--violet)"/></div>
                <div className="space-y-4">
                  <div className="p-4 rounded-xl" style={{background:'var(--bg-elevated)',border:'1px solid var(--border)'}}><p className="label mb-2">Numeric Imputer</p><RadioGroup name="imputer" options={IMPUTERS} value={cfg.imputer_numeric} onChange={v=>setCfg({...cfg,imputer_numeric:v})} color="var(--sky)"/></div>
                  <div className="p-4 rounded-xl" style={{background:'var(--bg-elevated)',border:'1px solid var(--border)'}}><p className="label mb-2">Scaler</p><RadioGroup name="scaler" options={SCALERS} value={cfg.scaler} onChange={v=>setCfg({...cfg,scaler:v})} color="var(--sky)"/></div>
                </div>
                <div className="space-y-4">
                  {isClass&&<div className="p-4 rounded-xl" style={{background:'var(--bg-elevated)',border:'1px solid var(--border)'}}><p className="label mb-2">Class Balancing</p><RadioGroup name="balancing" options={BALANCING} value={cfg.balancing} onChange={v=>setCfg({...cfg,balancing:v})} color="var(--amber)"/></div>}
                  <div className="p-4 rounded-xl" style={{background:'var(--bg-elevated)',border:'1px solid var(--border)'}}><p className="label mb-2">Feature Selection</p><RadioGroup name="featsel" options={FEAT_SEL} value={cfg.feature_selection} onChange={v=>setCfg({...cfg,feature_selection:v})} color="var(--emerald)"/></div>
                  <label className="flex items-center gap-2.5 cursor-pointer px-1">
                    <input type="checkbox" checked={cfg.power_transform} onChange={e=>setCfg({...cfg,power_transform:e.target.checked})} className="w-4 h-4 rounded" style={{accentColor:'var(--teal)'}}/>
                    <span className="text-xs" style={{color:'var(--text-secondary)'}}>Yeo-Johnson power transform</span>
                  </label>
                </div>
              </div>
            </div>
          )}

          <button onClick={handleRun} disabled={loading||!selected} className={mode==='auto'?'btn-primary w-full justify-center py-3.5 text-base font-bold':'btn-violet w-full justify-center py-3.5 text-base font-bold'}>
            {loading?<><Spinner size="sm"/>Starting...</>:mode==='auto'?<><Zap className="w-5 h-5"/>AUTO OPTIMIZE DATASET</>:<><Play className="w-5 h-5"/>RUN MANUAL PIPELINE</>}
          </button>
        </div>

        {/* Sidebar */}
        <div className="space-y-4">
          <div className="card p-5" style={{background:'rgba(20,184,166,0.06)',borderColor:'rgba(20,184,166,0.2)'}}>
            <p className="text-xs font-bold uppercase tracking-wider mb-3" style={{color:'var(--teal)'}}>Auto Optimize does:</p>
            <div className="space-y-2.5">
              {['Analyzes dataset fingerprint','Generates up to 8 candidate pipelines','Evaluates via 5-fold cross-validation','SMOTE inside training folds — no leakage','Selects best on F1 / R²','Generates SHAP feature importance'].map(t=>(
                <div key={t} className="flex items-start gap-2 text-xs" style={{color:'var(--text-secondary)'}}>
                  <div className="w-1.5 h-1.5 rounded-full flex-shrink-0 mt-1.5" style={{background:'var(--teal)'}}/>
                  {t}
                </div>
              ))}
            </div>
          </div>
        </div>
      </div>
    </div>
  )
}
