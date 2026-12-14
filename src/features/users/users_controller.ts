import { useState } from 'react'
import type { Profile, Role } from '../../utils/users'
import { createUser, fetchBackup, setPassword, setRole } from './users_model'

/** Admin actions on accounts. `reload` refreshes the profile list after each change. */
export function useUsers(reload: () => Promise<void>) {
  const [message, setMessage] = useState('')
  const [error, setError] = useState('')
  const [busy, setBusy] = useState(false)

  async function run(action: () => Promise<unknown>, success: string): Promise<boolean> {
    setBusy(true)
    setError('')
    setMessage('')
    try {
      await action()
      setMessage(success)
      await reload()
      return true
    } catch (e) {
      setError(e instanceof Error ? e.message : String(e))
      return false
    } finally {
      setBusy(false)
    }
  }

  return {
    message,
    error,
    setError,
    busy,
    create: (username: string, password: string, role: Role) => run(() => createUser(username, password, role), `Created ${username}.`),
    changePassword: (p: Profile, password: string) => run(() => setPassword(p.id, password), `Password changed for ${p.username}.`),
    changeRole: (p: Profile, role: Role) => run(() => setRole(p.id, role), `${p.username} is now ${role}.`),
    backup: () =>
      run(async () => {
        const url = URL.createObjectURL(await fetchBackup())
        const a = document.createElement('a')
        a.href = url
        a.download = `sarisari-backup-${new Date().toISOString().slice(0, 10)}.json`
        a.click()
        URL.revokeObjectURL(url)
      }, 'Backup downloaded.'),
  }
}
