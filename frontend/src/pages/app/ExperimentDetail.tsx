import { useEffect, useState, useCallback } from 'react'
import { useParams, Link } from 'react-router-dom'
import { RefreshCw, Download, TrendingUp, Zap, BarChart2, FlaskConical, Info, Trophy, Brain, GitCompare, Beaker } from 'lucide-react'
import { experimentsApi } from '../../services/api'
import { Spinner } from '../../components/ui/Spinner'
import { Alert } from '../../components/ui/Alert'
import { SkeletonExperimentDetail } from '../../components/ui/Skeleton'
import { useToast } from '../../components/ui/Toast'
import { PipelineLeaderboard } from '../../components/charts/PipelineLeaderboard'
import { PipelineFlow } from '../../components/charts/PipelineFlow'
import { BeforeAfterChart } from '../../components/charts/BeforeAfterChart'
import { FeatureImportanceChart } from '../../components/charts/FeatureImportanceChart'
import { formatMetric, formatDateTime, downloadBlob } from '../../utils/format'
import type { Experiment, PipelineResult } from '../../types'

const TABS=[
  {id:'overview',       label:'Overview',       icon:BarChart2},
  {id:'pipelines',      label:'Pipelines',      icon:FlaskConical},
  {id:'comparison',     label:'Before vs After',icon:GitCompare},
  {id:'explainability', label:'Explainability', icon:Brain},
  {id:'whatif',         label:'What-If Lab',    icon:Beaker},
] as const
type TabId=typeof TABS[number]['id']

function ImprovementItems({isClass,improvement}:{isClass:boolean;improvement:Record<string,number|null>}) {
  type Item={k:string;b:number|null;a:number|null;d?:number|null}
  const items:Item[]=isClass
    ?[{k:'F1 Score',b:improvement.f1_before??null,a:improvement.f1_after??null,d:improvement.f1_improvement??null},
      {k:'Accuracy',b:improvement.accuracy_before??null,a:improvement.accuracy_after??null}]
    :[{k:'R²',b:improvement.r2_before??null,a:improvement.r2_after??null,d:improvement.r2_improvement??null},
      {k:'RMSE',b:improvement.rmse_before??null,a:improvement.rmse_after??null}]
  return (
    <>
      {items.map(({k,b,a,d})=>(
        <div key={k} className="rounded-xl p-4" style={{ background:'var(--bg-elevated)', border:'1px solid var(--border)' }}>
          <p className="text-xs font-semibold uppercase tracking-wider mb-2" style={{ color:'var(--text-muted)' }}>{k}</p>
          <div className="flex items-center gap-2">
            <span className="text-sm font-mono" style={{ color:'var(--text-muted)' }}>{formatMetric(b)}</span>
            <span style={{ color:'rgba(255,255,255,0.2)' }}>→</span>
            <span className="text-base font-black font-mono" style={{ color:'var(--text-primary)' }}>{formatMetric(a)}</span>
            {d!=null&&<span className="ml-auto text-sm font-black" style={{ color:d>0?'var(--teal)':'var(--coral)' }}>{d>0?'+':''}{formatMetric(d)}</span>}
          </div>
        </div>
      ))}
    </>
  )
}

// ── WhatIfLab Panel — defined OUTSIDE WhatIfLab to prevent remount on every render ──
function WhatIfPanel({
  label, config, setConfig, models,
}: {
  label: string
  config: Record<string, unknown>
  setConfig: (c: Record<string, unknown>) => void
  models: string[]
}) {
  return (
    <div className="card p-5" style={{ background:'var(--bg-card)' }}>
      <h3 className="text-sm font-bold mb-4" style={{ color:'var(--text-primary)' }}>{label}</h3>
      <div className="space-y-3">
        {[
          {key:'model',      label:'Model',    options:models},
          {key:'scaler',     label:'Scaler',   options:['standard','robust','minmax','none']},
          {key:'balancing',  label:'Balancing',options:['none','smote','class_weight']},
          {key:'imputer_numeric',label:'Imputer',options:['median','mean','knn']},
        ].map(({key,label:l,options})=>(
          <div key={key}>
            <label className="label">{l}</label>
            <select className="input text-xs"
              value={String(config[key]??'')}
              onChange={e=>setConfig({...config,[key]:e.target.value})}>
              {options.map(o=><option key={o} value={o}>{o}</option>)}
            </select>
          </div>
        ))}
      </div>
    </div>
  )
}

