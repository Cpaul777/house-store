import { type FormEvent } from 'react'
import { useLogin } from './login_controller'

export function LoginView() {
  const { error, busy, submit } = useLogin()

  function onSubmit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault()
    const form = new FormData(e.currentTarget)
    submit(String(form.get('username')), String(form.get('password')))
  }

  return (
    <main className="center">
      <h1>Sari-sari Store</h1>
      <form onSubmit={onSubmit} className="stack">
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
