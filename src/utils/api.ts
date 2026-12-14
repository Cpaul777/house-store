import { supabase } from './supabase'

/** Calls one of our Vercel functions in api/ with the signed-in user's token. */
export async function callApi(path: string, method = 'GET', body?: unknown): Promise<Response> {
  const { data } = await supabase.auth.getSession()
  const res = await fetch(path, {
    method,
    headers: { 'content-type': 'application/json', authorization: `Bearer ${data.session?.access_token ?? ''}` },
    body: body === undefined ? undefined : JSON.stringify(body),
  })
  if (!res.ok) {
    const out = await res.json().catch(() => ({}))
    throw new Error(out.error ?? `Request failed (${res.status})`)
  }
  return res
}
