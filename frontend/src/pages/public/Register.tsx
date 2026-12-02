import { useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { Zap, User, Mail, Lock, Eye, EyeOff, ArrowRight } from 'lucide-react'
import { authApi } from '../../services/api'
import { useAuth } from '../../hooks/useAuth'
import { Alert } from '../../components/ui/Alert'
import { Spinner } from '../../components/ui/Spinner'

export function Register() {
  const { login } = useAuth(); const navigate = useNavigate()
  const [form, setForm] = useState({ name:'', email:'', password:'' })
  const [showPass, setShowPass] = useState(false)
  const [error, setError] = useState(''); const [loading, setLoading] = useState(false)

  const pwChecks = [
    { label:'At least 8 characters', ok: form.password.length >= 8 },
    { label:'Contains a number',     ok: /\d/.test(form.password) },
  ]

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault(); setError(''); setLoading(true)
    try { const r = await authApi.register(form); login(r.data.access_token, r.data.user); navigate('/app/dashboard') }
    catch (err: unknown) { setError((err as {response?:{data?:{detail?:string}}})?.response?.data?.detail || 'Registration failed.') }
    finally { setLoading(false) }
  }

  return (
    <div className="min-h-screen flex items-center justify-center p-6" style={{
      background: '#020408',
      backgroundImage: 'radial-gradient(ellipse 80% 60% at 50% -10%, rgba(99,102,241,0.14) 0%, transparent 60%), radial-gradient(ellipse 60% 40% at 80% 110%, rgba(139,92,246,0.1) 0%, transparent 60%)',
    }}>
      <div className="fixed inset-0 pointer-events-none" style={{backgroundImage:'radial-gradient(rgba(99,102,241,0.04) 1px, transparent 1px)',backgroundSize:'32px 32px'}}/>

      <div className="w-full max-w-md animate-fade-up relative">
        {/* Logo */}
        <div className="flex items-center justify-center gap-3 mb-8">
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

        {/* Card */}
        <div className="rounded-2xl p-8 relative overflow-hidden"
          style={{background:'rgba(14,18,32,0.7)',backdropFilter:'blur(24px)',border:'1px solid rgba(99,102,241,0.15)',boxShadow:'0 0 60px rgba(99,102,241,0.08), inset 0 1px 0 rgba(255,255,255,0.04)'}}>
          <div className="absolute top-0 left-0 right-0 h-px"
            style={{background:'linear-gradient(90deg,transparent,rgba(99,102,241,0.5),rgba(139,92,246,0.5),transparent)'}}/>

          <h1 className="text-xl font-black mb-1" style={{color:'#F0F4FF'}}>Create your account</h1>
          <p className="text-sm mb-7" style={{color:'rgba(136,146,176,0.5)'}}>Free forever — no credit card required</p>

          {error && <div className="mb-5"><Alert type="error" message={error} dismissible/></div>}

          <form onSubmit={handleSubmit} className="space-y-4">
            {[
              {label:'Full Name',      type:'text',  key:'name',     icon:User, placeholder:'Your name',        auto:'name'},
              {label:'Email Address',  type:'email', key:'email',    icon:Mail, placeholder:'you@example.com',  auto:'email'},
            ].map(f=>(
              <div key={f.key}>
                <label className="label">{f.label}</label>
                <div className="relative">
                  <f.icon className="absolute left-3.5 top-1/2 -translate-y-1/2 w-4 h-4" style={{color:'rgba(136,146,176,0.4)'}}/>
                  <input type={f.type} className="input pl-10" placeholder={f.placeholder}
                    value={(form as Record<string,string>)[f.key]}
                    onChange={e=>setForm({...form,[f.key]:e.target.value})}
                    autoComplete={f.auto} required autoFocus={f.key==='name'}/>
                </div>
              </div>
            ))}

            <div>
              <label className="label">Password</label>
              <div className="relative">
                <Lock className="absolute left-3.5 top-1/2 -translate-y-1/2 w-4 h-4" style={{color:'rgba(136,146,176,0.4)'}}/>
                <input type={showPass?'text':'password'} className="input pl-10 pr-10" placeholder="Min 8 characters"
                  value={form.password} onChange={e=>setForm({...form,password:e.target.value})}
                  autoComplete="new-password" required minLength={8}/>
                <button type="button" onClick={()=>setShowPass(!showPass)}
                  className="absolute right-3.5 top-1/2 -translate-y-1/2 transition-opacity hover:opacity-80"
                  style={{color:'rgba(136,146,176,0.4)'}}>
                  {showPass?<EyeOff className="w-4 h-4"/>:<Eye className="w-4 h-4"/>}
                </button>
              </div>
              {form.password.length > 0 && (
                <div className="mt-2 space-y-1">
                  {pwChecks.map(c=>(
                    <div key={c.label} className="flex items-center gap-1.5 text-xs transition-colors"
                      style={{color: c.ok ? '#6EE7B7' : 'rgba(136,146,176,0.4)'}}>
                      <div className="w-2.5 h-2.5 rounded-full flex-shrink-0 transition-all"
                        style={{background: c.ok ? '#10B981' : 'rgba(136,146,176,0.2)', boxShadow: c.ok ? '0 0 6px rgba(16,185,129,0.5)' : 'none'}}/>
                      {c.label}
                    </div>
                  ))}
                </div>
              )}
            </div>

            <button type="submit" disabled={loading} className="btn-primary w-full justify-center py-3 mt-2">
              {loading ? <Spinner size="sm"/> : <><span>Create account</span><ArrowRight className="w-4 h-4"/></>}
            </button>
          </form>

          <div className="mt-6 pt-6 text-center" style={{borderTop:'1px solid rgba(255,255,255,0.05)'}}>
            <p className="text-sm" style={{color:'rgba(136,146,176,0.5)'}}>
              Already have an account?{' '}
              <Link to="/login" className="font-semibold transition-opacity hover:opacity-80" style={{color:'#A5B4FC'}}>Sign in</Link>
            </p>
          </div>
        </div>
      </div>
    </div>
  )
}
