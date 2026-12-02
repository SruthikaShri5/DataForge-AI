import React, { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import { FlaskConical, Trash2, ArrowRight, RefreshCw, Edit2, CheckCircle, Loader2, AlertCircle, Clock, Search, ChevronLeft, ChevronRight as ChevronRightIcon, Brain } from 'lucide-react'
import { experimentsApi } from '../../services/api'
import { Spinner } from '../../components/ui/Spinner'
import { SkeletonExperiments } from '../../components/ui/Skeleton'
import { EmptyState } from '../../components/ui/EmptyState'
import { useToast } from '../../components/ui/Toast'
import { formatDateTime, formatMetric } from '../../utils/format'
import type { Experiment } from '../../types'

const PAGE_SIZE = 10

type SK='completed'|'running'|'evaluating'|'queued'|'failed'
const sCfg:Record<SK,{badge:string;el:React.ReactElement}>={
  completed: {badge:'badge-green',  el:<CheckCircle className="w-3.5 h-3.5" style={{color:'var(--teal)'}}/>},
  running:   {badge:'badge-blue',   el:<Loader2 className="w-3.5 h-3.5 animate-spin" style={{color:'var(--sky)'}}/>},
  evaluating:{badge:'badge-blue',   el:<Loader2 className="w-3.5 h-3.5 animate-spin" style={{color:'var(--sky)'}}/>},
  queued:    {badge:'badge-gray',   el:<Clock className="w-3.5 h-3.5" style={{color:'var(--text-muted)'}}/>},
  failed:    {badge:'badge-red',    el:<AlertCircle className="w-3.5 h-3.5" style={{color:'var(--coral)'}}/>},
}

export function Experiments() {
  const [experiments,setExperiments]=useState<Experiment[]>([])
  const [total,setTotal]=useState(0)
  const [loading,setLoading]=useState(true)
  const [deleting,setDeleting]=useState<string|null>(null)
  const [renaming,setRenaming]=useState<string|null>(null)
  const [renameVal,setRenameVal]=useState('')
  const [search,setSearch]=useState('')
  const [page,setPage]=useState(0)
  const toast = useToast()

  const load=(p=page)=>{
    setLoading(true)
    experimentsApi.list({skip:p*PAGE_SIZE,limit:PAGE_SIZE})
      .then(r=>{setExperiments(r.data.experiments);setTotal(r.data.total)})
      .finally(()=>setLoading(false))
  }
  // eslint-disable-next-line react-hooks/exhaustive-deps
  useEffect(()=>{load()},[page])

  const totalPages=Math.max(1,Math.ceil(total/PAGE_SIZE))

  const handleDelete=async(id:string,name:string)=>{
    if(!confirm(`Delete "${name}"?`))return;setDeleting(id)
    try{
      await experimentsApi.delete(id)
      toast.success(`"${name}" deleted`)
      const newTotal=total-1
      const maxPage=Math.max(0,Math.ceil(newTotal/PAGE_SIZE)-1)
      const targetPage=Math.min(page,maxPage)
      if(targetPage!==page){setPage(targetPage)}else{load(targetPage)}
    }catch{ toast.error('Failed to delete experiment') }
    finally{setDeleting(null)}
  }
  const handleRename=async(id:string)=>{
    if(!renameVal.trim()){setRenaming(null);return}
    try{
      await experimentsApi.rename(id,renameVal.trim())
      setExperiments(p=>p.map(e=>e.id===id?{...e,name:renameVal.trim()}:e))
      toast.success('Experiment renamed')
    }catch{ toast.error('Failed to rename') }
    finally{setRenaming(null)}
  }
  if(loading&&page===0)return <SkeletonExperiments/>
  const filtered=experiments.filter(e=>e.name.toLowerCase().includes(search.toLowerCase()))
  return (
    <div className="page-wrapper">
      <div className="flex items-center justify-between flex-wrap gap-3">
        <div>
          <h1 className="page-title">Experiments</h1>
          <p className="text-sm mt-0.5" style={{color:'var(--text-muted)'}}>{total} experiment{total!==1?'s':''}</p>
        </div>
        <div className="flex gap-2">
          <button onClick={()=>load()} className="btn-secondary"><RefreshCw className="w-4 h-4"/></button>
          <Link to="/app/optimization-lab" className="btn-violet"><FlaskConical className="w-4 h-4"/>New Experiment</Link>
        </div>
      </div>
      <div className="relative max-w-xs">
        <Search className="absolute left-3.5 top-1/2 -translate-y-1/2 w-4 h-4" style={{color:'var(--text-muted)'}}/>
        <input className="input pl-10" placeholder="Search experiments..." value={search} onChange={e=>{setSearch(e.target.value);setPage(0)}}/>
      </div>
      {loading?<div className="flex justify-center py-16"><Spinner size="lg"/></div>:filtered.length===0?
        <div className="card"><EmptyState icon={FlaskConical} title="No experiments yet" description="Run your first optimization to benchmark models." action={<Link to="/app/optimization-lab" className="btn-violet">Start Experiment</Link>}/></div>:
        <>
        <div className="card-section">
          <table className="table-light">
            <thead><tr>{['Experiment','Mode','Task','Status','Best Score','Improvement','Created',''].map(h=><th key={h}>{h}</th>)}</tr></thead>
            <tbody>
              {filtered.map(e=>{
                const cfg=sCfg[e.status as SK]??sCfg.queued
                const score=e.final_metrics?.f1??e.final_metrics?.r2
                const imp=e.improvement?.f1_improvement??e.improvement?.r2_improvement
                return (
                  <tr key={e.id}>
                    <td>
                      {renaming===e.id?(
                        <div className="flex items-center gap-2">
                          <input className="input text-xs py-1.5 w-44" value={renameVal} onChange={ev=>setRenameVal(ev.target.value)}
                            onKeyDown={ev=>{if(ev.key==='Enter')handleRename(e.id);if(ev.key==='Escape')setRenaming(null)}} autoFocus/>
                          <button onClick={()=>handleRename(e.id)} className="text-xs font-semibold" style={{color:'var(--teal-light)'}}>Save</button>
                          <button onClick={()=>setRenaming(null)} className="text-xs" style={{color:'var(--text-muted)'}}>Cancel</button>
                        </div>
                      ):(
                        <div className="flex items-center gap-2.5 group/name">
                          <div className="w-7 h-7 rounded-lg flex items-center justify-center flex-shrink-0" style={{background:'rgba(16,185,129,0.12)',border:'1px solid rgba(16,185,129,0.2)'}}>
                            <FlaskConical className="w-3.5 h-3.5" style={{color:'var(--emerald)'}}/>
                          </div>
                          <span className="font-medium truncate max-w-[170px]" style={{color:'var(--text-primary)'}}>{e.name}</span>
                          <button onClick={()=>{setRenaming(e.id);setRenameVal(e.name)}} className="opacity-0 group-hover/name:opacity-100 transition-opacity" style={{color:'var(--text-muted)'}}>
                            <Edit2 className="w-3 h-3"/>
                          </button>
                        </div>
                      )}
                    </td>
                    <td><span className="badge-gray capitalize">{e.mode}</span></td>
                    <td className="text-xs capitalize">{e.task_type}</td>
                    <td><div className="flex items-center gap-1.5">{cfg.el}<span className={cfg.badge}>{e.status}</span></div></td>
                    <td className="font-bold" style={{color:'var(--teal-light)'}}>{score!=null?formatMetric(score):'—'}</td>
                    <td><span className="font-bold text-sm" style={{color:imp!=null&&imp>0?'var(--teal-light)':imp!=null?'var(--coral-light)':'var(--text-muted)'}}>{imp!=null?(imp>0?'+':'')+formatMetric(imp):'—'}</span></td>
                    <td className="text-xs">{formatDateTime(e.created_at)}</td>
                    <td>
                      <div className="flex items-center gap-1 justify-end">
                        {e.status==='completed'&&(
                          <Link to={`/app/experiments/${e.id}/predict`} className="w-7 h-7 rounded-lg flex items-center justify-center transition-colors" style={{color:'var(--text-muted)'}}
                            onMouseEnter={e2=>{e2.currentTarget.style.background='rgba(16,185,129,0.12)';e2.currentTarget.style.color='var(--emerald)'}}
                            onMouseLeave={e2=>{e2.currentTarget.style.background='';e2.currentTarget.style.color='var(--text-muted)'}}>
                            <Brain className="w-4 h-4"/>
                          </Link>
                        )}
                        <Link to={`/app/experiments/${e.id}`} className="w-7 h-7 rounded-lg flex items-center justify-center transition-colors" style={{color:'var(--text-muted)'}}
                          onMouseEnter={e2=>{e2.currentTarget.style.background='rgba(20,184,166,0.12)';e2.currentTarget.style.color='var(--teal)'}}
                          onMouseLeave={e2=>{e2.currentTarget.style.background='';e2.currentTarget.style.color='var(--text-muted)'}}>
                          <ArrowRight className="w-4 h-4"/>
                        </Link>
                        <button onClick={()=>handleDelete(e.id,e.name)} disabled={deleting===e.id} className="w-7 h-7 rounded-lg flex items-center justify-center transition-colors" style={{color:'var(--text-muted)'}}
                          onMouseEnter={e2=>{e2.currentTarget.style.background='rgba(248,113,113,0.12)';e2.currentTarget.style.color='var(--coral)'}}
                          onMouseLeave={e2=>{e2.currentTarget.style.background='';e2.currentTarget.style.color='var(--text-muted)'}}>
                          {deleting===e.id?<Spinner size="sm"/>:<Trash2 className="w-4 h-4"/>}
                        </button>
                      </div>
                    </td>
                  </tr>
                )
              })}
            </tbody>
          </table>
        </div>
        {/* Pagination */}
        {totalPages > 1 && (
          <div className="flex items-center justify-between px-1">
            <p className="text-xs" style={{color:'var(--text-muted)'}}>
              Page {page+1} of {totalPages} · {total} total
            </p>
            <div className="flex items-center gap-1">
              <button
                className="w-8 h-8 rounded-lg flex items-center justify-center"
                style={{color:page===0?'var(--text-muted)':'var(--text-primary)',opacity:page===0?0.4:1}}
                disabled={page===0} onClick={()=>setPage(p=>p-1)}>
                <ChevronLeft className="w-4 h-4"/>
              </button>
              {Array.from({length:Math.min(totalPages,5)},(_,i)=>{
                let p=i
                if(totalPages>5){
                  if(page<=2) p=i
                  else if(page>=totalPages-3) p=totalPages-5+i
                  else p=page-2+i
                }
                return (
                  <button key={p}
                    className="w-8 h-8 rounded-lg text-xs font-medium"
                    style={{
                      background:p===page?'rgba(16,185,129,0.15)':'',
                      color:p===page?'var(--emerald)':'var(--text-secondary)',
                      border:p===page?'1px solid rgba(16,185,129,0.3)':'1px solid transparent'
                    }}
                    onClick={()=>setPage(p)}>{p+1}</button>
                )
              })}
              <button
                className="w-8 h-8 rounded-lg flex items-center justify-center"
                style={{color:page===totalPages-1?'var(--text-muted)':'var(--text-primary)',opacity:page===totalPages-1?0.4:1}}
                disabled={page===totalPages-1} onClick={()=>setPage(p=>p+1)}>
                <ChevronRightIcon className="w-4 h-4"/>
              </button>
            </div>
          </div>
        )}
        </>
      }
    </div>
  )
}
