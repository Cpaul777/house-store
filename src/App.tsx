import { useCallback, useEffect, useState, useSyncExternalStore } from 'react'
import type { Session } from '@supabase/supabase-js'
import { supabase } from './lib/supabase'
import type { Profile } from './lib/users'
import Login from './Login'
import Products from './Products'
import Utang from './Utang'
import Users from './Users'

type Tab = 'utang' | 'products' | 'users'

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
  const [session, setSession] = useState<Session | null | undefined>(undefined)
  // Tagged with the user they were loaded for, so a different sign-in never sees a stale list.
  const [loaded, setLoaded] = useState<{ forUser: string; list: Profile[]; error?: string } | null>(null)
  const [tab, setTab] = useState<Tab>('utang')
  const userId = session?.user.id

  useEffect(() => {
    supabase.auth.getSession().then(({ data }) => setSession(data.session))
    const { data } = supabase.auth.onAuthStateChange((_event, s) => setSession(s))
    return () => data.subscription.unsubscribe()
  }, [])

  const loadProfiles = useCallback(async () => {
    if (!userId) return
    await supabase.from('profiles').select('id, username, role').order('username').then(({ data, error }) => {
      setLoaded({ forUser: userId, list: (data as Profile[] | null) ?? [], error: error?.message })
    })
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
  if (!session) return <>{offlineBanner}<Login /></>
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
        <button onClick={() => supabase.auth.signOut()}>Sign out</button>
      </main>
    )
  }

  const names = new Map(profiles.map((p) => [p.id, p.username]))
  const tabs: [Tab, string][] = [['utang', 'Utang'], ['products', 'Products']]
  if (me.role === 'admin') tabs.push(['users', 'Users'])

  return (
    <>
      {offlineBanner}
      <header>
        <strong>Sari-sari Store</strong>
        <span className="account">
          <span className="username">{me.username}</span>
          <button onClick={() => supabase.auth.signOut()}>Sign out</button>
        </span>
      </header>
      <nav>
        {tabs.map(([id, label]) => (
          <button key={id} aria-current={tab === id ? 'page' : undefined} onClick={() => setTab(id)}>
            {label}
          </button>
        ))}
      </nav>
      <main>
        {tab === 'utang' && <Utang isAdmin={me.role === 'admin'} names={names} />}
        {tab === 'products' && <Products isAdmin={me.role === 'admin'} names={names} />}
        {tab === 'users' && me.role === 'admin' && <Users me={me} profiles={profiles} reload={loadProfiles} />}
      </main>
    </>
  )
}
