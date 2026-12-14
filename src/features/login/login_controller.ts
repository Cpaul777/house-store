import { useEffect, useState } from 'react'
import type { Session } from '@supabase/supabase-js'
import { signIn, watchSession } from './login_model'

/** The signed-in session: undefined while loading, null when signed out. */
export function useSession(): Session | null | undefined {
  const [session, setSession] = useState<Session | null | undefined>(undefined)
  useEffect(() => watchSession(setSession), [])
  return session
}

export function useLogin() {
  const [error, setError] = useState('')
  const [busy, setBusy] = useState(false)

  async function submit(username: string, password: string): Promise<void> {
    setBusy(true)
    setError('')
    const message = await signIn(username, password)
    setBusy(false)
    setError(message)
  }

  return { error, busy, submit }
}
