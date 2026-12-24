import { useCallback, useEffect, useState, useSyncExternalStore } from 'react'
import { usePreferences } from './utils/preferences'
import type { Profile } from './utils/users'
import { useSession } from './features/login/login_controller'
import { signOut } from './features/login/login_model'
import { LoginView } from './features/login/login_view'
import { ProductsView } from './features/products/products_view'
import { SettingsView } from './features/settings/settings_view'
import { fetchProfiles } from './features/users/users_model'
import { UsersView } from './features/users/users_view'
import { UtangView } from './features/utang/utang_view'

type Tab = 'utang' | 'products' | 'settings'
const TABS: [Tab, string][] = [['utang', 'Utang'], ['products', 'Products'], ['settings', 'Settings']]

function subscribeOnline(cb: () => void) {
  window.addEventListener('online', cb)
  window.addEventListener('offline', cb)
  return () => {
    window.removeEventListener('online', cb)
    window.removeEventListener('offline', cb)
  }
}

export default function App() {
  const online = useSyncExternalStore(subscribeOnline, () => navigator.onLine)
  const session = useSession()
  // Tagged with the user they were loaded for, so a different sign-in never sees a stale list.
  const [loaded, setLoaded] = useState<{ forUser: string; list: Profile[]; error?: string } | null>(null)
  const [tab, setTab] = useState<Tab>(usePreferences().startTab)
  const userId = session?.user.id

  const loadProfiles = useCallback(async () => {
    if (!userId) return
    await fetchProfiles().then(
      (list) => setLoaded({ forUser: userId, list }),
      (e: Error) => setLoaded({ forUser: userId, list: [], error: e.message }),
    )
  }, [userId])

  useEffect(() => {
    loadProfiles()
  }, [loadProfiles])

  const current = loaded && loaded.forUser === userId ? loaded : null
  const profiles = current?.list ?? null

  const offlineBanner = !online && (
    <p className="banner" role="alert">You're offline. Changes can't be saved until you reconnect.</p>
  )

  if (session === undefined) return <p className="center">Loading…</p>
  if (!session) return <>{offlineBanner}<LoginView /></>
  if (!profiles) return <p className="center">Loading…</p>

  const me = profiles.find((p) => p.id === userId)
  if (!me) {
    return (
      <main className="center">
        {current?.error ? (
          <>
            <p className="error" role="alert">Couldn't load accounts: {current.error}</p>
            <button onClick={loadProfiles}>Try again</button>
          </>
        ) : (
          <p>This account isn't set up for the store. Ask the admin.</p>
        )}
        <button onClick={() => signOut()}>Sign out</button>
      </main>
    )
  }

  const names = new Map(profiles.map((p) => [p.id, p.username]))

  return (
    <>
      {offlineBanner}
      <header>
        <strong>Sari-sari Store</strong>
        <span className="account">
          <span className="username">{me.username}</span>
          <button onClick={() => signOut()}>Sign out</button>
        </span>
      </header>
      <nav>
        {TABS.map(([id, label]) => (
          <button key={id} aria-current={tab === id ? 'page' : undefined} onClick={() => setTab(id)}>
            {label}
          </button>
        ))}
      </nav>
      <main>
        {tab === 'utang' && <UtangView isAdmin={me.role === 'admin'} names={names} />}
        {tab === 'products' && <ProductsView isAdmin={me.role === 'admin'} names={names} />}
        {tab === 'settings' && (
          <SettingsView me={me}>
            {me.role === 'admin' && <UsersView me={me} profiles={profiles} reload={loadProfiles} />}
          </SettingsView>
        )}
      </main>
    </>
  )
}
