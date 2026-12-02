import { useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { Zap, Mail, Lock, Eye, EyeOff, TrendingUp } from 'lucide-react'
import { authApi } from '../../services/api'
import { useAuth } from '../../hooks/useAuth'
import { Alert } from '../../components/ui/Alert'
import { Spinner } from '../../components/ui/Spinner'

export function Login() {
  const { login } = useAuth(); const navigate = useNavigate()
  const [form, setForm] = useState({ email:'', password:'' })
  const [showPass, setShowPass] = useState(false)
  const [error, setError] = useState(''); const [loading, setLoading] = useState(false)

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault(); setError(''); setLoading(true)
    try { const r = await authApi.login(form); login(r.data.access_token, r.data.user); navigate('/app/dashboard') }
    catch (err: unknown) { setError((err as {response?:{data?:{detail?:string}}})?.response?.data?.detail || 'Invalid credentials.') }
    finally { setLoading(false) }
  }

  return (
    <div className="min-h-screen flex" style={{
      background: '#020408',
      backgroundImage: 'radial-gradient(ellipse 80% 60% at 20% -10%, rgba(99,102,241,0.12) 0%, transparent 60%), radial-gradient(ellipse 60% 40% at 80% 110%, rgba(139,92,246,0.1) 0%, transparent 60%)',
    }}>
      {/* Grid */}
      <div className="fixed inset-0 pointer-events-none" style={{backgroundImage:'radial-gradient(rgba(99,102,241,0.04) 1px, transparent 1px)',backgroundSize:'32px 32px'}}/>

      {/* Left panel */}
      <div className="hidden lg:flex flex-col justify-center px-14 w-[46%] relative" style={{borderRight:'1px solid rgba(255,255,255,0.04)'}}>
        <div className="absolute inset-0 pointer-events-none" style={{background:'radial-gradient(ellipse 80% 60% at 30% 40%, rgba(99,102,241,0.06) 0%, transparent 70%)'}}/>
        <div className="max-w-md relative">
          <div className="flex items-center gap-3 mb-12">
            <div className="relative">
              <div className="w-10 h-10 rounded-xl flex items-center justify-center animate-glow-pulse"
                style={{background:'linear-gradient(135deg,#4F46E5,#8B5CF6)',boxShadow:'0 0 24px rgba(99,102,241,0.4)'}}>
                <Zap className="w-5 h-5 text-white"/>
              </div>
              <div className="absolute inset-0 rounded-xl animate-pulse-ring" style={{border:'1px solid rgba(99,102,241,0.4)'}}/>
            </div>
            <div>
              <p className="font-black text-sm" style={{color:'#F0F4FF'}}>DataForge AI</p>
              <p className="text-[9px] tracking-[0.2em] font-semibold" style={{color:'rgba(165,180,252,0.4)'}}>ML PLATFORM</p>
            </div>
          </div>

          <h2 className="text-3xl font-black mb-3 leading-tight" style={{color:'#F0F4FF'}}>
            Forge better data.<br/>
            <span style={{background:'linear-gradient(135deg,#A5B4FC,#C4B5FD,#67E8F9)',WebkitBackgroundClip:'text',WebkitTextFillColor:'transparent',backgroundClip:'text'}}>
              Build better models.
            </span>
          </h2>
          <p className="text-sm leading-relaxed mb-10" style={{color:'rgba(136,146,176,0.6)'}}>
            Upload → Profile → Diagnose → Optimize → Explain → Predict
          </p>

          <div className="space-y-3 mb-10">
            {[
              ['Dataset fingerprinting & Health Score','#06B6D4'],
              ['Adaptive pipeline generation & cross-validation','#6366F1'],
              ['SHAP explainability — no black boxes','#8B5CF6'],
              ['Predict on new data & export .pkl model','#10B981'],
            ].map(([t,c])=>(
              <div key={t} className="flex items-center gap-3 text-sm" style={{color:'rgba(136,146,176,0.7)'}}>
                <div className="w-1.5 h-1.5 rounded-full flex-shrink-0" style={{background:c,boxShadow:`0 0 6px ${c}`}}/>
                {t}
              </div>
            ))}
          </div>

          {/* Mini chart */}
          <div className="rounded-2xl p-5 relative overflow-hidden"
            style={{background:'rgba(14,18,32,0.6)',backdropFilter:'blur(16px)',border:'1px solid rgba(99,102,241,0.15)'}}>
            <div className="absolute top-0 left-0 right-0 h-px" style={{background:'linear-gradient(90deg,transparent,rgba(99,102,241,0.5),transparent)'}}/>
            <div className="flex items-center gap-2 mb-4">
              <TrendingUp className="w-4 h-4" style={{color:'#6366F1'}}/>
              <p className="text-xs font-semibold" style={{color:'#A5B4FC'}}>Pipeline Performance</p>
            </div>
            <div className="flex items-end gap-1.5 h-14">
              {[0.62,0.71,0.68,0.81,0.74,0.87,0.79,0.89,0.84,0.934].map((h,i)=>(
                <div key={i} className="flex-1 rounded-t transition-all"
                  style={{
                    height:`${h*100}%`,
                    background: i===9 ? 'linear-gradient(180deg,#6366F1,#8B5CF6)' : i>=7 ? 'rgba(99,102,241,0.3)' : 'rgba(255,255,255,0.05)',
                    boxShadow: i===9 ? '0 0 12px rgba(99,102,241,0.5)' : 'none',
                  }}/>
              ))}
            </div>
            <p className="text-[10px] mt-3" style={{color:'rgba(136,146,176,0.4)'}}>Best pipeline: F1 = 0.934 · 5-fold cross-validated</p>
          </div>
        </div>
      </div>

      {/* Form */}
      <div className="flex-1 flex items-center justify-center p-8 relative">
        <div className="w-full max-w-sm animate-fade-up">
          {/* Mobile logo */}
          <div className="flex items-center gap-2.5 mb-8 lg:hidden">
            <div className="w-8 h-8 rounded-xl flex items-center justify-center"
              style={{background:'linear-gradient(135deg,#4F46E5,#8B5CF6)'}}>
              <Zap className="w-4 h-4 text-white"/>
            </div>
            <span className="font-black text-sm" style={{color:'#F0F4FF'}}>DataForge AI</span>
          </div>

          <h1 className="text-2xl font-black mb-1" style={{color:'#F0F4FF'}}>Welcome back</h1>
          <p className="text-sm mb-8" style={{color:'rgba(136,146,176,0.5)'}}>Sign in to your workspace</p>

          {error && <div className="mb-5"><Alert type="error" message={error} dismissible/></div>}

          <form onSubmit={handleSubmit} className="space-y-4">
            <div>
              <label className="label">Email Address</label>
              <div className="relative">
                <Mail className="absolute left-3.5 top-1/2 -translate-y-1/2 w-4 h-4" style={{color:'rgba(136,146,176,0.4)'}}/>
                <input type="email" className="input pl-10" placeholder="you@example.com"
                  value={form.email} onChange={e=>setForm({...form,email:e.target.value})}
                  autoComplete="email" required autoFocus/>
              </div>
            </div>
            <div>
              <label className="label">Password</label>
              <div className="relative">
                <Lock className="absolute left-3.5 top-1/2 -translate-y-1/2 w-4 h-4" style={{color:'rgba(136,146,176,0.4)'}}/>
                <input type={showPass?'text':'password'} className="input pl-10 pr-10" placeholder="••••••••"
                  value={form.password} onChange={e=>setForm({...form,password:e.target.value})}
                  autoComplete="current-password" required/>
                <button type="button" onClick={()=>setShowPass(!showPass)}
                  className="absolute right-3.5 top-1/2 -translate-y-1/2 transition-opacity hover:opacity-80"
                  style={{color:'rgba(136,146,176,0.4)'}}>
                  {showPass?<EyeOff className="w-4 h-4"/>:<Eye className="w-4 h-4"/>}
                </button>
              </div>
            </div>
            <button type="submit" disabled={loading} className="btn-primary w-full justify-center py-3 mt-2">
              {loading ? <Spinner size="sm"/> : 'Sign in to DataForge AI'}
            </button>
          </form>

          <div className="mt-6 pt-6 text-center" style={{borderTop:'1px solid rgba(255,255,255,0.05)'}}>
            <p className="text-sm" style={{color:'rgba(136,146,176,0.5)'}}>
              Don't have an account?{' '}
              <Link to="/register" className="font-semibold transition-opacity hover:opacity-80"
                style={{color:'#A5B4FC'}}>Create one free</Link>
            </p>
          </div>
        </div>
      </div>
    </div>
  )
}
