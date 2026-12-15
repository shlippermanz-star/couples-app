import { useState } from 'react'
import { supabase } from '../lib/supabase'

export default function Login() {
  const [email, setEmail] = useState(''), [password, setPassword] = useState('')
  const [error, setError] = useState(''), [busy, setBusy] = useState(false)
  async function submit(e) {
    e.preventDefault(); setBusy(true); setError('')
    const { error } = await supabase.auth.signInWithPassword({ email, password })
    if (error) setError('That email and password don’t match. Check them and try again.')
    setBusy(false)
  }
  return (
    <form className="login" onSubmit={submit}>
      <div className="crest login-crest"><div className="ring-seal"><span className="mono">S · A</span></div><small>Members only</small></div>
      <label>Email<input type="email" autoComplete="email" value={email} onChange={e => setEmail(e.target.value)} required /></label>
      <label>Password<input type="password" autoComplete="current-password" value={password} onChange={e => setPassword(e.target.value)} required /></label>
      {error && <p className="err">{error}</p>}
      <button className="btn" disabled={busy}>{busy ? 'Signing in' : 'Sign in'}</button>
    </form>
  )
}
