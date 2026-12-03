import { useState, type FormEvent } from 'react'
import { supabase } from './lib/supabase'
import { normalizeUsername, usernameToEmail } from './lib/users'

export default function Login() {
  const [error, setError] = useState('')
  const [busy, setBusy] = useState(false)

  async function submit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault()
    const form = new FormData(e.currentTarget)
    // Accept the full login email too, in case someone types it.
    const username = normalizeUsername(String(form.get('username')).split('@')[0])
    if (!username) return setError('Wrong username or password.')
    setBusy(true)
    setError('')
    const { error } = await supabase.auth.signInWithPassword({
      email: usernameToEmail(username),
      password: String(form.get('password')),
    })
    setBusy(false)
    if (error) setError(error.code === 'invalid_credentials' ? 'Wrong username or password.' : `Sign-in failed: ${error.message}`)
  }

  return (
    <main className="center">
      <h1>Sari-sari Store</h1>
      <form onSubmit={submit} className="stack">
        <label>
          Username
          <input name="username" autoComplete="username" autoCapitalize="none" required />
        </label>
        <label>
          Password
          <input name="password" type="password" autoComplete="current-password" required />
        </label>
        {error && <p className="error" role="alert">{error}</p>}
        <button type="submit" className="primary" disabled={busy}>{busy ? 'Signing in…' : 'Sign in'}</button>
      </form>
    </main>
  )
}
