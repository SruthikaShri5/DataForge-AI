import type { LucideIcon } from 'lucide-react'
export function EmptyState({icon:Icon,title,description,action}:{icon?:LucideIcon;title:string;description?:string;action?:React.ReactNode}) {
  return (
    <div className="flex flex-col items-center justify-center py-16 px-4 text-center">
      {Icon&&<div className="w-14 h-14 rounded-2xl flex items-center justify-center mb-5"
        style={{background:'rgba(20,184,166,0.1)',border:'1px solid rgba(20,184,166,0.2)'}}>
        <Icon className="w-7 h-7" style={{color:'var(--teal)'}}/>
      </div>}
      <h3 className="text-base font-bold mb-2" style={{color:'var(--text-primary)'}}>{title}</h3>
      {description&&<p className="text-sm max-w-sm mb-6 leading-relaxed" style={{color:'var(--text-secondary)'}}>{description}</p>}
      {action}
    </div>
  )
}
