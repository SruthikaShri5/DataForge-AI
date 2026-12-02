import { useEffect, useState } from 'react'
import { FileText, Download, TrendingUp, Calendar } from 'lucide-react'
import { experimentsApi } from '../../services/api'
import { Spinner } from '../../components/ui/Spinner'
import { EmptyState } from '../../components/ui/EmptyState'
import { useToast } from '../../components/ui/Toast'
import { formatDateTime, formatMetric, downloadBlob } from '../../utils/format'
import type { Experiment } from '../../types'

export function Reports() {
  const [experiments,setExperiments]=useState<Experiment[]>([])
  const [loading,setLoading]=useState(true)
  const [downloading,setDownloading]=useState<string|null>(null)
  const toast = useToast()

  useEffect(()=>{ experimentsApi.list({limit:50}).then(r=>{setExperiments((r.data.experiments as Experiment[]).filter(e=>e.status==='completed'))}).finally(()=>setLoading(false)) },[])

  const handleDownload=async(id:string,name:string)=>{
    setDownloading(id)
    toast.info('Generating PDF…')
    try{
      const r=await experimentsApi.getReport(id)
      downloadBlob(r.data,`dataforge_report_${name.slice(0,20).replace(/\s+/g,'_')}.pdf`)
      toast.success('Report downloaded!')
    }
    catch{ toast.error('Failed to generate report') }
    finally{setDownloading(null)}
  }
  return (
    <div className="page-wrapper">
      <div>
        <h1 className="page-title">Reports</h1>
        <p className="text-sm mt-1" style={{color:'var(--text-secondary)'}}>Download comprehensive PDF reports for completed experiments</p>
      </div>
      {loading?<div className="flex justify-center py-16"><Spinner size="lg"/></div>:experiments.length===0?
        <div className="card"><EmptyState icon={FileText} title="No completed experiments" description="Complete an optimization experiment to generate a PDF report."/></div>:
        <div className="space-y-3">
          {experiments.map(e=>{
            const score=e.final_metrics?.f1??e.final_metrics?.r2
            const imp=e.improvement?.f1_improvement??e.improvement?.r2_improvement
            return (
              <div key={e.id} className="card-hover p-5 flex items-center gap-4">
                <div className="w-11 h-11 rounded-xl flex items-center justify-center flex-shrink-0" style={{background:'rgba(245,158,11,0.12)',border:'1px solid rgba(245,158,11,0.2)'}}>
                  <FileText className="w-5 h-5" style={{color:'var(--amber)'}}/>
                </div>
                <div className="flex-1 min-w-0">
                  <p className="text-sm font-semibold truncate" style={{color:'var(--text-primary)'}}>{e.name}</p>
                  <div className="flex items-center gap-3 mt-1 flex-wrap">
                    <span className="flex items-center gap-1 text-xs" style={{color:'var(--text-muted)'}}><Calendar className="w-3 h-3"/>{formatDateTime(e.created_at)}</span>
                    <span className="badge-gray capitalize">{e.task_type}</span>
                    <span className="badge-gray">{e.mode}</span>
                  </div>
                </div>
                <div className="text-right flex-shrink-0 mr-2">
                  {score!=null&&<div className="flex items-center gap-1 text-sm font-bold" style={{color:'var(--teal-light)'}}><TrendingUp className="w-3.5 h-3.5"/>{formatMetric(score)}</div>}
                  {imp!=null&&<p className="text-xs font-semibold mt-0.5" style={{color:imp>0?'var(--teal-light)':'var(--coral-light)'}}>{imp>0?'+':''}{formatMetric(imp)} improvement</p>}
                </div>
                <button onClick={()=>handleDownload(e.id,e.name)} disabled={downloading===e.id} className="btn-secondary flex-shrink-0">
                  {downloading===e.id?<Spinner size="sm"/>:<Download className="w-4 h-4"/>}
                  {downloading===e.id?'Generating...':'Download PDF'}
                </button>
              </div>
            )
          })}
        </div>
      }
    </div>
  )
}
