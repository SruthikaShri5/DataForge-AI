import { useEffect, useState, useCallback } from 'react'
import { useParams, Link } from 'react-router-dom'
import { Database, RefreshCw, Play, Settings2, Download, AlertTriangle, CheckCircle, Info, Activity, Shield, Lightbulb, Fingerprint, Sparkles } from 'lucide-react'
import { datasetsApi } from '../../services/api'
import { Spinner } from '../../components/ui/Spinner'
import { Alert } from '../../components/ui/Alert'
import { SkeletonDatasetDetail } from '../../components/ui/Skeleton'
import { useToast } from '../../components/ui/Toast'
import { HealthScoreGauge } from '../../components/charts/HealthScoreGauge'
import { MissingnessChart } from '../../components/charts/MissingnessChart'
import { ClassDistributionChart } from '../../components/charts/ClassDistributionChart'
import { CorrelationHeatmap } from '../../components/charts/CorrelationHeatmap'
import { formatBytes, formatNumber, formatPct, severityColor, downloadBlob } from '../../utils/format'
import type { Dataset, DatasetProfile } from '../../types'

const TABS=[
  {id:'overview',label:'Overview',icon:Activity,c:'var(--teal)'},
  {id:'fingerprint',label:'Fingerprint',icon:Fingerprint,c:'var(--sky)'},
  {id:'risks',label:'Risks',icon:Shield,c:'var(--coral)'},
  {id:'recommendations',label:'Recommendations',icon:Lightbulb,c:'var(--amber)'},
] as const
type TabId=typeof TABS[number]['id']

