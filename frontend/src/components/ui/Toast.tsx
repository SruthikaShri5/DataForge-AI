import { createContext, useContext, useState, useCallback, useEffect } from 'react'
import { CheckCircle, AlertCircle, Info, AlertTriangle, X } from 'lucide-react'

// ── Types ────────────────────────────────────────────────────────────────────
type ToastType = 'success' | 'error' | 'info' | 'warning'
interface Toast { id: string; type: ToastType; message: string; duration?: number }
interface ToastContextValue { toast: (msg: string, type?: ToastType, duration?: number) => void }

// ── Context ──────────────────────────────────────────────────────────────────
const ToastContext = createContext<ToastContextValue>({ toast: () => {} })

const cfg: Record<ToastType, { icon: typeof Info; border: string; bg: string; color: string }> = {
  success: { icon: CheckCircle,   border: 'rgba(20,184,166,0.4)',  bg: 'rgba(20,184,166,0.12)',  color: 'var(--teal-light)'   },
  error:   { icon: AlertCircle,   border: 'rgba(248,113,113,0.4)', bg: 'rgba(248,113,113,0.12)', color: 'var(--coral-light)'  },
  info:    { icon: Info,          border: 'rgba(56,189,248,0.4)',  bg: 'rgba(56,189,248,0.12)',  color: 'var(--sky-light)'    },
  warning: { icon: AlertTriangle, border: 'rgba(245,158,11,0.4)',  bg: 'rgba(245,158,11,0.12)',  color: 'var(--amber-light)'  },
}

// ── Single Toast Item ────────────────────────────────────────────────────────
function ToastItem({ toast, onRemove }: { toast: Toast; onRemove: (id: string) => void }) {
  const [visible, setVisible] = useState(false)
  const { icon: Icon, border, bg, color } = cfg[toast.type]

  useEffect(() => {
    // Animate in
    const t1 = setTimeout(() => setVisible(true), 10)
    // Auto-dismiss
    const t2 = setTimeout(() => {
      setVisible(false)
      setTimeout(() => onRemove(toast.id), 300)
    }, toast.duration ?? 3500)
    return () => { clearTimeout(t1); clearTimeout(t2) }
  }, [toast.id, toast.duration, onRemove])

  return (
    <div
      className="flex items-center gap-3 px-4 py-3 rounded-xl shadow-2xl max-w-sm w-full transition-all duration-300"
      style={{
        background: 'var(--bg-card)',
        border: `1px solid ${border}`,
        boxShadow: `0 8px 32px rgba(0,0,0,0.5), 0 0 0 1px ${border}`,
        opacity: visible ? 1 : 0,
        transform: visible ? 'translateX(0)' : 'translateX(100%)',
        backdropFilter: 'blur(12px)',
      }}
    >
      <div className="w-8 h-8 rounded-lg flex items-center justify-center flex-shrink-0"
        style={{ background: bg }}>
        <Icon className="w-4 h-4" style={{ color }} />
      </div>
      <p className="text-sm font-medium flex-1 leading-snug" style={{ color: 'var(--text-primary)' }}>
        {toast.message}
      </p>
      <button
        onClick={() => { setVisible(false); setTimeout(() => onRemove(toast.id), 300) }}
        className="w-6 h-6 rounded-md flex items-center justify-center flex-shrink-0 opacity-40 hover:opacity-100 transition-opacity"
        style={{ color: 'var(--text-primary)' }}
      >
        <X className="w-3.5 h-3.5" />
      </button>
    </div>
  )
}

// ── Provider ─────────────────────────────────────────────────────────────────
export function ToastProvider({ children }: { children: React.ReactNode }) {
  const [toasts, setToasts] = useState<Toast[]>([])

  const remove = useCallback((id: string) => {
    setToasts(prev => prev.filter(t => t.id !== id))
  }, [])

  const toast = useCallback((message: string, type: ToastType = 'info', duration?: number) => {
    const id = `${Date.now()}-${Math.random()}`
    setToasts(prev => [...prev.slice(-4), { id, type, message, duration }])
  }, [])

  return (
    <ToastContext.Provider value={{ toast }}>
      {children}
      {/* Toast container — bottom-right */}
      <div
        className="fixed bottom-6 right-6 z-50 flex flex-col gap-3 pointer-events-none"
        style={{ maxWidth: '360px' }}
      >
        {toasts.map(t => (
          <div key={t.id} className="pointer-events-auto">
            <ToastItem toast={t} onRemove={remove} />
          </div>
        ))}
      </div>
    </ToastContext.Provider>
  )
}

// ── Hook ─────────────────────────────────────────────────────────────────────
export function useToast() {
  const { toast } = useContext(ToastContext)
  return {
    success: (msg: string, duration?: number) => toast(msg, 'success', duration),
    error:   (msg: string, duration?: number) => toast(msg, 'error',   duration),
    info:    (msg: string, duration?: number) => toast(msg, 'info',    duration),
    warning: (msg: string, duration?: number) => toast(msg, 'warning', duration),
  }
}
