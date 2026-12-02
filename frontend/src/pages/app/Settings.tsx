import { useState } from 'react'
import { useAuth } from '../../hooks/useAuth'
import { useNavigate } from 'react-router-dom'
import { User, LogOut, Shield, Palette, CheckCircle, Save, Key } from 'lucide-react'
import { authApi } from '../../services/api'
import { useToast } from '../../components/ui/Toast'
import { Spinner } from '../../components/ui/Spinner'

export function Settings() {
  const { user, logout, refreshUser } = useAuth()
  const navigate = useNavigate()
  const toast = useToast()

  const [name, setName]         = useState(user?.name ?? '')
  const [savingProfile, setSP]  = useState(false)
  const [curPw, setCurPw]       = useState('')
  const [newPw, setNewPw]       = useState('')
  const [confPw, setConfPw]     = useState('')
  const [savingPw, setSavingPw] = useState(false)

  const handleSaveProfile = async () => {
    if (name.trim().length < 2) { toast.error('Name must be at least 2 characters'); return }
    setSP(true)
    try {
      await authApi.updateProfile({ name: name.trim() })
      await refreshUser()
      toast.success('Profile updated')
    } catch (e: unknown) {
      toast.error((e as { response?: { data?: { detail?: string } } })?.response?.data?.detail || 'Update failed')
    } finally { setSP(false) }
  }

  const handleChangePassword = async () => {
    if (!curPw)           { toast.error('Enter your current password'); return }
    if (newPw.length < 8) { toast.error('New password must be at least 8 characters'); return }
    if (newPw !== confPw) { toast.error('Passwords do not match'); return }
    setSavingPw(true)
    try {
      await authApi.changePassword({ current_password: curPw, new_password: newPw })
      toast.success('Password changed successfully')
      setCurPw(''); setNewPw(''); setConfPw('')
    } catch (e: unknown) {
      toast.error((e as { response?: { data?: { detail?: string } } })?.response?.data?.detail || 'Failed to change password')
    } finally { setSavingPw(false) }
  }

  return (
    <div className="page-wrapper">
      <div>
        <h1 className="page-title">Settings</h1>
        <p className="text-sm mt-1" style={{ color: 'var(--text-secondary)' }}>Account and preferences</p>
      </div>

      {/* ── Profile ── */}
      <div className="card p-6">
        <div className="flex items-center gap-3 mb-5">
          <div className="w-8 h-8 rounded-lg flex items-center justify-center"
            style={{ background: 'rgba(56,189,248,0.12)', border: '1px solid rgba(56,189,248,0.2)' }}>
            <User className="w-4 h-4" style={{ color: 'var(--sky)' }} />
          </div>
          <h2 className="section-title">Profile</h2>
        </div>

        <div className="flex items-center gap-4 p-4 rounded-xl mb-5"
          style={{ background: 'var(--bg-elevated)', border: '1px solid var(--border)' }}>
          <div className="w-12 h-12 rounded-xl flex items-center justify-center text-lg font-black text-white flex-shrink-0"
            style={{ background: 'linear-gradient(135deg,var(--teal-dark),var(--violet))' }}>
            {(name || user?.name || 'U')[0].toUpperCase()}
          </div>
          <div>
            <p className="font-bold" style={{ color: 'var(--text-primary)' }}>{user?.name}</p>
            <p className="text-sm" style={{ color: 'var(--text-secondary)' }}>{user?.email}</p>
            <span className="badge-teal mt-1">Active</span>
          </div>
        </div>

        <div className="grid gap-4">
          <div>
            <label className="label">Display Name</label>
            <input type="text" className="input" value={name}
              onChange={e => setName(e.target.value)} placeholder="Your name" />
          </div>
          <div>
            <label className="label">Email Address</label>
            <input type="email" className="input" value={user?.email ?? ''} readOnly disabled />
            <p className="text-xs mt-1" style={{ color: 'var(--text-muted)' }}>Email address cannot be changed</p>
          </div>
        </div>

        <button className="btn-primary mt-5" onClick={handleSaveProfile}
          disabled={savingProfile || name.trim() === user?.name}>
          {savingProfile ? <Spinner size="sm" /> : <Save className="w-4 h-4" />}
          {savingProfile ? 'Saving…' : 'Save Profile'}
        </button>
      </div>

      {/* ── Change Password ── */}
      <div className="card p-6">
        <div className="flex items-center gap-3 mb-5">
          <div className="w-8 h-8 rounded-lg flex items-center justify-center"
            style={{ background: 'rgba(139,92,246,0.12)', border: '1px solid rgba(139,92,246,0.2)' }}>
            <Key className="w-4 h-4" style={{ color: 'var(--violet)' }} />
          </div>
          <h2 className="section-title">Change Password</h2>
        </div>
        <div className="grid gap-4">
          <div>
            <label className="label">Current Password</label>
            <input type="password" className="input" value={curPw}
              onChange={e => setCurPw(e.target.value)} placeholder="Enter current password"
              autoComplete="current-password" />
          </div>
          <div>
            <label className="label">New Password</label>
            <input type="password" className="input" value={newPw}
              onChange={e => setNewPw(e.target.value)} placeholder="Min. 8 characters"
              autoComplete="new-password" />
          </div>
          <div>
            <label className="label">Confirm New Password</label>
            <input type="password" className="input" value={confPw}
              onChange={e => setConfPw(e.target.value)} placeholder="Repeat new password"
              autoComplete="new-password" />
          </div>
        </div>
        <button className="btn-primary mt-5" onClick={handleChangePassword}
          disabled={savingPw || !curPw || !newPw || !confPw}>
          {savingPw ? <Spinner size="sm" /> : <Key className="w-4 h-4" />}
          {savingPw ? 'Changing…' : 'Change Password'}
        </button>
      </div>

      {/* ── Security ── */}
      <div className="card p-6">
        <div className="flex items-center gap-3 mb-5">
          <div className="w-8 h-8 rounded-lg flex items-center justify-center"
            style={{ background: 'rgba(20,184,166,0.12)', border: '1px solid rgba(20,184,166,0.2)' }}>
            <Shield className="w-4 h-4" style={{ color: 'var(--teal)' }} />
          </div>
          <h2 className="section-title">Security</h2>
        </div>
        <div className="space-y-2">
          {[
            ['Password Hashing',  'bcrypt with salt rounds'],
            ['Authentication',    'JWT tokens (7-day expiry)'],
            ['Data Isolation',    'User-scoped access control'],
            ['File Validation',   'Type and size checks enforced'],
            ['Database',          'SQLite — local, no cloud required'],
          ].map(([l, v]) => (
            <div key={l} className="flex items-center justify-between p-3 rounded-xl"
              style={{ background: 'var(--bg-elevated)', border: '1px solid var(--border)' }}>
              <div className="flex items-center gap-2">
                <CheckCircle className="w-4 h-4 flex-shrink-0" style={{ color: 'var(--teal)' }} />
                <span className="text-sm font-medium" style={{ color: 'var(--text-primary)' }}>{l}</span>
              </div>
              <span className="text-xs" style={{ color: 'var(--text-secondary)' }}>{v}</span>
            </div>
          ))}
        </div>
      </div>

      {/* ── Preferences ── */}
      <div className="card p-6" style={{ opacity: 0.55 }}>
        <div className="flex items-center gap-3 mb-3">
          <div className="w-8 h-8 rounded-lg flex items-center justify-center"
            style={{ background: 'var(--bg-elevated)', border: '1px solid var(--border)' }}>
            <Palette className="w-4 h-4" style={{ color: 'var(--text-muted)' }} />
          </div>
          <h2 className="section-title">Preferences</h2>
          <span className="badge-gray ml-auto">Coming soon</span>
        </div>
        <p className="text-xs" style={{ color: 'var(--text-muted)' }}>
          Theme customization and notification preferences coming in a future update.
        </p>
      </div>

      {/* ── Sign out ── */}
      <div className="card p-6">
        <div className="flex items-center gap-3 mb-4">
          <div className="w-8 h-8 rounded-lg flex items-center justify-center"
            style={{ background: 'rgba(248,113,113,0.12)', border: '1px solid rgba(248,113,113,0.2)' }}>
            <LogOut className="w-4 h-4" style={{ color: 'var(--coral)' }} />
          </div>
          <h2 className="section-title">Session</h2>
        </div>
        <p className="text-sm mb-4" style={{ color: 'var(--text-secondary)' }}>
          Signing out removes your local session token.
        </p>
        <button onClick={() => { logout(); navigate('/') }} className="btn-danger">
          <LogOut className="w-4 h-4" /> Sign Out
        </button>
      </div>
    </div>
  )
}