export function DatasetDetail() {
  const {id}=useParams<{id:string}>()
  const [dataset,setDataset]=useState<Dataset|null>(null)
  const [profile,setProfile]=useState<DatasetProfile|null>(null)
  const [loading,setLoading]=useState(true)
  const [profileLoading,setProfileLoading]=useState(false)
  const [error,setError]=useState('')
  const [tab,setTab]=useState<TabId>('overview')
  const [columns,setColumns]=useState<string[]>([])
  const [taskType,setTaskType]=useState('classification')
  const [targetCol,setTargetCol]=useState('')
  const [savingTask,setSavingTask]=useState(false)
  const [taskMsg,setTaskMsg]=useState('')
  const toast = useToast()

  const loadData=useCallback(async()=>{
    if(!id)return
    try {
      const [dsRes,colRes]=await Promise.all([datasetsApi.get(id),datasetsApi.getColumns(id)])
      setDataset(dsRes.data);setColumns(colRes.data.columns)
      if(dsRes.data.task_type)setTaskType(dsRes.data.task_type)
      if(dsRes.data.target_column)setTargetCol(dsRes.data.target_column)
      if(dsRes.data.status==='ready'){setProfileLoading(true);const p=await datasetsApi.getProfile(id);setProfile(p.data);setProfileLoading(false)}
    } catch{setError('Failed to load dataset')} finally{setLoading(false)}
  },[id])

  useEffect(()=>{
    loadData()
    const iv=setInterval(async()=>{
      if(!id)return
      try {
        const r=await datasetsApi.get(id)
        if(r.data.status==='ready'||r.data.status==='error'){clearInterval(iv);loadData()}
      } catch { /* ignore polling errors */ }
    },3000)
    return()=>clearInterval(iv)
  },[id,loadData])

  const handleSaveTask=async()=>{
    if(!id||!targetCol)return;setSavingTask(true);setTaskMsg('')
    try{
      await datasetsApi.setTask(id,taskType,targetCol)
      toast.success('Task saved — re-analyzing…')
      setTaskMsg('ok:Saved — re-analyzing...')
      setTimeout(()=>{loadData();setTaskMsg('')},1500)
    }
    catch(e:unknown){
      const msg=(e as {response?:{data?:{detail?:string}}})?.response?.data?.detail||'Failed'
      toast.error(msg)
      setTaskMsg('err:'+msg)
    }
    finally{setSavingTask(false)}
  }
  const handleTaskTypeChange=(v:string)=>{setTaskType(v);setTaskMsg('')}
  const handleTargetChange=(v:string)=>{setTargetCol(v);setTaskMsg('')}

  if(loading)return <SkeletonDatasetDetail />
  if(error)return <div className="p-6"><Alert type="error" message={error}/></div>
  if(!dataset)return null

  const fp=profile?.fingerprint,hs=profile?.health_score

  const severityAccent=(s:string)=>({critical:'var(--coral)',high:'var(--coral)',moderate:'var(--amber)',low:'var(--sky)'}[s]??'var(--text-muted)')

  return (
    <div className="page-wrapper">
      {/* Header */}
      <div className="flex items-start justify-between gap-4 flex-wrap">
        <div className="flex items-center gap-4">
          <div className="w-11 h-11 rounded-2xl flex items-center justify-center flex-shrink-0" style={{background:'rgba(56,189,248,0.12)',border:'1px solid rgba(56,189,248,0.2)'}}>
            <Database className="w-5 h-5" style={{color:'var(--sky)'}}/>
          </div>
          <div>
            <h1 className="page-title">{dataset.original_filename}</h1>
            <p className="text-sm mt-0.5" style={{color:'var(--text-muted)'}}>
              {formatBytes(dataset.size)}{dataset.row_count?` · ${dataset.row_count.toLocaleString()} rows`:''}
              {dataset.column_count?` · ${dataset.column_count} features`:''}
            </p>
          </div>
        </div>
        <div className="flex gap-2 flex-wrap">
          <button onClick={loadData} className="btn-secondary"><RefreshCw className="w-4 h-4"/></button>
          <button onClick={()=>datasetsApi.download(id!).then(r=>{const u=URL.createObjectURL(r.data);const a=document.createElement('a');a.href=u;a.download=dataset.original_filename;a.click();toast.success('Download started')}).catch(()=>toast.error('Download failed'))} className="btn-secondary">
            <Download className="w-4 h-4"/>Download
          </button>
          {(profile?.fingerprint?.missing_pct??0)>0&&(
            <button onClick={()=>datasetsApi.downloadCleaned(id!).then(r=>{downloadBlob(r.data,dataset.original_filename.replace('.csv','_cleaned.csv'));toast.success('Cleaned CSV downloaded!')}).catch(()=>toast.error('Download failed'))} className="btn-secondary" title={`${profile!.fingerprint.cols_with_missing} column(s) have missing values — download cleaned version`}>
              <Sparkles className="w-4 h-4"/>Cleaned CSV
            </button>
          )}
          {dataset.status==='ready'&&dataset.task_type&&(
            <Link to={`/app/optimization-lab?dataset=${id}`} className="btn-primary"><Play className="w-4 h-4"/>Optimize</Link>
          )}
        </div>
      </div>

      {dataset.status==='profiling'&&<Alert type="info" message="Analysis in progress — page updates automatically."/>}
      {dataset.status==='error'&&<Alert type="error" message={`Analysis failed: ${dataset.error_message||'Unknown error'}`}/>}

      {/* Task config */}
      <div className="card p-5">
        <div className="flex items-center gap-2 mb-4">
          <Settings2 className="w-4 h-4" style={{color:'var(--text-muted)'}}/>
          <h2 className="section-title text-sm">ML Task Configuration</h2>
          {!dataset.task_type&&<span className="badge-yellow ml-auto">Required before optimization</span>}
        </div>
        <div className="flex flex-wrap gap-4 items-end">
          <div>
            <label className="label">Task Type</label>
            <select className="input w-44" value={taskType} onChange={e=>handleTaskTypeChange(e.target.value)}>
              <option value="classification">Classification</option>
              <option value="regression">Regression</option>
            </select>
          </div>
          <div>
            <label className="label">Target Column</label>
            <select className="input w-52" value={targetCol} onChange={e=>handleTargetChange(e.target.value)}>
              <option value="">— Select target column —</option>
              {columns.map(c=><option key={c} value={c}>{c}</option>)}
            </select>
            <p className="text-[10px] mt-1" style={{color:'var(--text-muted)'}}>Choose a column with 2–20 meaningful categories, not an ID</p>
          </div>
          <button onClick={handleSaveTask} disabled={savingTask||!targetCol} className="btn-success">
            {savingTask?<Spinner size="sm"/>:<CheckCircle className="w-4 h-4"/>} Save & Re-analyze
          </button>
        </div>
        {taskMsg&&(
          taskMsg.startsWith('err:')
            ?<div className="mt-3"><Alert type="error" message={taskMsg.slice(4)} dismissible/></div>
            :<p className="text-sm font-medium mt-2" style={{color:'var(--teal)'}}>{taskMsg.slice(3)}</p>
        )}
      </div>

      {/* Tabs */}
      <div className="flex gap-1 p-1 rounded-xl w-fit" style={{background:'var(--bg-surface)',border:'1px solid var(--border)'}}>
        {TABS.map(({id:tid,label,icon:Icon,c})=>(
          <button key={tid} onClick={()=>setTab(tid)}
            className="flex items-center gap-2 px-4 py-2 rounded-lg text-sm font-semibold transition-all duration-150"
            style={tab===tid?{background:'var(--bg-card)',color:c,boxShadow:'0 1px 4px rgba(0,0,0,0.3)'}:{color:'var(--text-muted)'}}
            onMouseEnter={e=>{if(tab!==tid)(e.currentTarget as HTMLButtonElement).style.color='var(--text-primary)'}}
            onMouseLeave={e=>{if(tab!==tid)(e.currentTarget as HTMLButtonElement).style.color='var(--text-muted)'}}>
            <Icon className="w-4 h-4"/>
            {label}
            {tid==='risks'&&(profile?.risks?.length??0)>0&&(
              <span className="ml-0.5 w-4 h-4 rounded-full text-white text-[9px] font-black flex items-center justify-center" style={{background:'var(--coral)'}}>
                {profile!.risks.length}
              </span>
            )}
          </button>
        ))}
      </div>

      {profileLoading&&<div className="flex justify-center py-12"><Spinner size="lg"/></div>}

      {!profileLoading&&profile&&(
        <>
          {/* OVERVIEW */}
          {tab==='overview'&&(
            <div className="space-y-5">
              <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
                {[
                  {label:'Rows',      value:formatNumber(fp?.row_count),          color:'var(--sky)'},
                  {label:'Features',  value:formatNumber(fp?.column_count),        color:'var(--emerald)'},
                  {label:'Missing %', value:formatPct(fp?.missing_pct??0),         color:(fp?.missing_pct??0)>10?'var(--coral)':'var(--teal)'},
                  {label:'Duplicates',value:formatPct(fp?.duplicate_pct??0),       color:(fp?.duplicate_pct??0)>2?'var(--amber)':'var(--teal)'},
                  {label:'Numerical', value:formatNumber(fp?.numerical_features),  color:'var(--sky)'},
                  {label:'Categorical',value:formatNumber(fp?.categorical_features),color:'var(--amber)'},
                  {label:'Outlier Level',value:fp?.outlier_level??'—',             color:'var(--amber)'},
                  {label:'Redundancy',value:fp?.redundancy_level??'—',             color:'var(--text-secondary)'},
                ].map(s=>(
                  <div key={s.label} className="card p-4">
                    <p className="text-xs font-semibold uppercase tracking-wider mb-1" style={{color:'var(--text-muted)'}}>{s.label}</p>
                    <p className="text-xl font-black capitalize" style={{color:s.color}}>{s.value}</p>
                  </div>
                ))}
              </div>
              <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
                {hs&&<div className="card p-6" style={{borderColor:'rgba(20,184,166,0.2)'}}><h3 className="section-title mb-1" style={{color:'var(--teal-light)'}}>Dataset Health Score</h3><p className="text-xs mb-4" style={{color:'var(--text-muted)'}}>6-component weighted score</p><HealthScoreGauge healthScore={hs}/></div>}
                {profile.target_statistics?.type==='categorical'&&(
                  <div className="card p-6">
                    <h3 className="section-title mb-2">Target Distribution</h3>
                    <div className="flex items-center gap-2 mb-3">
                      <span className="badge-teal">{profile.target_statistics.num_classes as number} classes</span>
                      <span className={fp?.class_imbalance==='none'?'badge-green':'badge-red'}>{fp?.class_imbalance} imbalance</span>
                    </div>
                    <ClassDistributionChart distribution={profile.target_statistics.class_distribution as Record<string,number>}/>
                  </div>
                )}
              </div>
              <div className="card p-6"><h3 className="section-title mb-4">Missing Values by Feature</h3><MissingnessChart features={profile.feature_statistics}/></div>
              {profile.correlation_pairs?.length>0&&<div className="card p-6"><h3 className="section-title mb-4">Feature Correlation Matrix</h3><CorrelationHeatmap pairs={profile.correlation_pairs}/></div>}

              {/* Column-level Health Score */}
              <div className="card p-6">
                <h3 className="section-title mb-1">Column Health Scores</h3>
                <p className="text-xs mb-4" style={{color:'var(--text-muted)'}}>Per-column quality score based on missingness, outliers, and uniqueness</p>
                <div className="space-y-2">
                  {Object.values(profile.feature_statistics).map(f => {
                    const missPenalty = Math.min(f.null_pct * 2, 40)
                    const outlierPenalty = f.col_type === 'numerical' ? Math.min((f.outlier_pct ?? 0) * 1.5, 30) : 0
                    const uniquePenalty = f.unique_count === 1 ? 30 : 0
                    const score = Math.max(0, Math.round(100 - missPenalty - outlierPenalty - uniquePenalty))
                    const color = score >= 80 ? '#10B981' : score >= 60 ? '#F59E0B' : '#F43F5E'
                    const label = score >= 80 ? 'Good' : score >= 60 ? 'Fair' : 'Poor'
                    return (
                      <div key={f.name} className="flex items-center gap-3">
                        <p className="text-xs font-medium truncate w-36 flex-shrink-0" style={{color:'var(--text-secondary)'}} title={f.name}>{f.name}</p>
                        <div className="flex-1 progress-track h-2">
                          <div className="h-2 rounded-full transition-all duration-700"
                            style={{width:`${score}%`, background:`linear-gradient(90deg, ${color}99, ${color})`}}/>
                        </div>
                        <span className="text-xs font-black w-8 text-right" style={{color}}>{score}</span>
                        <span className="text-[10px] font-semibold w-8" style={{color, opacity:0.7}}>{label}</span>
                      </div>
                    )
                  })}
                </div>
              </div>
            </div>
          )}

          {/* FINGERPRINT */}
          {tab==='fingerprint'&&fp&&(
            <div className="space-y-5">
              <div className="card p-6" style={{borderColor:'rgba(56,189,248,0.2)'}}>
                <h3 className="section-title mb-1" style={{color:'var(--sky-light)'}}>Dataset Fingerprint</h3>
                <p className="text-xs mb-5" style={{color:'var(--text-muted)'}}>Complete statistical summary used for recommendations and history matching</p>
                <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-3">
                  {[['Rows',fp.row_count?.toLocaleString()],['Columns',fp.column_count],['Numerical',fp.numerical_features],['Categorical',fp.categorical_features],['Missing % avg',formatPct(fp.missing_pct)],['Cols w/ Missing',fp.cols_with_missing],['Duplicates',`${fp.duplicate_count} (${formatPct(fp.duplicate_pct)})`],['Outlier Level',fp.outlier_level],['Avg Skewness',fp.avg_skewness?.toFixed(2)??'—'],['High Skew Cols',fp.high_skew_cols],['Constant Cols',fp.constant_cols],['Redundancy',fp.redundancy_level],['High Corr Pairs',fp.high_corr_pairs],['Class Imbalance',fp.class_imbalance],['Minority Ratio',fp.minority_ratio!=null?formatPct(fp.minority_ratio*100):'—'],['High-Card Cols',fp.high_card_cols]].map(([k,v])=>(
                    <div key={String(k)} className="rounded-xl p-3" style={{background:'var(--bg-elevated)',border:'1px solid var(--border)'}}>
                      <p className="text-[10px] uppercase tracking-wider font-semibold mb-1" style={{color:'var(--text-muted)'}}>{k}</p>
                      <p className="text-sm font-bold capitalize" style={{color:'var(--text-primary)'}}>{String(v)}</p>
                    </div>
                  ))}
                </div>
              </div>
              <div className="card overflow-hidden">
                <div className="px-5 py-4" style={{borderBottom:'1px solid var(--border)'}}><h3 className="section-title">Feature Statistics</h3></div>
                <div className="overflow-x-auto">
                  <table className="table-light">
                    <thead><tr>{['Feature','Type','Missing %','Unique','Mean/Top','Std/Freq%','Outlier %'].map(h=><th key={h}>{h}</th>)}</tr></thead>
                    <tbody>
                      {Object.values(profile.feature_statistics).map(f=>(
                        <tr key={f.name}>
                          <td className="font-medium max-w-[140px] truncate" style={{color:'var(--text-primary)'}}>{f.name}</td>
                          <td><span className={f.col_type==='numerical'?'badge-blue':'badge-green'}>{f.col_type}</span></td>
                          <td style={{color:f.null_pct>20?'var(--coral)':f.null_pct>5?'var(--amber)':'var(--text-secondary)',fontWeight:f.null_pct>20?600:undefined}}>{formatPct(f.null_pct)}</td>
                          <td>{f.unique_count?.toLocaleString()}</td>
                          <td className="max-w-[100px] truncate">{f.col_type==='numerical'?(f.mean?.toFixed(3)??'—'):(f.top_value??'—')}</td>
                          <td>{f.col_type==='numerical'?(f.std?.toFixed(3)??'—'):(f.top_freq_pct!=null?`${f.top_freq_pct.toFixed(1)}%`:'—')}</td>
                          <td style={{color:(f.outlier_pct??0)>15?'var(--coral)':'var(--text-secondary)',fontWeight:(f.outlier_pct??0)>15?600:undefined}}>{f.col_type==='numerical'?formatPct(f.outlier_pct):'—'}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>
            </div>
          )}

          {/* RISKS */}
          {tab==='risks'&&(
            <div className="space-y-5">
              {hs&&(
                <div className="card p-6 flex flex-col lg:flex-row gap-6" style={{borderColor:'rgba(20,184,166,0.15)'}}>
                  <HealthScoreGauge healthScore={hs}/>
                  <div className="flex-1">
                    <h3 className="section-title mb-4">Score Breakdown</h3>
                    <div className="space-y-3">
                      {Object.entries(hs.components).map(([key,comp])=>(
                        <div key={key}>
                          <div className="flex items-center justify-between mb-1">
                            <span className="text-xs font-semibold capitalize" style={{color:'var(--text-secondary)'}}>{key.replace('_',' ')}</span>
                            <span className="text-xs font-bold" style={{color:comp.score>=70?'var(--teal)':comp.score>=50?'var(--amber)':'var(--coral)'}}>{comp.score}/100</span>
                          </div>
                          <div className="progress-track h-2">
                            <div className={`h-2 rounded-full transition-all duration-700 ${comp.score>=70?'progress-bar-teal':comp.score>=50?'progress-bar-amber':'progress-bar-coral'}`} style={{width:`${comp.score}%`}}/>
                          </div>
                        </div>
                      ))}
                    </div>
                  </div>
                </div>
              )}
              {profile.risks.length===0?(
                <div className="card p-10 text-center"><CheckCircle className="w-12 h-12 mx-auto mb-3" style={{color:'var(--teal)'}}/><p className="font-bold" style={{color:'var(--text-primary)'}}>No significant risks detected</p></div>
              ):profile.risks.map(risk=>(
                <div key={risk.risk_type} className="card p-5" style={{borderLeft:`4px solid ${severityAccent(risk.severity)}`}}>
                  <div className="flex items-start gap-3">
                    <AlertTriangle className="w-5 h-5 flex-shrink-0 mt-0.5" style={{color:severityAccent(risk.severity)}}/>
                    <div className="flex-1">
                      <div className="flex items-center gap-2 mb-2">
                        <h3 className="text-sm font-bold" style={{color:'var(--text-primary)'}}>{risk.title}</h3>
                        <span className={severityColor(risk.severity)}>{risk.severity}</span>
                      </div>
                      <p className="text-sm leading-relaxed mb-3" style={{color:'var(--text-secondary)'}}>{risk.description}</p>
                      {risk.affected_columns?.length>0&&(
                        <div className="flex flex-wrap gap-1.5 mb-3">
                          {risk.affected_columns.slice(0,8).map(col=><span key={col} className="badge-gray">{col}</span>)}
                          {risk.affected_columns.length>8&&<span className="badge-gray">+{risk.affected_columns.length-8}</span>}
                        </div>
                      )}
                      <div className="flex items-start gap-2 p-3 rounded-xl" style={{background:'rgba(56,189,248,0.08)',border:'1px solid rgba(56,189,248,0.15)'}}>
                        <Info className="w-3.5 h-3.5 flex-shrink-0 mt-0.5" style={{color:'var(--sky)'}}/>
                        <p className="text-xs" style={{color:'var(--sky-light)'}}>{risk.recommendation}</p>
                      </div>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          )}

          {/* RECOMMENDATIONS */}
          {tab==='recommendations'&&(
            <div className="space-y-4">
              <div className="flex items-center justify-between">
                <p className="text-sm" style={{color:'var(--text-secondary)'}}>{profile.recommendations.length} recommendation{profile.recommendations.length!==1?'s':''}</p>
                {dataset.task_type&&<Link to={`/app/optimization-lab?dataset=${id}`} className="btn-primary text-xs py-2"><Play className="w-3.5 h-3.5"/>Run Optimization</Link>}
              </div>
              {profile.recommendations.length===0?(
                <div className="card p-10 text-center"><CheckCircle className="w-12 h-12 mx-auto mb-3" style={{color:'var(--teal)'}}/><p className="font-bold" style={{color:'var(--text-primary)'}}>No recommendations — dataset looks ready</p></div>
              ):profile.recommendations.map((rec,i)=>(
                <div key={i} className="card p-6" style={{borderColor:'rgba(245,158,11,0.15)'}}>
                  <div className="flex items-start justify-between mb-4">
                    <div className="flex items-center gap-3">
                      <div className="w-7 h-7 rounded-lg text-white text-xs font-black flex items-center justify-center flex-shrink-0" style={{background:'var(--amber)'}}>{i+1}</div>
                      <h3 className="text-sm font-bold" style={{color:'var(--text-primary)'}}>{rec.problem}</h3>
                    </div>
                    <span className={{critical:'badge-red',high:'badge-red',moderate:'badge-yellow',low:'badge-green'}[rec.priority]??'badge-gray'}>{rec.priority}</span>
                  </div>
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    <div>
                      <p className="text-[10px] font-bold uppercase tracking-wider mb-2" style={{color:'var(--text-muted)'}}>Recommended Techniques</p>
                      <div className="flex flex-wrap gap-1.5">
                        {rec.techniques.map(t=><span key={t} className={t===rec.primary_technique?'badge-teal':'badge-gray'}>{t===rec.primary_technique?'★ ':''}{t}</span>)}
                      </div>
                    </div>
                    <div><p className="text-[10px] font-bold uppercase tracking-wider mb-1" style={{color:'var(--text-muted)'}}>Why</p><p className="text-xs leading-relaxed" style={{color:'var(--text-secondary)'}}>{rec.reason}</p></div>
                    <div className="p-3 rounded-xl" style={{background:'rgba(20,184,166,0.08)',border:'1px solid rgba(20,184,166,0.15)'}}><p className="text-[10px] font-bold uppercase tracking-wider mb-1" style={{color:'var(--teal)'}}>Expected Benefit</p><p className="text-xs" style={{color:'var(--teal-light)'}}>{rec.expected_benefit}</p></div>
                    <div className="p-3 rounded-xl" style={{background:'rgba(245,158,11,0.08)',border:'1px solid rgba(245,158,11,0.15)'}}><p className="text-[10px] font-bold uppercase tracking-wider mb-1" style={{color:'var(--amber)'}}>Potential Risk</p><p className="text-xs" style={{color:'var(--amber-light)'}}>{rec.potential_risk}</p></div>
                  </div>
                </div>
              ))}
            </div>
          )}
        </>
      )}
    </div>
  )
}
