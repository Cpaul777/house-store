import { type FormEvent } from 'react'
import { isValidPassword, MIN_PASSWORD_LENGTH, normalizeUsername, type Profile, type Role } from '../../utils/users'
import { useUsers } from './users_controller'

export function UsersView({ me, profiles, reload }: { me: Profile; profiles: Profile[]; reload: () => Promise<void> }) {
  const { message, error, setError, busy, create, changePassword, changeRole, backup } = useUsers(reload)

  async function submitCreate(e: FormEvent<HTMLFormElement>) {
    e.preventDefault()
    const formEl = e.currentTarget
    const f = new FormData(formEl)
    const username = normalizeUsername(String(f.get('username')))
    const password = String(f.get('password'))
    const role = f.get('role') as Role
    if (!username) return setError('Username: 3–32 letters, numbers, dot, dash or underscore.')
    if (!isValidPassword(password)) return setError(`Password needs at least ${MIN_PASSWORD_LENGTH} characters.`)
    if (await create(username, password, role)) formEl.reset()
  }

  function resetPassword(p: Profile) {
    const password = prompt(`New password for ${p.username} (at least ${MIN_PASSWORD_LENGTH} characters):`)
    if (password === null) return
    if (!isValidPassword(password)) return setError(`Password needs at least ${MIN_PASSWORD_LENGTH} characters.`)
    changePassword(p, password)
  }

  function toggleRole(p: Profile) {
    const role: Role = p.role === 'admin' ? 'user' : 'admin'
    if (!confirm(`Make ${p.username} ${role === 'admin' ? 'an admin' : 'a regular user'}?`)) return
    changeRole(p, role)
  }

  return (
    <section className="stack">
      <h2>Store accounts</h2>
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

      <form onSubmit={submitCreate} className="stack card">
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
