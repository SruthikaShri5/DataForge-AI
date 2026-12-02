import { NavLink, useNavigate } from 'react-router-dom'
import { LayoutDashboard, Database, Upload, FlaskConical, History, FileText, Settings, LogOut, Zap, Activity } from 'lucide-react'
import { useAuth } from '../../hooks/useAuth'

const navItems = [
  { to:'/app/dashboard',        label:'Dashboard',        icon:LayoutDashboard, color:'#10B981', glow:'rgba(16,185,129,0.3)' },
  { to:'/app/datasets',         label:'Datasets',         icon:Database,         color:'#06B6D4', glow:'rgba(6,182,212,0.3)' },
  { to:'/app/upload',           label:'Upload',           icon:Upload,           color:'#06B6D4', glow:'rgba(6,182,212,0.3)' },
  { to:'/app/optimization-lab', label:'Optimization Lab', icon:FlaskConical,     color:'#8B5CF6', glow:'rgba(139,92,246,0.3)' },
  { to:'/app/experiments',      label:'Experiments',      icon:History,          color:'#F59E0B', glow:'rgba(245,158,11,0.3)' },
  { to:'/app/drift',            label:'Drift Detection',  icon:Activity,         color:'#38BDF8', glow:'rgba(56,189,248,0.3)' },
  { to:'/app/reports',          label:'Reports',          icon:FileText,         color:'#F43F5E', glow:'rgba(244,63,94,0.3)' },
  { to:'/app/settings',         label:'Settings',         icon:Settings,         color:'#8892B0', glow:'rgba(136,146,176,0.2)' },
]

