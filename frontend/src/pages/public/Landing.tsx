import { Link } from 'react-router-dom'
import { ArrowRight, CheckCircle, Zap, BarChart3, Shield, Brain, TrendingUp, History, Star, Sparkles } from 'lucide-react'

const FEATURES = [
  { icon:Shield,     c:'#F43F5E', g:'rgba(244,63,94,0.15)',    title:'Zero Data Leakage',    desc:'SMOTE inside imblearn Pipeline. Preprocessing fitted on training folds only. Test data never touched.' },
  { icon:BarChart3,  c:'#06B6D4', g:'rgba(6,182,212,0.15)',    title:'Real Metrics Only',     desc:'Every metric from cross-validation. No fabricated scores, no post-hoc adjustments, ever.' },
  { icon:Brain,      c:'#8B5CF6', g:'rgba(139,92,246,0.15)',   title:'SHAP Explainability',   desc:'Feature importance via SHAP or tree importance. Every decision explained in plain language.' },
  { icon:TrendingUp, c:'#6366F1', g:'rgba(99,102,241,0.15)',   title:'Adaptive Optimization', desc:'Pipeline candidates generated based on your actual dataset fingerprint — not generic defaults.' },
  { icon:History,    c:'#F59E0B', g:'rgba(245,158,11,0.15)',   title:'Experiment Tracking',   desc:'Full history of every run. Compare experiments, rename, delete, and download PDF reports.' },
  { icon:Star,       c:'#10B981', g:'rgba(16,185,129,0.15)',   title:'Historical Learning',   desc:'Learns from past experiments to prioritize strategies that worked on similar datasets.' },
]

const STEPS = [
  { n:'01', label:'Upload CSV',      c:'#06B6D4' },
  { n:'02', label:'Auto Profile',    c:'#6366F1' },
  { n:'03', label:'Health Score',    c:'#10B981' },
  { n:'04', label:'Risk Detection',  c:'#F43F5E' },
  { n:'05', label:'Auto Optimize',   c:'#8B5CF6' },
  { n:'06', label:'SHAP Explain',    c:'#F59E0B' },
  { n:'07', label:'Predict & Export',c:'#10B981' },
]