function WhatIfLab({experimentId,taskType,currentConfig}:{experimentId:string;taskType:string;currentConfig?:{model:string;scaler:string;balancing:string;feature_selection:string|null;imputer_numeric:string}}) {
  const MODELS=taskType==='regression'?['RandomForest','XGBoost','LinearRegression','GradientBoosting']:['RandomForest','XGBoost','LogisticRegression','DecisionTree','SVM','KNN']
  const defaultA={model:currentConfig?.model??'RandomForest',imputer_numeric:currentConfig?.imputer_numeric??'median',imputer_categorical:'mode',scaler:currentConfig?.scaler??'standard',balancing:currentConfig?.balancing??'none',feature_selection:currentConfig?.feature_selection??null,power_transform:false,encode_categorical:true}
  const defaultB={...defaultA,model:MODELS[1]??'RandomForest',scaler:'robust'}
  const [configA,setConfigA]=useState<Record<string,unknown>>(defaultA)
  const [configB,setConfigB]=useState<Record<string,unknown>>(defaultB)
  const [result,setResult]=useState<{comparison:{metric_name:string;score_a:number;score_b:number;delta:number;winner:string};config_a:{metrics:Record<string,number>};config_b:{metrics:Record<string,number>}}|null>(null)
  const [running,setRunning]=useState(false)
  const [error,setError]=useState('')

  const run=async()=>{
    setRunning(true);setError('')
    try {
      const r=await experimentsApi.whatIf(experimentId,configA,configB)
      setResult(r.data)
    } catch(e:unknown){
      const msg=(e as {response?:{data?:{detail?:string}}})?.response?.data?.detail
      setError(msg||'What-if analysis failed')
    } finally{setRunning(false)}
  }

  return (
    <div className="space-y-5">
      <div>
        <h3 className="section-title mb-1">What-If Lab</h3>
        <p className="text-sm text-slate-400">Compare two pipeline configurations side-by-side using real cross-validation. All results are empirical.</p>
      </div>
      {error&&<Alert type="error" message={error} dismissible/>}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        <WhatIfPanel label="Configuration A (Current)" config={configA} setConfig={setConfigA} models={MODELS}/>
        <WhatIfPanel label="Configuration B (Alternative)" config={configB} setConfig={setConfigB} models={MODELS}/>
      </div>
      <button onClick={run} disabled={running} className="btn-primary w-full justify-center py-3">
        {running?<><Spinner size="sm"/>Running comparison...</>:<><GitCompare className="w-4 h-4"/>Compare Configurations</>}
      </button>
      {result&&(
        <div className="card p-6" style={{
          borderLeft: `4px solid ${result.comparison.winner==='B'?'var(--teal)':result.comparison.winner==='A'?'var(--sky)':'var(--border-strong)'}`,
        }}>
          <h3 className="text-sm font-bold mb-5" style={{ color:'var(--text-primary)' }}>Result — {result.comparison.metric_name}</h3>
          <div className="grid grid-cols-3 gap-4 items-center mb-5">
            <div className="text-center">
              <p className="text-xs mb-1" style={{ color:'var(--text-muted)' }}>Config A · {String(configA.model)}</p>
              <p className="text-3xl font-black" style={{ color:'var(--text-primary)' }}>{formatMetric(result.comparison.score_a)}</p>
            </div>
            <div className="text-center">
              <p className="text-xs mb-1" style={{ color:'var(--text-muted)' }}>Difference</p>
              <p className="text-2xl font-black" style={{ color:result.comparison.delta>0?'var(--teal)':result.comparison.delta<0?'var(--coral)':'var(--text-secondary)' }}>
                {result.comparison.delta>0?'+':''}{formatMetric(result.comparison.delta)}
              </p>
            </div>
            <div className="text-center">
              <p className="text-xs mb-1" style={{ color:'var(--text-muted)' }}>Config B · {String(configB.model)}</p>
              <p className="text-3xl font-black" style={{ color:'var(--text-primary)' }}>{formatMetric(result.comparison.score_b)}</p>
            </div>
          </div>
          <div className="text-center">
            <span className={`badge text-sm px-4 py-1.5 ${result.comparison.winner==='B'?'badge-green':result.comparison.winner==='A'?'badge-blue':'badge-gray'}`}>
              {result.comparison.winner==='Tie'?'Tie':`Configuration ${result.comparison.winner} wins`}
            </span>
          </div>
        </div>
      )}
    </div>
  )
}

