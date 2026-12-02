import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import { Database, Upload, Trash2, ArrowRight, RefreshCw, Search, ChevronLeft, ChevronRight as ChevronRightIcon } from 'lucide-react'
import { Spinner } from '../../components/ui/Spinner'
import { datasetsApi } from '../../services/api'
import { SkeletonDatasets } from '../../components/ui/Skeleton'
import { EmptyState } from '../../components/ui/EmptyState'
import { useToast } from '../../components/ui/Toast'
import { formatBytes, formatDate } from '../../utils/format'
import type { Dataset } from '../../types'

const PAGE_SIZE = 10
const sB=(s:string)=>({ready:'badge-green',profiling:'badge-blue',uploaded:'badge-gray',error:'badge-red'}[s]??'badge-gray')
const tB=(t:string|null)=>t==='classification'?'badge-teal':t==='regression'?'badge-sky':''

export function Datasets() {
  const [datasets,setDatasets]=useState<Dataset[]>([])
  const [total,setTotal]=useState(0)
  const [loading,setLoading]=useState(true)
  const [deleting,setDeleting]=useState<string|null>(null)
  const [search,setSearch]=useState('')
  const [page,setPage]=useState(0)
  const toast = useToast()

  const load=(p=page)=>{
    setLoading(true)
    datasetsApi.list(p*PAGE_SIZE,PAGE_SIZE)
      .then(r=>{setDatasets(r.data.datasets);setTotal(r.data.total)})
      .finally(()=>setLoading(false))
  }
  // eslint-disable-next-line react-hooks/exhaustive-deps
  useEffect(()=>{load()},[page])

  if(loading&&page===0)return <SkeletonDatasets/>
  const totalPages=Math.max(1,Math.ceil(total/PAGE_SIZE))
  const filtered=datasets.filter(d=>d.original_filename.toLowerCase().includes(search.toLowerCase()))

  const handleDelete=async(id:string,name:string)=>{
    if(!confirm(`Delete "${name}"?`))return;setDeleting(id)
    try{
      await datasetsApi.delete(id)
      toast.success(`"${name}" deleted`)
      const newTotal=total-1
      const maxPage=Math.max(0,Math.ceil(newTotal/PAGE_SIZE)-1)
      const targetPage=Math.min(page,maxPage)
      if(targetPage!==page){setPage(targetPage)}else{load(targetPage)}
    }catch{ toast.error('Failed to delete dataset') }
    finally{setDeleting(null)}
  }

  return (
    <div className="page-wrapper">
      <div className="flex items-center justify-between flex-wrap gap-3">
        <div>
          <h1 className="page-title">Datasets</h1>
          <p className="text-sm mt-0.5" style={{color:'var(--text-muted)'}}>{total} dataset{total!==1?'s':''}</p>
        </div>
        <div className="flex gap-2">
          <button onClick={()=>load()} className="btn-secondary"><RefreshCw className="w-4 h-4"/></button>
          <Link to="/app/upload" className="btn-primary"><Upload className="w-4 h-4"/>Upload</Link>
        </div>
      </div>
      <div className="relative max-w-xs">
        <Search className="absolute left-3.5 top-1/2 -translate-y-1/2 w-4 h-4" style={{color:'var(--text-muted)'}}/>
        <input className="input pl-10" placeholder="Search datasets..." value={search} onChange={e=>{setSearch(e.target.value);setPage(0)}}/>
      </div>
      {loading?<div className="flex justify-center py-16"><Spinner size="lg"/></div>:filtered.length===0?
        <div className="card"><EmptyState icon={Database} title="No datasets found" description="Upload a CSV to start." action={<Link to="/app/upload" className="btn-primary">Upload Dataset</Link>}/></div>:
        <>
        <div className="card-section">
          <table className="table-light">
            <thead><tr>{['Name','Size','Rows','Cols','Task','Status','Uploaded',''].map(h=><th key={h}>{h}</th>)}</tr></thead>
            <tbody>
              {filtered.map(d=>(
                <tr key={d.id}>
                  <td>
                    <div className="flex items-center gap-2.5">
                      <div className="w-7 h-7 rounded-lg flex items-center justify-center flex-shrink-0" style={{background:'rgba(56,189,248,0.1)',border:'1px solid rgba(56,189,248,0.2)'}}>
                        <Database className="w-3.5 h-3.5" style={{color:'var(--sky)'}}/>
                      </div>
                      <span className="font-medium truncate max-w-[160px]" style={{color:'var(--text-primary)'}}>{d.original_filename}</span>
                    </div>
                  </td>
                  <td>{formatBytes(d.size)}</td>
                  <td>{d.row_count?.toLocaleString()??'—'}</td>
                  <td>{d.column_count??'—'}</td>
                  <td>{d.task_type?<span className={tB(d.task_type)}>{d.task_type}</span>:<span style={{color:'var(--text-muted)'}}>—</span>}</td>
                  <td><span className={sB(d.status)}>{d.status}</span></td>
                  <td className="text-xs">{formatDate(d.created_at)}</td>
                  <td>
                    <div className="flex items-center gap-1 justify-end">
                      <Link to={`/app/datasets/${d.id}`} className="w-7 h-7 rounded-lg flex items-center justify-center transition-colors"
                        style={{color:'var(--text-muted)'}}
                        onMouseEnter={e=>{e.currentTarget.style.background='rgba(20,184,166,0.12)';e.currentTarget.style.color='var(--teal)'}}
                        onMouseLeave={e=>{e.currentTarget.style.background='';e.currentTarget.style.color='var(--text-muted)'}}>
                        <ArrowRight className="w-4 h-4"/>
                      </Link>
                      <button onClick={()=>handleDelete(d.id,d.original_filename)} disabled={deleting===d.id}
                        className="w-7 h-7 rounded-lg flex items-center justify-center transition-colors"
                        style={{color:'var(--text-muted)'}}
                        onMouseEnter={e=>{e.currentTarget.style.background='rgba(248,113,113,0.12)';e.currentTarget.style.color='var(--coral)'}}
                        onMouseLeave={e=>{e.currentTarget.style.background='';e.currentTarget.style.color='var(--text-muted)'}}>
                        {deleting===d.id?<Spinner size="sm"/>:<Trash2 className="w-4 h-4"/>}
                      </button>
                    </div>
                  </td>
                </tr>
              ))}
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
                className="w-8 h-8 rounded-lg flex items-center justify-center transition-colors"
                style={{color: page===0?'var(--text-muted)':'var(--text-primary)', opacity: page===0?0.4:1}}
                disabled={page===0}
                onClick={()=>setPage(p=>p-1)}
                onMouseEnter={e=>{if(page>0)e.currentTarget.style.background='var(--bg-elevated)'}}
                onMouseLeave={e=>{e.currentTarget.style.background=''}}
              >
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
                    className="w-8 h-8 rounded-lg text-xs font-medium transition-colors"
                    style={{
                      background: p===page?'rgba(20,184,166,0.15)':'',
                      color: p===page?'var(--teal)':'var(--text-secondary)',
                      border: p===page?'1px solid rgba(20,184,166,0.3)':'1px solid transparent'
                    }}
                    onClick={()=>setPage(p)}
                  >{p+1}</button>
                )
              })}
              <button
                className="w-8 h-8 rounded-lg flex items-center justify-center transition-colors"
                style={{color: page===totalPages-1?'var(--text-muted)':'var(--text-primary)', opacity:page===totalPages-1?0.4:1}}
                disabled={page===totalPages-1}
                onClick={()=>setPage(p=>p+1)}
                onMouseEnter={e=>{if(page<totalPages-1)e.currentTarget.style.background='var(--bg-elevated)'}}
                onMouseLeave={e=>{e.currentTarget.style.background=''}}
              >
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