function HeroIllustration() {
  return (
    <svg viewBox="0 0 560 380" fill="none" xmlns="http://www.w3.org/2000/svg" className="w-full">
      <defs>
        <radialGradient id="bg-glow" cx="50%" cy="50%" r="50%">
          <stop offset="0%" stopColor="rgba(99,102,241,0.08)"/>
          <stop offset="100%" stopColor="transparent"/>
        </radialGradient>
        <linearGradient id="card-grad" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor="rgba(14,18,32,0.9)"/>
          <stop offset="100%" stopColor="rgba(14,18,32,0.7)"/>
        </linearGradient>
        <linearGradient id="bar1" x1="0" y1="0" x2="1" y2="0"><stop offset="0%" stopColor="#059669"/><stop offset="100%" stopColor="#10B981"/></linearGradient>
        <linearGradient id="bar2" x1="0" y1="0" x2="1" y2="0"><stop offset="0%" stopColor="#0891B2"/><stop offset="100%" stopColor="#06B6D4"/></linearGradient>
        <linearGradient id="gauge" x1="0" y1="0" x2="1" y2="0"><stop offset="0%" stopColor="#10B981"/><stop offset="100%" stopColor="#06B6D4"/></linearGradient>
        <linearGradient id="score-bar" x1="0" y1="0" x2="1" y2="0"><stop offset="0%" stopColor="#10B981"/><stop offset="100%" stopColor="#06B6D4"/></linearGradient>
        <filter id="glow-filter"><feGaussianBlur stdDeviation="3" result="blur"/><feMerge><feMergeNode in="blur"/><feMergeNode in="SourceGraphic"/></feMerge></filter>
      </defs>

      {/* Background */}
      <rect width="560" height="380" rx="20" fill="#06080F"/>
      <rect width="560" height="380" rx="20" fill="url(#bg-glow)"/>
      {/* Grid dots */}
      {Array.from({length:12},(_,row)=>Array.from({length:18},(_,col)=>(
        <circle key={`${row}-${col}`} cx={col*32+8} cy={row*32+8} r="0.8" fill="rgba(99,102,241,0.08)"/>
      )))}

      {/* Sidebar */}
      <rect x="0" y="0" width="120" height="380" rx="20" fill="rgba(6,8,15,0.9)"/>
      <rect x="120" y="0" width="1" height="380" fill="rgba(255,255,255,0.04)"/>
      {/* Logo */}
      <rect x="14" y="14" width="34" height="34" rx="10" fill="url(#bar1)"/>
      <path d="M31 22 L31 38 M25 28 L37 28" stroke="white" strokeWidth="2.5" strokeLinecap="round"/>
      <text x="56" y="28" fill="#F0F4FF" fontSize="8" fontFamily="Inter" fontWeight="800">DataForge</text>
      <text x="56" y="38" fill="rgba(165,180,252,0.5)" fontSize="6" fontFamily="Inter" fontWeight="600" letterSpacing="1">AI PLATFORM</text>
      {/* Nav items */}
      {[['Dashboard','#10B981',true],['Datasets','#06B6D4',false],['Optimize','#34D399',false],['Experiments','#F59E0B',false],['Reports','#F43F5E',false]].map(([l,c,active],i)=>(
        <g key={i}>
          <rect x="10" y={68+i*26} width="100" height="20" rx="7"
            fill={active?`${c}15`:'transparent'} stroke={active?`${c}30`:'transparent'} strokeWidth="1"/>
          <circle cx="22" cy={78+i*26} r="3" fill={active?c as string:'rgba(255,255,255,0.15)'}/>
          <text x="32" y={82+i*26} fill={active?c as string:'rgba(255,255,255,0.25)'} fontSize="7.5" fontFamily="Inter" fontWeight={active?'600':'400'}>{l as string}</text>
          {active && <circle cx="108" cy={78+i*26} r="2" fill={c as string}/>}
        </g>
      ))}

      {/* Main area */}
      {/* Top bar */}
      <rect x="130" y="12" width="418" height="30" rx="8" fill="rgba(14,18,32,0.6)"/>
      <text x="144" y="31" fill="rgba(255,255,255,0.3)" fontSize="8" fontFamily="Inter">Dashboard</text>
      <rect x="468" y="17" width="72" height="20" rx="7" fill="url(#bar1)"/>
      <text x="504" y="30" textAnchor="middle" fill="white" fontSize="7.5" fontFamily="Inter" fontWeight="600">+ Upload</text>

      {/* Stat cards */}
      {[[130,54,'Datasets','12','#06B6D4'],[240,54,'Experiments','47','#34D399'],[350,54,'Best Score','0.934','#10B981'],[460,54,'Avg Gain','+0.12','#6EE7B7']].map(([x,y,l,v,c],i)=>(
        <g key={i}>
          <rect x={x as number} y={y as number} width="100" height="52" rx="12" fill="url(#card-grad)" stroke={`${c}20`} strokeWidth="1"/>
          <rect x={x as number} y={y as number} width="100" height="2" rx="1" fill={c as string} opacity="0.7"/>
          <text x={(x as number)+12} y={(y as number)+20} fill="rgba(255,255,255,0.3)" fontSize="7" fontFamily="Inter">{l as string}</text>
          <text x={(x as number)+12} y={(y as number)+40} fill={c as string} fontSize="16" fontFamily="Inter" fontWeight="800">{v as string}</text>
        </g>
      ))}

      {/* Pipeline leaderboard */}
      <rect x="130" y="120" width="250" height="148" rx="12" fill="url(#card-grad)" stroke="rgba(255,255,255,0.05)" strokeWidth="1"/>
      <rect x="130" y="120" width="250" height="2" rx="1" fill="url(#bar1)" opacity="0.6"/>
      <text x="142" y="140" fill="rgba(255,255,255,0.35)" fontSize="7.5" fontFamily="Inter" fontWeight="700" letterSpacing="0.8">PIPELINE LEADERBOARD</text>
      {[['RF + SMOTE',0.934,'#10B981',true],['XGBoost',0.891,'#34D399',false],['LogReg',0.867,'#06B6D4',false],['GradBoost',0.843,'#38BDF8',false],['DecisionTree',0.801,'rgba(136,146,176,0.5)',false]].map(([name,val,color,best],i)=>(
        <g key={i}>
          {best && <rect x="142" y={148+i*22} width={(val as number)*200} height="14" rx="4" fill={`${color}08`}/>}
          <rect x="142" y={148+i*22} width={(val as number)*200} height="14" rx="4" fill={color as string} opacity={best?0.6:0.25}/>
          <text x="148" y={159+i*22} fill={best?'#F0F4FF':'rgba(255,255,255,0.4)'} fontSize="7.5" fontFamily="Inter" fontWeight={best?'700':'400'}>{best?'🏆 ':''}{name as string}</text>
          <text x="336" y={159+i*22} fill={color as string} fontSize="7.5" fontFamily="Inter" fontWeight="600">{(val as number).toFixed(3)}</text>
        </g>
      ))}

      {/* Health gauge */}
      <rect x="392" y="120" width="156" height="148" rx="12" fill="url(#card-grad)" stroke="rgba(99,102,241,0.15)" strokeWidth="1"/>
      <rect x="392" y="120" width="156" height="2" rx="1" fill="url(#gauge)" opacity="0.6"/>
      <text x="404" y="140" fill="rgba(255,255,255,0.35)" fontSize="7.5" fontFamily="Inter" fontWeight="700" letterSpacing="0.8">HEALTH SCORE</text>
      <circle cx="470" cy="196" r="40" fill="none" stroke="rgba(255,255,255,0.04)" strokeWidth="10"/>
      <circle cx="470" cy="196" r="40" fill="none" stroke="url(#gauge)" strokeWidth="8"
        strokeDasharray="220" strokeDashoffset="30" strokeLinecap="round" transform="rotate(-90 470 196)" filter="url(#glow-filter)"/>
      <text x="470" y="191" textAnchor="middle" fill="#F0F4FF" fontSize="20" fontFamily="Inter" fontWeight="900">86</text>
      <text x="470" y="205" textAnchor="middle" fill="rgba(255,255,255,0.25)" fontSize="8" fontFamily="Inter">/100</text>
      <text x="470" y="220" textAnchor="middle" fill="#A5B4FC" fontSize="8" fontFamily="Inter" fontWeight="700">Grade B+</text>
      <text x="470" y="234" textAnchor="middle" fill="rgba(255,255,255,0.2)" fontSize="7" fontFamily="Inter">ML Ready</text>

      {/* SHAP bar */}
      <rect x="130" y="280" width="418" height="84" rx="12" fill="url(#card-grad)" stroke="rgba(255,255,255,0.04)" strokeWidth="1"/>
      <rect x="130" y="280" width="418" height="2" rx="1" fill="url(#bar2)" opacity="0.5"/>
      <text x="142" y="300" fill="rgba(255,255,255,0.35)" fontSize="7.5" fontFamily="Inter" fontWeight="700" letterSpacing="0.8">SHAP FEATURE IMPORTANCE</text>
      {[['journey_duration',0.91,'#10B981'],['ticket_class',0.74,'#34D399'],['distance',0.61,'#06B6D4'],['age',0.43,'#F59E0B']].map(([feat,val,c],i)=>(
        <g key={i}>
          <text x="142" y={(316+i*16) as number} fill="rgba(255,255,255,0.35)" fontSize="7" fontFamily="Inter">{feat as string}</text>
          <rect x="230" y={(307+i*16) as number} width="260" height="10" rx="3" fill="rgba(255,255,255,0.03)"/>
          <rect x="230" y={(307+i*16) as number} width={(val as number)*260} height="10" rx="3" fill={c as string} opacity="0.6"/>
          <text x={(236+(val as number)*260) as number} y={(316+i*16) as number} fill={c as string} fontSize="7" fontFamily="Inter" fontWeight="700">{(val as number).toFixed(2)}</text>
        </g>
      ))}
    </svg>
  )
}

