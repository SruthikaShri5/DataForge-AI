import React, { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import { Database, FlaskConical, Award, TrendingUp, Upload, ArrowRight, CheckCircle, Loader2, AlertCircle, Clock, Zap } from 'lucide-react'
import { dashboardApi } from '../../services/api'
import { StatCard } from '../../components/ui/StatCard'
import { SkeletonDashboard } from '../../components/ui/Skeleton'
import { formatDate, formatMetric, formatBytes } from '../../utils/format'
import { useAuth } from '../../hooks/useAuth'
import type { Dataset, Experiment, DashboardStats } from '../../types'

const statusIcon = (s: string): React.ReactElement => ({
  completed:  <CheckCircle className="w-3.5 h-3.5" style={{color:'#10B981'}}/>,
  failed:     <AlertCircle className="w-3.5 h-3.5" style={{color:'#F43F5E'}}/>,
  running:    <Loader2 className="w-3.5 h-3.5 animate-spin" style={{color:'#8B5CF6'}}/>,
  evaluating: <Loader2 className="w-3.5 h-3.5 animate-spin" style={{color:'#8B5CF6'}}/>,
  queued:     <Clock className="w-3.5 h-3.5" style={{color:'rgba(136,146,176,0.5)'}}/>,
} as Record<string, React.ReactElement>)[s] ?? <Clock className="w-3.5 h-3.5" style={{color:'rgba(136,146,176,0.5)'}}/>

const dsBadge=(s:string)=>({ready:'badge-green',profiling:'badge-cyan',uploaded:'badge-yellow',error:'badge-red'}[s]??'badge-gray')

function AuroraCard({ children, color, className = '' }: { children: React.ReactNode; color: string; className?: string }) {
  return (
    <div className={`rounded-2xl relative overflow-hidden ${className}`}
      style={{
        background: 'rgba(22,32,53,0.6)',
        backdropFilter: 'blur(20px)',
        border: `1px solid ${color}25`,
        boxShadow: `0 0 30px ${color}10, inset 0 1px 0 rgba(255,255,255,0.04)`,
      }}>
      <div className="absolute top-0 left-0 right-0 h-px"
        style={{ background: `linear-gradient(90deg, transparent, ${color}50, transparent)` }}/>
      {children}
    </div>
  )
}

export function Dashboard() {
  const { user } = useAuth()
  const [stats, setStats] = useState<DashboardStats|null>(null)
  const [datasets, setDatasets] = useState<Dataset[]>([])
  const [experiments, setExperiments] = useState<Experiment[]>([])
  const [loading, setLoading] = useState(true)

  useEffect(()=>{ dashboardApi.get().then(r=>{setStats(r.data.stats);setDatasets(r.data.recent_datasets);setExperiments(r.data.recent_experiments)}).finally(()=>setLoading(false)) },[])

  const hour=new Date().getHours()
  const greeting=hour<12?'Good morning':hour<17?'Good afternoon':'Good evening'

  if (loading) return <SkeletonDashboard />

  return (
    <div className="page-wrapper">
      {/* Header */}
      <div className="flex items-start justify-between flex-wrap gap-4">
        <div>
          <div className="flex items-center gap-2 mb-1">
            <div className="w-1.5 h-1.5 rounded-full animate-pulse" style={{background:'#10B981', boxShadow:'0 0 6px rgba(16,185,129,0.6)'}}/>
            <p className="text-xs font-semibold" style={{color:'rgba(136,146,176,0.6)'}}>{greeting}</p>
          </div>
          <h1 className="text-2xl font-black tracking-tight" style={{color:'#F0F4FF'}}>{user?.name}</h1>
          <p className="text-sm mt-1" style={{color:'rgba(136,146,176,0.5)'}}>Your ML workspace is ready</p>
        </div>
        <Link to="/app/upload" className="btn-primary hidden md:flex"><Upload className="w-4 h-4"/>Upload Dataset</Link>
      </div>

      {/* Stat cards */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <StatCard title="Total Datasets"  value={stats?.total_datasets??0}  icon={Database}    variant="cyan"/>
        <StatCard title="Experiments"     value={stats?.total_experiments??0} icon={FlaskConical} variant="violet"/>
        <StatCard title="Best Score"      value={stats?.best_model_score!=null?formatMetric(stats.best_model_score):'—'} subtitle="F1 or R²" icon={Award} variant="indigo"/>
        <StatCard title="Avg Improvement" value={stats?.avg_improvement!=null?`+${formatMetric(stats.avg_improvement)}`:'—'} subtitle="F1 / R² delta" icon={TrendingUp} variant="amber"/>
      </div>

      {/* Quick actions */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        {[
          {to:'/app/upload',           icon:Upload,       title:'Upload Dataset',   desc:'Start with a new CSV file',     color:'#06B6D4'},
          {to:'/app/optimization-lab', icon:Zap,          title:'Auto Optimize',    desc:'Run adaptive optimization',     color:'#8B5CF6'},
          {to:'/app/experiments',      icon:FlaskConical, title:'View Experiments', desc:'Review your optimization runs', color:'#F59E0B'},
        ].map(item=>(
          <Link key={item.to} to={item.to}
            className="rounded-2xl p-5 flex items-center gap-4 group transition-all duration-300 relative overflow-hidden"
            style={{
              background: 'rgba(22,32,53,0.6)',
              backdropFilter: 'blur(16px)',
              border: `1px solid ${item.color}20`,
            }}
            onMouseEnter={e=>{
              e.currentTarget.style.border=`1px solid ${item.color}35`
              e.currentTarget.style.boxShadow=`0 8px 32px ${item.color}12, inset 0 1px 0 rgba(255,255,255,0.04)`
              e.currentTarget.style.transform='translateY(-2px)'
            }}
            onMouseLeave={e=>{
              e.currentTarget.style.border=`1px solid ${item.color}15`
              e.currentTarget.style.boxShadow=''
              e.currentTarget.style.transform=''
            }}>
            <div className="absolute top-0 left-0 right-0 h-px"
              style={{background:`linear-gradient(90deg,transparent,${item.color}40,transparent)`}}/>
            <div className="w-10 h-10 rounded-xl flex items-center justify-center flex-shrink-0"
              style={{background:`${item.color}12`, border:`1px solid ${item.color}25`, boxShadow:`0 0 16px ${item.color}15`}}>
              <item.icon className="w-5 h-5" style={{color:item.color}}/>
            </div>
            <div className="flex-1 min-w-0">
              <p className="text-sm font-semibold" style={{color:'#F0F4FF'}}>{item.title}</p>
              <p className="text-xs mt-0.5" style={{color:'rgba(136,146,176,0.5)'}}>{item.desc}</p>
            </div>
            <ArrowRight className="w-4 h-4 flex-shrink-0 transition-transform group-hover:translate-x-1" style={{color:'rgba(136,146,176,0.3)'}}/>
          </Link>
        ))}
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Recent Datasets */}
        <AuroraCard color="#06B6D4">
          <div className="px-5 py-4 flex items-center justify-between" style={{borderBottom:'1px solid rgba(255,255,255,0.04)'}}>
            <div>
              <h2 className="text-sm font-bold" style={{color:'#F0F4FF'}}>Recent Datasets</h2>
              <p className="text-xs mt-0.5" style={{color:'rgba(136,146,176,0.4)'}}>Latest uploads</p>
            </div>
            <Link to="/app/datasets" className="text-xs font-semibold flex items-center gap-1 transition-opacity hover:opacity-70" style={{color:'#67E8F9'}}>
              View all<ArrowRight className="w-3 h-3"/>
            </Link>
          </div>
          <div>
            {datasets.length===0?(
              <div className="p-8 text-center">
                <Database className="w-8 h-8 mx-auto mb-2 opacity-20" style={{color:'#06B6D4'}}/>
                <p className="text-sm" style={{color:'rgba(136,146,176,0.5)'}}>No datasets yet</p>
                <Link to="/app/upload" className="text-xs font-semibold mt-1 inline-block" style={{color:'#67E8F9'}}>Upload one →</Link>
              </div>
            ):datasets.map(d=>(
              <Link key={d.id} to={`/app/datasets/${d.id}`}
                className="flex items-center gap-3 px-5 py-3.5 transition-all duration-150 group"
                style={{borderBottom:'1px solid rgba(255,255,255,0.03)'}}
                onMouseEnter={e=>{e.currentTarget.style.background='rgba(6,182,212,0.04)'}}
                onMouseLeave={e=>{e.currentTarget.style.background=''}}>
                <div className="w-8 h-8 rounded-lg flex items-center justify-center flex-shrink-0"
                  style={{background:'rgba(6,182,212,0.1)',border:'1px solid rgba(6,182,212,0.2)'}}>
                  <Database className="w-4 h-4" style={{color:'#06B6D4'}}/>
                </div>
                <div className="flex-1 min-w-0">
                  <p className="text-sm font-medium truncate" style={{color:'#F0F4FF'}}>{d.original_filename}</p>
                  <p className="text-xs mt-0.5" style={{color:'rgba(136,146,176,0.4)'}}>
                    {d.row_count?`${d.row_count.toLocaleString()} rows`:''} · {formatBytes(d.size)} · {formatDate(d.created_at)}
                  </p>
                </div>
                <span className={dsBadge(d.status)}>{d.status}</span>
              </Link>
            ))}
          </div>
        </AuroraCard>

        {/* Recent Experiments */}
        <AuroraCard color="#8B5CF6">
          <div className="px-5 py-4 flex items-center justify-between" style={{borderBottom:'1px solid rgba(255,255,255,0.04)'}}>
            <div>
              <h2 className="text-sm font-bold" style={{color:'#F0F4FF'}}>Recent Experiments</h2>
              <p className="text-xs mt-0.5" style={{color:'rgba(136,146,176,0.4)'}}>Latest optimization runs</p>
            </div>
            <Link to="/app/experiments" className="text-xs font-semibold flex items-center gap-1 transition-opacity hover:opacity-70" style={{color:'#C4B5FD'}}>
              View all<ArrowRight className="w-3 h-3"/>
            </Link>
          </div>
          <div>
            {experiments.length===0?(
              <div className="p-8 text-center">
                <FlaskConical className="w-8 h-8 mx-auto mb-2 opacity-20" style={{color:'#8B5CF6'}}/>
                <p className="text-sm" style={{color:'rgba(136,146,176,0.5)'}}>No experiments yet</p>
                <Link to="/app/optimization-lab" className="text-xs font-semibold mt-1 inline-block" style={{color:'#C4B5FD'}}>Start one →</Link>
              </div>
            ):experiments.map(e=>{
              const score=e.final_metrics?.f1??e.final_metrics?.r2
              const imp=e.improvement?.f1_improvement??e.improvement?.r2_improvement
              return (
                <Link key={e.id} to={`/app/experiments/${e.id}`}
                  className="flex items-center gap-3 px-5 py-3.5 transition-all duration-150"
                  style={{borderBottom:'1px solid rgba(255,255,255,0.03)'}}
                  onMouseEnter={e2=>{e2.currentTarget.style.background='rgba(139,92,246,0.04)'}}
                  onMouseLeave={e2=>{e2.currentTarget.style.background=''}}>
                  <div className="flex-shrink-0">{statusIcon(e.status)}</div>
                  <div className="flex-1 min-w-0">
                    <p className="text-sm font-medium truncate" style={{color:'#F0F4FF'}}>{e.name}</p>
                    <p className="text-xs mt-0.5" style={{color:'rgba(136,146,176,0.4)'}}>{e.mode} · {e.task_type} · {formatDate(e.created_at)}</p>
                  </div>
                  <div className="text-right flex-shrink-0">
                    {score!=null&&<p className="text-sm font-bold" style={{color:'#A5B4FC'}}>{formatMetric(score)}</p>}
                    {imp!=null&&<p className="text-xs font-semibold" style={{color:imp>0?'#6EE7B7':'#FDA4AF'}}>{imp>0?'+':''}{formatMetric(imp)}</p>}
                  </div>
                </Link>
              )
            })}
          </div>
        </AuroraCard>
      </div>
    </div>
  )
}
