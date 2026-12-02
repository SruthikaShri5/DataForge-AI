import { AlertCircle, CheckCircle, Info, AlertTriangle, X } from 'lucide-react'
import { useState } from 'react'
type T='error'|'success'|'info'|'warning'
const cfg:Record<T,{icon:typeof Info;bg:string;border:string;text:string;ic:string}>={
  error:   {icon:AlertCircle,   bg:'rgba(248,113,113,0.1)', border:'rgba(248,113,113,0.25)', text:'var(--coral-light)',   ic:'var(--coral)'},
  success: {icon:CheckCircle,   bg:'rgba(16,185,129,0.1)',  border:'rgba(16,185,129,0.25)',  text:'var(--emerald-light)', ic:'var(--emerald)'},
  info:    {icon:Info,          bg:'rgba(56,189,248,0.1)',  border:'rgba(56,189,248,0.25)',  text:'var(--sky-light)',     ic:'var(--sky)'},
  warning: {icon:AlertTriangle, bg:'rgba(245,158,11,0.1)',  border:'rgba(245,158,11,0.25)',  text:'var(--amber-light)',   ic:'var(--amber)'},
}
export function Alert({type='info',title,message,dismissible=false}:{type?:T;title?:string;message:string;dismissible?:boolean}) {
  const [v,setV]=useState(true)
  if (!v) return null
  const {icon:Icon,bg,border,text,ic}=cfg[type]
  return (
    <div className="flex gap-3 p-4 rounded-xl" style={{background:bg,border:`1px solid ${border}`,color:text}}>
      <Icon className="w-4.5 h-4.5 flex-shrink-0 mt-0.5" style={{color:ic}}/>
      <div className="flex-1 text-sm leading-relaxed">
        {title&&<p className="font-semibold mb-0.5">{title}</p>}
        <p>{message}</p>
      </div>
      {dismissible&&<button onClick={()=>setV(false)} className="opacity-50 hover:opacity-100 flex-shrink-0 transition-opacity"><X className="w-4 h-4"/></button>}
    </div>
  )
}