export function Landing() {
  return (
    <div className="min-h-screen" style={{
      background: '#020408',
      backgroundImage: 'radial-gradient(ellipse 100% 60% at 50% -20%, rgba(99,102,241,0.15) 0%, transparent 60%), radial-gradient(ellipse 60% 40% at 80% 100%, rgba(139,92,246,0.1) 0%, transparent 60%)',
    }}>
      {/* Grid overlay */}
      <div className="fixed inset-0 pointer-events-none" style={{
        backgroundImage: 'radial-gradient(rgba(99,102,241,0.04) 1px, transparent 1px)',
        backgroundSize: '32px 32px',
      }}/>

      {/* Nav */}
      <header className="sticky top-0 z-50" style={{
        background: 'rgba(2,4,8,0.8)',
        backdropFilter: 'blur(24px)',
        borderBottom: '1px solid rgba(255,255,255,0.04)',
      }}>
        <div className="absolute bottom-0 left-0 right-0 h-px"
          style={{background:'linear-gradient(90deg,transparent,rgba(99,102,241,0.4),rgba(139,92,246,0.4),transparent)'}}/>
        <div className="max-w-7xl mx-auto px-6 h-16 flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="w-8 h-8 rounded-xl flex items-center justify-center animate-glow-pulse"
              style={{background:'linear-gradient(135deg,#4F46E5,#8B5CF6)', boxShadow:'0 0 20px rgba(99,102,241,0.4)'}}>
              <Zap className="w-4 h-4 text-white"/>
            </div>
            <span className="font-black text-sm tracking-tight" style={{color:'#F0F4FF'}}>
              DataForge{' '}
              <span style={{background:'linear-gradient(135deg,#A5B4FC,#C4B5FD)',WebkitBackgroundClip:'text',WebkitTextFillColor:'transparent',backgroundClip:'text'}}>AI</span>
            </span>
          </div>
          <div className="flex items-center gap-3">
            <Link to="/login" className="text-sm font-medium transition-opacity hover:opacity-70" style={{color:'rgba(136,146,176,0.7)'}}>Sign in</Link>
            <Link to="/register" className="btn-primary text-xs py-2 px-4">Get Started <ArrowRight className="w-3.5 h-3.5"/></Link>
          </div>
        </div>
      </header>

      {/* Hero */}
      <section className="max-w-7xl mx-auto px-6 pt-24 pb-16 relative">
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-16 items-center">
          <div className="animate-fade-up">
            <div className="inline-flex items-center gap-2 px-3 py-1.5 rounded-full text-xs font-semibold mb-8"
              style={{background:'rgba(99,102,241,0.1)',border:'1px solid rgba(99,102,241,0.25)',color:'#A5B4FC'}}>
              <Sparkles className="w-3 h-3"/>Adaptive AutoML Platform
            </div>
            <h1 className="text-5xl md:text-6xl font-black leading-[1.08] mb-6 tracking-tight" style={{color:'#F0F4FF'}}>
              Forge Better Data.{' '}
              <span style={{
                background:'linear-gradient(135deg,#A5B4FC 0%,#C4B5FD 40%,#67E8F9 100%)',
                WebkitBackgroundClip:'text',WebkitTextFillColor:'transparent',backgroundClip:'text',
              }}>Build Better Models.</span>
            </h1>
            <p className="text-base leading-relaxed mb-10 max-w-lg" style={{color:'rgba(136,146,176,0.8)'}}>
              Upload a CSV → auto-profile → detect ML risks → find the best preprocessing pipeline via cross-validation → predict on new data. End-to-end in minutes.
            </p>
            <div className="flex flex-wrap gap-3 mb-10">
              <Link to="/register" className="btn-primary px-7 py-3 text-sm">
                Start Free — No Setup <ArrowRight className="w-4 h-4"/>
              </Link>
              <Link to="/login" className="btn-secondary px-6 py-3 text-sm">Sign In</Link>
            </div>
            <div className="flex flex-wrap gap-5 text-xs" style={{color:'rgba(136,146,176,0.5)'}}>
              {['Real CV metrics only','SHAP explainability','Zero data leakage','SQLite built-in'].map(t=>(
                <span key={t} className="flex items-center gap-1.5">
                  <CheckCircle className="w-3.5 h-3.5" style={{color:'#10B981'}}/>{t}
                </span>
              ))}
            </div>
          </div>
          <div className="animate-float relative">
            {/* Glow behind illustration */}
            <div className="absolute -inset-8 rounded-3xl pointer-events-none"
              style={{background:'radial-gradient(ellipse at center, rgba(99,102,241,0.12) 0%, transparent 70%)', filter:'blur(20px)'}}/>
            <div className="rounded-2xl overflow-hidden relative"
              style={{border:'1px solid rgba(99,102,241,0.2)', boxShadow:'0 0 80px rgba(99,102,241,0.12), 0 0 40px rgba(139,92,246,0.08), inset 0 1px 0 rgba(255,255,255,0.05)'}}>
              <HeroIllustration/>
            </div>
          </div>
        </div>
      </section>

      {/* Stats bar */}
      <section className="py-12 relative" style={{borderTop:'1px solid rgba(255,255,255,0.04)',borderBottom:'1px solid rgba(255,255,255,0.04)',background:'rgba(6,8,15,0.6)',backdropFilter:'blur(12px)'}}>
        <div className="max-w-5xl mx-auto px-6 grid grid-cols-2 md:grid-cols-4 gap-8 text-center">
          {[
            {v:'8+',    l:'Pipelines Evaluated',    c:'#6366F1'},
            {v:'SHAP',  l:'Explainability Built-in', c:'#8B5CF6'},
            {v:'7',     l:'ML Models Benchmarked',   c:'#06B6D4'},
            {v:'Zero',  l:'Fabricated Metrics',      c:'#10B981'},
          ].map(s=>(
            <div key={s.v} className="group">
              <p className="text-3xl font-black mb-1 transition-all duration-300 group-hover:scale-110"
                style={{color:s.c, textShadow:`0 0 20px ${s.c}40`}}>{s.v}</p>
              <p className="text-xs" style={{color:'rgba(136,146,176,0.4)'}}>{s.l}</p>
            </div>
          ))}
        </div>
      </section>

      {/* Pipeline flow */}
      <section className="py-20 px-6">
        <div className="max-w-5xl mx-auto text-center">
          <p className="text-xs font-bold uppercase tracking-[0.2em] mb-3" style={{color:'rgba(165,180,252,0.5)'}}>End-to-End Pipeline</p>
          <h2 className="text-3xl font-black mb-12" style={{color:'#F0F4FF'}}>From Raw CSV to Deployed Model</h2>
          <div className="flex flex-wrap justify-center items-center gap-3">
            {STEPS.map((s,i,arr)=>(
              <div key={s.n} className="flex items-center gap-3">
                <div className="flex flex-col items-center gap-2 group cursor-default">
                  <div className="w-10 h-10 rounded-xl flex items-center justify-center text-xs font-black text-white transition-all duration-300 group-hover:scale-110"
                    style={{background:`${s.c}18`,border:`1px solid ${s.c}35`,color:s.c,boxShadow:`0 0 16px ${s.c}20`}}>
                    {s.n}
                  </div>
                  <span className="text-[10px] font-semibold whitespace-nowrap" style={{color:`${s.c}90`}}>{s.label}</span>
                </div>
                {i<arr.length-1&&(
                  <div className="w-6 h-px mb-4 flex-shrink-0" style={{background:'rgba(255,255,255,0.08)'}}/>
                )}
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Features */}
      <section className="py-20 px-6" style={{background:'rgba(6,8,15,0.4)'}}>
        <div className="max-w-7xl mx-auto">
          <div className="text-center mb-14">
            <p className="text-xs font-bold uppercase tracking-[0.2em] mb-3" style={{color:'rgba(165,180,252,0.5)'}}>ML Integrity First</p>
            <h2 className="text-3xl font-black mb-3" style={{color:'#F0F4FF'}}>Built on Real Science</h2>
            <p className="max-w-xl mx-auto text-sm" style={{color:'rgba(136,146,176,0.6)'}}>Every feature grounded in actual statistical analysis — no fabricated results, ever.</p>
          </div>
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
            {FEATURES.map(({icon:Icon,c,g,title,desc})=>(
              <div key={title}
                className="rounded-2xl p-6 group transition-all duration-300 relative overflow-hidden cursor-default"
                style={{background:'rgba(14,18,32,0.6)',backdropFilter:'blur(16px)',border:`1px solid ${c}12`}}
                onMouseEnter={e=>{e.currentTarget.style.border=`1px solid ${c}30`;e.currentTarget.style.boxShadow=`0 8px 40px ${c}10`;e.currentTarget.style.transform='translateY(-2px)'}}
                onMouseLeave={e=>{e.currentTarget.style.border=`1px solid ${c}12`;e.currentTarget.style.boxShadow='';e.currentTarget.style.transform=''}}>
                <div className="absolute top-0 left-0 right-0 h-px transition-opacity duration-300"
                  style={{background:`linear-gradient(90deg,transparent,${c}50,transparent)`,opacity:0}}
                  ref={el=>{if(el){const p=el.parentElement;p?.addEventListener('mouseenter',()=>{el.style.opacity='1'});p?.addEventListener('mouseleave',()=>{el.style.opacity='0'})}}}/>
                <div className="w-10 h-10 rounded-xl flex items-center justify-center mb-4"
                  style={{background:g,border:`1px solid ${c}25`}}>
                  <Icon className="w-5 h-5" style={{color:c}}/>
                </div>
                <h3 className="text-sm font-bold mb-2" style={{color:'#F0F4FF'}}>{title}</h3>
                <p className="text-xs leading-relaxed" style={{color:'rgba(136,146,176,0.6)'}}>{desc}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* CTA */}
      <section className="py-24 px-6 relative overflow-hidden">
        <div className="absolute inset-0 pointer-events-none"
          style={{background:'radial-gradient(ellipse 60% 80% at 50% 50%, rgba(99,102,241,0.08) 0%, transparent 70%)'}}/>
        <div className="max-w-2xl mx-auto text-center relative">
          <div className="relative inline-block mb-8">
            <div className="w-20 h-20 rounded-3xl flex items-center justify-center mx-auto animate-glow-pulse"
              style={{background:'linear-gradient(135deg,#4F46E5,#8B5CF6)',boxShadow:'0 0 60px rgba(99,102,241,0.4)'}}>
              <Zap className="w-10 h-10 text-white"/>
            </div>
            <div className="absolute inset-0 rounded-3xl animate-pulse-ring"
              style={{border:'1px solid rgba(99,102,241,0.4)'}}/>
          </div>
          <h2 className="text-4xl font-black mb-4" style={{color:'#F0F4FF'}}>Ready to forge better data?</h2>
          <p className="text-base mb-10 max-w-md mx-auto" style={{color:'rgba(136,146,176,0.6)'}}>
            No cloud setup. No MongoDB. Upload a CSV and get a complete ML readiness analysis in seconds.
          </p>
          <div className="flex flex-wrap gap-3 justify-center">
            <Link to="/register" className="btn-primary px-8 py-3 text-sm">Get Started Free <ArrowRight className="w-4 h-4"/></Link>
            <Link to="/login" className="btn-secondary px-6 py-3 text-sm">Sign In</Link>
          </div>
        </div>
      </section>

      {/* Footer */}
      <footer style={{borderTop:'1px solid rgba(255,255,255,0.04)',background:'rgba(2,4,8,0.8)'}}>
        <div className="absolute top-0 left-0 right-0 h-px"
          style={{background:'linear-gradient(90deg,transparent,rgba(99,102,241,0.3),rgba(139,92,246,0.3),transparent)'}}/>
        <div className="max-w-7xl mx-auto px-6 py-8 flex flex-col md:flex-row items-center justify-between gap-4">
          <div className="flex items-center gap-2.5">
            <div className="w-7 h-7 rounded-lg flex items-center justify-center"
              style={{background:'linear-gradient(135deg,#4F46E5,#8B5CF6)'}}>
              <Zap className="w-3.5 h-3.5 text-white"/>
            </div>
            <span className="text-sm font-black" style={{color:'#F0F4FF'}}>DataForge <span style={{background:'linear-gradient(135deg,#A5B4FC,#C4B5FD)',WebkitBackgroundClip:'text',WebkitTextFillColor:'transparent',backgroundClip:'text'}}>AI</span></span>
          </div>
          <p className="text-xs" style={{color:'rgba(136,146,176,0.3)'}}>FastAPI · React · scikit-learn · SQLite · SHAP</p>
          <div className="flex gap-5 text-xs" style={{color:'rgba(136,146,176,0.4)'}}>
            <Link to="/login" className="hover:opacity-70 transition-opacity">Sign In</Link>
            <Link to="/register" className="hover:opacity-70 transition-opacity">Register</Link>
          </div>
        </div>
      </footer>
    </div>
  )
}
