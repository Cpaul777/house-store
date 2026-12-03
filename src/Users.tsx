import { useState, type FormEvent } from 'react'
import { callApi } from './lib/api'
import { isValidPassword, MIN_PASSWORD_LENGTH, normalizeUsername, type Profile, type Role } from './lib/users'

export default function Users({ me, profiles, reload }: { me: Profile; profiles: Profile[]; reload: () => Promise<void> }) {
  const [message, setMessage] = useState('')
  const [error, setError] = useState('')
  const [busy, setBusy] = useState(false)

  async function run(action: () => Promise<unknown>, success: string) {
    setBusy(true)
    setError('')
    setMessage('')
    try {
      await action()
      setMessage(success)
      await reload()
    } catch (e) {
      setError(e instanceof Error ? e.message : String(e))
    } finally {
      setBusy(false)
    }
  }

  function create(e: FormEvent<HTMLFormElement>) {
    e.preventDefault()
    const formEl = e.currentTarget
    const f = new FormData(formEl)
    const username = normalizeUsername(String(f.get('username')))
    const password = String(f.get('password'))
    const role = f.get('role') as Role
    if (!username) return setError('Username: 3–32 letters, numbers, dot, dash or underscore.')
    if (!isValidPassword(password)) return setError(`Password needs at least ${MIN_PASSWORD_LENGTH} characters.`)
    run(async () => {
      await callApi('/api/users', 'POST', { username, password, role })
      formEl.reset()
    }, `Created ${username}.`)
  }

  function resetPassword(p: Profile) {
    const password = prompt(`New password for ${p.username} (at least ${MIN_PASSWORD_LENGTH} characters):`)
    if (password === null) return
    if (!isValidPassword(password)) return setError(`Password needs at least ${MIN_PASSWORD_LENGTH} characters.`)
    run(() => callApi('/api/users', 'PATCH', { userId: p.id, password }), `Password changed for ${p.username}.`)
  }

  function toggleRole(p: Profile) {
    const role: Role = p.role === 'admin' ? 'user' : 'admin'
    if (!confirm(`Make ${p.username} ${role === 'admin' ? 'an admin' : 'a regular user'}?`)) return
    run(() => callApi('/api/users', 'PATCH', { userId: p.id, role }), `${p.username} is now ${role}.`)
  }

  function backup() {
    run(async () => {
      const res = await callApi('/api/backup')
      const url = URL.createObjectURL(await res.blob())
      const a = document.createElement('a')
      a.href = url
      a.download = `sarisari-backup-${new Date().toISOString().slice(0, 10)}.json`
      a.click()
      URL.revokeObjectURL(url)
    }, 'Backup downloaded.')
  }

  return (
    <section className="stack">
      {message && <p className="banner" role="status">{message}</p>}
      {error && <p className="error" role="alert">{error}</p>}

      <ul className="list">
        {profiles.map((p) => (
          <li key={p.id} className="entry">
            <span>
              <strong>{p.username}</strong> <small>{p.role}{p.id === me.id ? ' (you)' : ''}</small>
            </span>
            <span className="row">
              <button disabled={busy} onClick={() => resetPassword(p)}>Password</button>
              {p.id !== me.id && <button disabled={busy} onClick={() => toggleRole(p)}>{p.role === 'admin' ? 'Make user' : 'Make admin'}</button>}
            </span>
          </li>
        ))}
      </ul>

      <form onSubmit={create} className="stack card">
        <h2>Add family member</h2>
        <label>
          Username
          <input name="username" autoCapitalize="none" autoComplete="off" required />
        </label>
        <label>
          Password
          <input name="password" type="text" autoComplete="new-password" required minLength={MIN_PASSWORD_LENGTH} />
        </label>
        <label>
          Role
          <select name="role" defaultValue="user">
            <option value="user">User</option>
            <option value="admin">Admin</option>
          </select>
        </label>
        <button type="submit" className="primary" disabled={busy}>Create account</button>
      </form>

      <div className="card stack">
        <h2>Backup</h2>
        <p className="hint">Downloads every customer, product and utang entry as one file. Keep it somewhere safe.</p>
        <button disabled={busy} onClick={backup}>Download backup</button>
      </div>
    </section>
  )
}