export function ExperimentDetail() {
  const {id}=useParams<{id:string}>()
  const [exp,setExp]=useState<Experiment|null>(null)
  const [loading,setLoading]=useState(true)
  const [loadError,setLoadError]=useState('')
  const [tab,setTab]=useState<TabId>('overview')
  const [reportLoading,setReportLoading]=useState(false)
  const toast = useToast()

  const loadExp=useCallback(async()=>{
    if(!id)return
    try {
      const r=await experimentsApi.get(id)
      setExp(r.data)
      setLoadError('')
    } catch(e:unknown) {
      const msg=(e as {response?:{data?:{detail?:string}}})?.response?.data?.detail
      setLoadError(msg||'Failed to load experiment')
    }
  },[id])

  useEffect(()=>{
    loadExp().finally(()=>setLoading(false))

    const iv=setInterval(async()=>{
      if(!id)return
      try {
        const r=await experimentsApi.getStatus(id)
        if(r.data.status==='completed'||r.data.status==='failed'){
          clearInterval(iv)
          loadExp()
        } else {
          setExp(p=>p?{...p,
            status:r.data.status,
            progress:r.data.progress,
            progress_step:r.data.progress_step,
          }:p)
        }
      } catch {
        // Network hiccup — keep polling, don't crash
      }
    },2500)
    return()=>clearInterval(iv)
  },[loadExp, id])

  const handleReport=async()=>{
    if(!id)return; setReportLoading(true)
    toast.info('Generating PDF report…')
    try {
      const r=await experimentsApi.getReport(id)
      downloadBlob(r.data,`dataforge_report_${id.slice(0,8)}.pdf`)
      toast.success('Report downloaded!')
    }
    catch{ toast.error('Report generation failed') }
    finally{setReportLoading(false)}
  }

  if (loading) return <SkeletonExperimentDetail />
  if (loadError) return <div className="p-6"><Alert type="error" title="Failed to load experiment" message={loadError}/></div>
  if (!exp) return <div className="p-6"><Alert type="error" message="Experiment not found"/></div>

  const isRunning=['queued','running','evaluating'].includes(exp.status)
  const isCompleted=exp.status==='completed'
  const isClass=exp.task_type==='classification'
  const metricKeys=isClass?['accuracy','f1','precision','recall','roc_auc']:['r2','rmse','mae','mse']
  const statusBadge={
    completed:'badge-green',
    running:'badge-blue',
    evaluating:'badge-blue',
    queued:'badge-gray',
    failed:'badge-red',
  }[exp.status]??'badge-gray'

  return (
    <div className="p-6 max-w-7xl mx-auto space-y-5 animate-fade-up">
      {/* Header */}
      <div className="flex items-start justify-between gap-4 flex-wrap">
        <div className="flex items-center gap-4">
          <div className="w-11 h-11 rounded-2xl flex items-center justify-center flex-shrink-0"
            style={{ background:'rgba(16,185,129,0.12)', border:'1px solid rgba(16,185,129,0.2)' }}>
            <FlaskConical className="w-5 h-5" style={{ color:'var(--emerald)' }}/>
          </div>
          <div>
            <h1 className="text-xl font-black" style={{ color:'var(--text-primary)' }}>{exp.name}</h1>
            <div className="flex items-center gap-2 mt-1">
              <span className={statusBadge}>{exp.status}</span>
              <span className="badge-gray capitalize">{exp.mode}</span>
              <span className="badge-gray capitalize">{exp.task_type}</span>
              <span className="text-xs" style={{ color:'var(--text-muted)' }}>{formatDateTime(exp.created_at)}</span>
            </div>
          </div>
        </div>
        <div className="flex gap-2">
          <button onClick={loadExp} className="btn-secondary"><RefreshCw className="w-4 h-4"/></button>
          {isCompleted&&(
            <button onClick={handleReport} disabled={reportLoading} className="btn-secondary">
              {reportLoading?<Spinner size="sm"/>:<Download className="w-4 h-4"/>}
              {reportLoading?'Generating...':'PDF Report'}
            </button>
          )}
          {isCompleted&&(
            <Link to={`/app/experiments/${id}/predict`} className="btn-primary">
              <Brain className="w-4 h-4"/>Predict
            </Link>
          )}
        </div>
      </div>

      {/* Progress */}
      {isRunning&&(
        <div className="card p-5"
        style={{ background:'rgba(20,184,166,0.08)', borderColor:'rgba(20,184,166,0.3)' }}>
          <div className="flex items-center gap-3 mb-3">
            <Spinner size="sm"/>
            <span className="text-sm font-semibold" style={{ color:'var(--teal-light)' }}>{exp.progress_step||'Initializing...'}</span>
            <span className="ml-auto text-sm font-black" style={{ color:'var(--teal-light)' }}>{exp.progress??0}%</span>
          </div>
          <div className="progress-track h-2.5">
            <div className="h-2.5 rounded-full progress-bar-sage transition-all duration-500" style={{width:`${exp.progress??0}%`}}/>
          </div>
          <p className="text-xs mt-2" style={{ color:'var(--text-muted)' }}>SMOTE applied inside training folds only — no data leakage</p>
        </div>
      )}

      {exp.status==='failed'&&<Alert type="error" title="Experiment Failed" message={exp.error_message||'Unknown error'}/>}

      {exp.historical_suggestion&&(
        <div className="card p-4" style={{ background:'rgba(56,189,248,0.08)', borderColor:'rgba(56,189,248,0.2)' }}>
          <div className="flex items-start gap-2">
            <Info className="w-4 h-4 flex-shrink-0 mt-0.5" style={{ color:'var(--sky)' }}/>
            <div>
              <p className="text-sm font-bold mb-1" style={{ color:'var(--sky-light)' }}>Historical Recommendation Applied</p>
              <p className="text-xs leading-relaxed" style={{ color:'var(--text-secondary)' }}>{exp.historical_suggestion.message}</p>
              <p className="text-[10px] mt-1 italic" style={{ color:'var(--text-muted)' }}>{exp.historical_suggestion.disclaimer}</p>
            </div>
          </div>
        </div>
      )}

      {/* Tabs */}
      {isCompleted&&(
        <>
          <div className="flex gap-1 p-1 rounded-xl w-fit overflow-x-auto"
            style={{ background:'var(--bg-elevated)', border:'1px solid var(--border)' }}>
            {TABS.map(({id:tid,label,icon:Icon})=>(
              <button key={tid} onClick={()=>setTab(tid)}
                className="flex items-center gap-2 px-4 py-2 rounded-lg text-sm font-semibold whitespace-nowrap transition-all duration-150"
                style={tab===tid
                  ? { background:'var(--bg-card)', color:'var(--teal-light)', boxShadow:'0 1px 3px rgba(0,0,0,0.3)' }
                  : { color:'var(--text-muted)' }
                }
                onMouseEnter={e=>{if(tab!==tid)(e.currentTarget as HTMLButtonElement).style.color='var(--text-primary)'}}
                onMouseLeave={e=>{if(tab!==tid)(e.currentTarget as HTMLButtonElement).style.color='var(--text-secondary)'}}>
                <Icon className="w-4 h-4"/>{label}
              </button>
            ))}
          </div>

          {/* OVERVIEW */}
          {tab==='overview'&&(
            <div className="space-y-5">
              <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
                {metricKeys.filter(k=>exp.final_metrics?.[k as keyof typeof exp.final_metrics]!=null).map(k=>(
                  <div key={k} className="card p-4 text-center"
                    style={{ background:'rgba(20,184,166,0.08)', borderColor:'rgba(20,184,166,0.2)' }}>
                    <p className="text-[10px] font-bold uppercase tracking-widest mb-1" style={{ color:'var(--teal)' }}>{k.replace('_',' ')}</p>
                    <p className="text-2xl font-black" style={{ color:'var(--teal-light)' }}>{formatMetric(exp.final_metrics?.[k as keyof typeof exp.final_metrics] as number)}</p>
                    <p className="text-[10px] mt-0.5" style={{ color:'var(--text-muted)' }}>{exp.final_metrics?.cv_folds??5}-fold CV</p>
                  </div>
                ))}
              </div>

              {exp.selected_pipeline&&(
                <div className="card p-6"
                  style={{ background:'rgba(20,184,166,0.08)', borderColor:'rgba(20,184,166,0.3)' }}>
                  <div className="flex items-center gap-2 mb-5">
                    <Trophy className="w-5 h-5" style={{ color:'var(--teal-light)' }}/>
                    <h3 className="section-title" style={{ color:'var(--teal-light)' }}>Best Pipeline Visualization</h3>
                    <span className="badge-green ml-auto">Best on cross-validation</span>
                  </div>
                  <PipelineFlow
                    config={exp.selected_pipeline.config}
                    score={exp.selected_pipeline.primary_metric}
                    taskType={exp.task_type}
                  />
                </div>
              )}

              {exp.improvement&&(
                <div className="card p-6">
                  <div className="flex items-center gap-2 mb-4">
                    <TrendingUp className="w-4 h-4" style={{ color:'var(--emerald)' }}/>
                    <h3 className="section-title">Before vs After</h3>
                  </div>
                  <BeforeAfterChart before={exp.baseline_metrics as Record<string,number|null>??{}} after={exp.final_metrics as Record<string,number|null>??{}} taskType={exp.task_type}/>
                  <div className="mt-4 grid grid-cols-1 md:grid-cols-2 gap-3">
                    <ImprovementItems isClass={isClass} improvement={exp.improvement}/>
                  </div>
                </div>
              )}
            </div>
          )}

          {/* PIPELINES */}
          {tab==='pipelines'&&exp.all_results&&(
            <div className="space-y-5">
              <div className="card p-6">
                <h3 className="section-title mb-1">Pipeline Leaderboard</h3>
                <p className="text-xs" style={{ color:'var(--text-muted)' }} >Ranked by {isClass?'F1 Score':'R²'} — all from cross-validation</p>
                <PipelineLeaderboard results={exp.all_results} taskType={exp.task_type}/>
              </div>
              <div className="card overflow-hidden">
                <div className="px-5 py-4" style={{ borderBottom:'1px solid var(--border)' }}><h3 className="section-title">All Candidate Pipelines</h3></div>
                <div className="overflow-x-auto">
                  <table className="table-light">
                    <thead><tr>
                      {['#','Model','Scaler','Imputer','Balancing','F.Sel',
                        ...(isClass?['F1','Accuracy','Recall']:['R²','RMSE']),
                        'Time(s)','Status'].map(h=><th key={h}>{h}</th>)}
                    </tr></thead>
                    <tbody>
                      {[...exp.all_results].sort((a,b)=>b.primary_metric-a.primary_metric).map((r:PipelineResult,idx)=>{
                        const isBest=r.pipeline_id===exp.selected_pipeline?.pipeline_id
                        return (
                          <tr key={r.pipeline_id} style={isBest?{ background:'rgba(20,184,166,0.08)' }:{}}>
                            <td className="font-bold">{isBest&&<Trophy className="w-3 h-3 inline mr-1" style={{ color:'var(--teal-light)' }}/>}{idx+1}</td>
                            <td className="font-semibold" style={{ color:'var(--text-primary)' }}>{r.config.model}</td>
                            <td className="capitalize" style={{ color:'var(--text-muted)' }}>{r.config.scaler}</td>
                            <td className="capitalize" style={{ color:'var(--text-muted)' }}>{r.config.imputer_numeric}</td>
                            <td className="capitalize" style={{ color:'var(--text-muted)' }}>{r.config.balancing||'none'}</td>
                            <td className="capitalize" style={{ color:'var(--text-muted)' }}>{r.config.feature_selection||'none'}</td>
                            {isClass?(
                              <><td className="font-black" style={{ color:'var(--teal-light)' }}>{formatMetric(r.metrics.f1)}</td>
                              <td style={{ color:'var(--text-muted)' }}>{formatMetric(r.metrics.accuracy)}</td>
                              <td style={{ color:'var(--text-muted)' }}>{formatMetric(r.metrics.recall)}</td></>
                            ):(
                              <><td className="font-black" style={{ color:'var(--teal-light)' }}>{formatMetric(r.metrics.r2)}</td>
                              <td style={{ color:'var(--text-muted)' }}>{formatMetric(r.metrics.rmse)}</td></>
                            )}
                            <td style={{ color:'var(--text-muted)' }}>{r.metrics.execution_time??'—'}</td>
                            <td><span className={r.status==='success'?'badge-green':'badge-red'}>{r.status}</span></td>
                          </tr>
                        )
                      })}
                    </tbody>
                  </table>
                </div>
              </div>
            </div>
          )}

          {/* COMPARISON */}
          {tab==='comparison'&&(
            <div className="space-y-5">
              <div className="card p-6">
                <h3 className="section-title mb-4">Optimization Impact</h3>
                <BeforeAfterChart before={exp.baseline_metrics as Record<string,number|null>??{}} after={exp.final_metrics as Record<string,number|null>??{}} taskType={exp.task_type}/>
              </div>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div className="card p-5">
                  <p className="text-xs font-bold uppercase tracking-wider mb-3" style={{ color:'var(--text-muted)' }}>Before — Baseline</p>
                  <div className="space-y-2">
                    {metricKeys.map(k=>{ const v=exp.baseline_metrics?.[k as keyof typeof exp.baseline_metrics] as number; if(v==null)return null
                      return (<div key={k} className="flex justify-between py-1.5" style={{ borderBottom:'1px solid var(--border)' }}>
                        <span className="text-xs font-semibold uppercase" style={{ color:'var(--text-muted)' }}>{k.replace('_',' ')}</span>
                        <span className="font-mono font-bold" style={{ color:'var(--text-muted)' }}>{formatMetric(v)}</span>
                      </div>)
                    })}
                    <p className="text-xs italic mt-2" style={{ color:'var(--text-muted)' }}>RandomForest, no scaling, no balancing</p>
                  </div>
                </div>
                <div className="card p-5"
                  style={{ background:'rgba(20,184,166,0.08)', borderColor:'rgba(20,184,166,0.3)' }}>
                  <p className="text-xs font-bold uppercase tracking-wider mb-3" style={{ color:'var(--teal-light)' }}>After — Optimized</p>
                  <div className="space-y-2">
                    {metricKeys.map(k=>{ const v=exp.final_metrics?.[k as keyof typeof exp.final_metrics] as number; if(v==null)return null
                      return (<div key={k} className="flex justify-between py-1.5" style={{ borderBottom:'1px solid var(--border)' }}>
                        <span className="text-xs font-semibold uppercase" style={{ color:'var(--text-muted)' }}>{k.replace('_',' ')}</span>
                        <span className="font-mono font-black" style={{ color:'var(--teal-light)' }}>{formatMetric(v)}</span>
                      </div>)
                    })}
                    <p className="text-xs italic mt-2" style={{ color:'var(--text-muted)' }}>
                      {exp.selected_pipeline?.config.model} + {exp.selected_pipeline?.config.scaler}
                    </p>
                  </div>
                </div>
              </div>
            </div>
          )}

          {/* EXPLAINABILITY */}
          {tab==='explainability'&&(
            <div className="space-y-5">
              {exp.feature_importance&&(
                <div className="card p-6">
                  <FeatureImportanceChart importance={exp.feature_importance.feature_importance} title={`Feature Importance — ${exp.feature_importance.method}`}/>
                </div>
              )}
              {exp.explanation&&(
                <div className="space-y-3">
                  {exp.explanation.explanations.map(item=>(
                    <div key={item.topic} className="card p-5">
                      <div className="flex items-center gap-2 mb-2">
                        <div className="w-6 h-6 rounded-lg flex items-center justify-center flex-shrink-0"
                          style={{ background:'rgba(245,158,11,0.12)', border:'1px solid rgba(245,158,11,0.2)' }}>
                          <Zap className="w-3.5 h-3.5" style={{ color:'var(--amber)' }}/>
                        </div>
                        <h3 className="text-sm font-bold" style={{ color:'var(--text-primary)' }}>{item.topic}</h3>
                      </div>
                      <p className="text-sm leading-relaxed" style={{ color:'var(--text-muted)' }}>{item.explanation}</p>
                    </div>
                  ))}
                  <div className="card p-4" style={{ background:'var(--bg-elevated)' }}>
                    <p className="text-xs" style={{ color:'var(--text-muted)' }}>
                      Total pipelines evaluated: <strong style={{ color:'var(--text-primary)' }}>{exp.explanation.total_pipelines_evaluated}</strong>.
                      All explanations are derived from actual dataset characteristics and cross-validation — not post-hoc rationalization.
                    </p>
                  </div>
                </div>
              )}
            </div>
          )}

          {/* WHAT-IF */}
          {tab==='whatif'&&exp.id&&(
            <WhatIfLab experimentId={exp.id} taskType={exp.task_type} currentConfig={exp.selected_pipeline?.config}/>
          )}
        </>
      )}
    </div>
  )
}
