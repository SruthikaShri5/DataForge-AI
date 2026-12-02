import type { LucideIcon } from 'lucide-react'

type V='indigo'|'cyan'|'teal'|'sky'|'violet'|'amber'|'coral'|'rose'|'emerald'|'blue'|'purple'|'green'|'orange'|'mist'|'lilac'|'sage'|'peach'

const vt: Record<V,{bg:string;border:string;glow:string;top:string;ic:string;val:string}> = {
  indigo:  {bg:'rgba(16,185,129,0.08)',  border:'rgba(16,185,129,0.2)',  glow:'rgba(16,185,129,0.12)',  top:'#10B981', ic:'#10B981',  val:'#6EE7B7'},
  cyan:    {bg:'rgba(6,182,212,0.08)',   border:'rgba(6,182,212,0.2)',   glow:'rgba(6,182,212,0.1)',    top:'#06B6D4', ic:'#06B6D4',  val:'#67E8F9'},
  violet:  {bg:'rgba(52,211,153,0.08)', border:'rgba(52,211,153,0.2)', glow:'rgba(52,211,153,0.12)', top:'#34D399', ic:'#34D399', val:'#A7F3D0'},
  amber:   {bg:'rgba(245,158,11,0.08)', border:'rgba(245,158,11,0.2)', glow:'rgba(245,158,11,0.1)',  top:'#F59E0B', ic:'#F59E0B', val:'#FCD34D'},
  emerald: {bg:'rgba(16,185,129,0.08)', border:'rgba(16,185,129,0.2)', glow:'rgba(16,185,129,0.1)',  top:'#10B981', ic:'#10B981', val:'#6EE7B7'},
  rose:    {bg:'rgba(244,63,94,0.08)',  border:'rgba(244,63,94,0.2)',  glow:'rgba(244,63,94,0.1)',   top:'#F43F5E', ic:'#F43F5E', val:'#FDA4AF'},
  teal:    {bg:'rgba(6,182,212,0.08)',   border:'rgba(6,182,212,0.2)',   glow:'rgba(6,182,212,0.1)',    top:'#06B6D4', ic:'#06B6D4',  val:'#67E8F9'},
  sky:     {bg:'rgba(56,189,248,0.08)', border:'rgba(56,189,248,0.2)', glow:'rgba(56,189,248,0.1)',  top:'#38BDF8', ic:'#38BDF8', val:'#7DD3FC'},
  coral:   {bg:'rgba(244,63,94,0.08)',  border:'rgba(244,63,94,0.2)',  glow:'rgba(244,63,94,0.1)',   top:'#F43F5E', ic:'#F43F5E', val:'#FDA4AF'},
  blue:    {bg:'rgba(56,189,248,0.08)', border:'rgba(56,189,248,0.2)', glow:'rgba(56,189,248,0.1)',  top:'#38BDF8', ic:'#38BDF8', val:'#7DD3FC'},
  purple:  {bg:'rgba(16,185,129,0.08)', border:'rgba(16,185,129,0.2)', glow:'rgba(16,185,129,0.12)', top:'#10B981', ic:'#10B981', val:'#6EE7B7'},
  green:   {bg:'rgba(16,185,129,0.08)', border:'rgba(16,185,129,0.2)', glow:'rgba(16,185,129,0.1)',  top:'#10B981', ic:'#10B981', val:'#6EE7B7'},
  orange:  {bg:'rgba(245,158,11,0.08)', border:'rgba(245,158,11,0.2)', glow:'rgba(245,158,11,0.1)',  top:'#F59E0B', ic:'#F59E0B', val:'#FCD34D'},
  mist:    {bg:'rgba(56,189,248,0.08)', border:'rgba(56,189,248,0.2)', glow:'rgba(56,189,248,0.1)',  top:'#38BDF8', ic:'#38BDF8', val:'#7DD3FC'},
  lilac:   {bg:'rgba(52,211,153,0.08)', border:'rgba(52,211,153,0.2)', glow:'rgba(52,211,153,0.12)', top:'#34D399', ic:'#34D399', val:'#A7F3D0'},
  sage:    {bg:'rgba(6,182,212,0.08)',   border:'rgba(6,182,212,0.2)',   glow:'rgba(6,182,212,0.1)',    top:'#06B6D4', ic:'#06B6D4',  val:'#67E8F9'},
  peach:   {bg:'rgba(245,158,11,0.08)', border:'rgba(245,158,11,0.2)', glow:'rgba(245,158,11,0.1)',  top:'#F59E0B', ic:'#F59E0B', val:'#FCD34D'},
}

export function StatCard({title,value,subtitle,icon:Icon,trend,variant='indigo'}:
  {title:string;value:string|number;subtitle?:string;icon?:LucideIcon;trend?:{value:number;label:string};variant?:V}) {
  const t = vt[variant]
  return (
    <div className="rounded-2xl p-5 relative overflow-hidden transition-all duration-300 group"
      style={{
        background: `rgba(14,18,32,0.6)`,
        backdropFilter: 'blur(16px)',
        border: `1px solid ${t.border}`,
        boxShadow: `0 0 24px ${t.glow}, inset 0 1px 0 rgba(255,255,255,0.04)`,
      }}
      onMouseEnter={e=>{e.currentTarget.style.boxShadow=`0 0 40px ${t.glow}, inset 0 1px 0 rgba(255,255,255,0.06)`;e.currentTarget.style.transform='translateY(-1px)'}}
      onMouseLeave={e=>{e.currentTarget.style.boxShadow=`0 0 24px ${t.glow}, inset 0 1px 0 rgba(255,255,255,0.04)`;e.currentTarget.style.transform=''}}>
      {/* Top accent line */}
      <div className="absolute top-0 left-0 right-0 h-px"
        style={{background:`linear-gradient(90deg,transparent,${t.top}60,transparent)`}}/>
      <div className="flex items-start justify-between gap-3">
        <div className="flex-1 min-w-0">
          <p className="text-[10px] font-semibold uppercase tracking-[0.12em] mb-2.5" style={{color:'rgba(136,146,176,0.5)'}}>{title}</p>
          <p className="text-2xl font-black tracking-tight" style={{color:t.val,textShadow:`0 0 20px ${t.glow}`}}>{value}</p>
          {subtitle && <p className="text-xs mt-1" style={{color:'rgba(136,146,176,0.4)'}}>{subtitle}</p>}
          {trend && (
            <div className="flex items-center gap-1 mt-1.5 text-xs font-semibold"
              style={{color:trend.value>=0?'#6EE7B7':'#FDA4AF'}}>
              {trend.value>=0?'↑':'↓'} {Math.abs(trend.value)} {trend.label}
            </div>
          )}
        </div>
        {Icon && (
          <div className="w-10 h-10 rounded-xl flex items-center justify-center flex-shrink-0"
            style={{background:t.bg, border:`1px solid ${t.border}`, boxShadow:`0 0 12px ${t.glow}`}}>
            <Icon className="w-5 h-5" style={{color:t.ic}}/>
          </div>
        )}
      </div>
    </div>
  )
}