export function Sidebar() {
  const { user, logout } = useAuth()
  const navigate = useNavigate()

  return (
    <aside className="w-60 flex flex-col h-screen sticky top-0 overflow-hidden"
      style={{
        background: 'rgba(10,15,30,0.85)',
        backdropFilter: 'blur(24px)',
        borderRight: '1px solid rgba(255,255,255,0.05)',
      }}>

      {/* Aurora top glow */}
      <div className="absolute top-0 left-0 right-0 h-px"
        style={{ background: 'linear-gradient(90deg, transparent, rgba(16,185,129,0.6), rgba(5,150,105,0.6), transparent)' }}/>
      <div className="absolute -top-20 left-1/2 -translate-x-1/2 w-40 h-40 rounded-full pointer-events-none"
        style={{ background: 'radial-gradient(circle, rgba(16,185,129,0.12) 0%, transparent 70%)', filter: 'blur(20px)' }}/>

      {/* Logo */}
      <div className="px-5 py-5 relative" style={{ borderBottom: '1px solid rgba(255,255,255,0.04)' }}>
        <div className="flex items-center gap-3">
          <div className="relative">
            <div className="w-9 h-9 rounded-xl flex items-center justify-center animate-glow-pulse relative z-10"
              style={{ background: 'linear-gradient(135deg,#059669,#10B981)', boxShadow: '0 0 20px rgba(16,185,129,0.4)' }}>
              <Zap className="w-4 h-4 text-white" />
            </div>
            <div className="absolute inset-0 rounded-xl animate-pulse-ring"
              style={{ border: '1px solid rgba(16,185,129,0.4)' }}/>
          </div>
          <div>
            <p className="text-sm font-black tracking-tight" style={{ color: '#F0F4FF' }}>
              DataForge <span style={{
                background: 'linear-gradient(135deg,#6EE7B7,#34D399)',
                WebkitBackgroundClip: 'text', WebkitTextFillColor: 'transparent', backgroundClip: 'text'
              }}>AI</span>
            </p>
            <p className="text-[9px] tracking-[0.2em] font-semibold" style={{ color: 'rgba(110,231,183,0.4)' }}>ML PLATFORM</p>
          </div>
        </div>
      </div>

      {/* Nav */}
      <nav className="flex-1 py-4 px-3 space-y-0.5 overflow-y-auto">
        <p className="text-[9px] font-bold uppercase tracking-[0.15em] px-2 mb-3"
          style={{ color: 'rgba(255,255,255,0.2)' }}>Navigation</p>
        {navItems.map(({ to, label, icon: Icon, color, glow }) => (
          <NavLink key={to} to={to}
            className={({ isActive }) =>
              `flex items-center justify-between px-3 py-2.5 rounded-xl text-sm font-medium transition-all duration-200 group ${isActive ? 'nav-active' : ''}`
            }
            style={({ isActive }) => isActive ? {} : { color: 'rgba(136,146,176,0.7)' }}
            onMouseEnter={e => {
              const el = e.currentTarget
              if (!el.classList.contains('nav-active')) {
                el.style.background = 'rgba(255,255,255,0.04)'
                el.style.color = '#F0F4FF'
              }
            }}
            onMouseLeave={e => {
              const el = e.currentTarget
              if (!el.classList.contains('nav-active')) {
                el.style.background = ''
                el.style.color = 'rgba(136,146,176,0.7)'
              }
            }}
          >
            {({ isActive }) => (
              <>
                <div className="flex items-center gap-3">
                  <div className="w-7 h-7 rounded-lg flex items-center justify-center flex-shrink-0 transition-all duration-200"
                    style={{
                      background: isActive ? `${color}18` : 'transparent',
                      border: isActive ? `1px solid ${color}35` : '1px solid transparent',
                      boxShadow: isActive ? `0 0 12px ${glow}` : 'none',
                    }}>
                    <Icon className="w-3.5 h-3.5" style={{ color: isActive ? color : 'currentColor' }} />
                  </div>
                  <span className="text-sm font-semibold">{label}</span>
                </div>
                {isActive && (
                  <div className="w-1.5 h-1.5 rounded-full flex-shrink-0"
                    style={{ background: color, boxShadow: `0 0 6px ${glow}` }}/>
                )}
              </>
            )}
          </NavLink>
        ))}
      </nav>

      {/* Bottom glow line */}
      <div className="absolute bottom-[88px] left-3 right-3 h-px"
        style={{ background: 'linear-gradient(90deg, transparent, rgba(255,255,255,0.05), transparent)' }}/>

      {/* User */}
      <div className="p-4 relative">
        <div className="rounded-xl p-3 mb-2"
          style={{ background: 'rgba(255,255,255,0.02)', border: '1px solid rgba(255,255,255,0.05)' }}>
          <div className="flex items-center gap-3">
            <div className="w-8 h-8 rounded-xl flex items-center justify-center flex-shrink-0 text-xs font-black text-white relative"
              style={{ background: 'linear-gradient(135deg,#059669,#10B981)', boxShadow: '0 0 12px rgba(16,185,129,0.3)' }}>
              {user?.name?.[0]?.toUpperCase() ?? 'U'}
            </div>
            <div className="min-w-0 flex-1">
              <p className="text-xs font-semibold truncate" style={{ color: '#F0F4FF' }}>{user?.name}</p>
              <p className="text-[10px] truncate" style={{ color: 'rgba(136,146,176,0.5)' }}>{user?.email}</p>
            </div>
          </div>
        </div>
        <button onClick={() => { logout(); navigate('/') }}
          className="w-full flex items-center gap-2 px-3 py-2 text-xs rounded-xl transition-all duration-200"
          style={{ color: 'rgba(136,146,176,0.5)' }}
          onMouseEnter={e => { e.currentTarget.style.background = 'rgba(244,63,94,0.08)'; e.currentTarget.style.color = '#FDA4AF' }}
          onMouseLeave={e => { e.currentTarget.style.background = ''; e.currentTarget.style.color = 'rgba(136,146,176,0.5)' }}>
          <LogOut className="w-3.5 h-3.5" /> Sign out
        </button>
      </div>
    </aside>
  )
}
