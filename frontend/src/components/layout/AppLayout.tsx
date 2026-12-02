import { Outlet, Navigate } from 'react-router-dom'
import { Sidebar } from './Sidebar'
import { useAuth } from '../../hooks/useAuth'
import { Zap } from 'lucide-react'

export function AppLayout() {
  const { user, loading } = useAuth()

  if (loading) return (
    <div className="min-h-screen flex items-center justify-center" style={{
      background: '#020408',
      backgroundImage: 'radial-gradient(ellipse 80% 50% at 20% -10%, rgba(16,185,129,0.15) 0%, transparent 60%), radial-gradient(ellipse 60% 40% at 80% 110%, rgba(5,150,105,0.12) 0%, transparent 60%)',
    }}>
      <div className="text-center">
        <div className="relative mx-auto mb-6 w-16 h-16">
          <div className="w-16 h-16 rounded-2xl flex items-center justify-center animate-glow-pulse"
            style={{ background: 'linear-gradient(135deg,#059669,#10B981)', boxShadow: '0 0 40px rgba(16,185,129,0.4)' }}>
            <Zap className="w-8 h-8 text-white" />
          </div>
          <div className="absolute inset-0 rounded-2xl animate-pulse-ring"
            style={{ border: '1px solid rgba(16,185,129,0.5)' }}/>
        </div>
        <p className="text-sm font-semibold mb-1" style={{ color: '#F0F4FF' }}>DataForge AI</p>
        <p className="text-xs" style={{ color: 'rgba(136,146,176,0.5)' }}>Loading your workspace…</p>
        <div className="flex gap-1 justify-center mt-4">
          {[0,1,2].map(i => (
            <div key={i} className="w-1.5 h-1.5 rounded-full"
              style={{
                background: '#10B981',
                animation: `fadeUp 0.8s ease-in-out ${i * 0.2}s infinite alternate`,
                opacity: 0.4,
              }}/>
          ))}
        </div>
      </div>
    </div>
  )

  if (!user) return <Navigate to="/login" replace />

  return (
    <div className="flex h-screen overflow-hidden" style={{ background: '#020408' }}>
      <Sidebar />
      <main className="flex-1 overflow-y-auto relative" style={{
        background: 'transparent',
        backgroundImage: 'radial-gradient(ellipse 60% 40% at 70% 20%, rgba(16,185,129,0.05) 0%, transparent 60%), radial-gradient(ellipse 40% 30% at 30% 80%, rgba(5,150,105,0.04) 0%, transparent 60%)',
      }}>
        {/* Subtle grid */}
        <div className="absolute inset-0 pointer-events-none" style={{
          backgroundImage: 'radial-gradient(rgba(16,185,129,0.04) 1px, transparent 1px)',
          backgroundSize: '32px 32px',
        }}/>
        <div className="relative z-10">
          <Outlet />
        </div>
      </main>
    </div>
  )
}
