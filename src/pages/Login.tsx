import { useState } from 'react'
import { supabase } from '../lib/supabase'

export default function Login() {
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [mode, setMode] = useState<'link' | 'password'>('link')
  const [msg, setMsg] = useState<string | null>(null)
  const [busy, setBusy] = useState(false)

  const submit = async (e: React.FormEvent) => {
    e.preventDefault()
    setBusy(true); setMsg(null)
    if (mode === 'link') {
      const { error } = await supabase.auth.signInWithOtp({ email, options: { emailRedirectTo: window.location.origin } })
      setMsg(error ? friendly(error.message) : 'Check your email for a sign-in link.')
    } else {
      const { error } = await supabase.auth.signInWithPassword({ email, password })
      if (error) setMsg(friendly(error.message))
    }
    setBusy(false)
  }

  return (
    <div className="login">
      <form className="login-card" onSubmit={submit}>
        <div className="brand big"><span className="brand-mark">✿</span> Recreation Station</div>
        <p className="muted">The team HQ for Recreation Nation.</p>
        <label className="field"><span>Email</span>
          <input type="email" required value={email} onChange={e => setEmail(e.target.value)} autoComplete="email" /></label>
        {mode === 'password' && <label className="field"><span>Password</span>
          <input type="password" required value={password} onChange={e => setPassword(e.target.value)} autoComplete="current-password" /></label>}
        <button className="btn primary wide" disabled={busy}>{mode === 'link' ? 'Email me a sign-in link' : 'Sign in'}</button>
        <button type="button" className="link-btn" onClick={() => { setMode(mode === 'link' ? 'password' : 'link'); setMsg(null) }}>
          {mode === 'link' ? 'Use a password instead' : 'Use an email link instead'}
        </button>
        {msg && <p className="notice">{msg}</p>}
        <p className="muted small">Only invited team members can sign in. Ask Ayla or Mike to add you.</p>
      </form>
    </div>
  )
}

function friendly(m: string): string {
  if (/Database error|not been invited/i.test(m)) return 'That email hasn\'t been invited yet. Ask Ayla or Mike to add you on the Team page.'
  return m
}
