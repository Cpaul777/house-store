import type { Session } from '@supabase/supabase-js'
import { supabase } from '../../utils/supabase'
import { normalizeUsername, usernameToEmail } from '../../utils/users'

/** Signs in with a username (DEC-005). Returns an error message to show, or '' on success. */
export async function signIn(usernameInput: string, password: string): Promise<string> {
  // Accept the full login email too, in case someone types it.
  const username = normalizeUsername(usernameInput.split('@')[0])
  if (!username) return 'Wrong username or password.'
  const { error } = await supabase.auth.signInWithPassword({ email: usernameToEmail(username), password })
  if (!error) return ''
  return error.code === 'invalid_credentials' ? 'Wrong username or password.' : `Sign-in failed: ${error.message}`
}

export function signOut(): void {
  supabase.auth.signOut()
}

/** Calls `onChange` with the current session now and on every sign-in or sign-out. Returns an unsubscribe function. */
export function watchSession(onChange: (s: Session | null) => void): () => void {
  supabase.auth.getSession().then(({ data }) => onChange(data.session))
  const { data } = supabase.auth.onAuthStateChange((_event, s) => onChange(s))
  return () => data.subscription.unsubscribe()
}
