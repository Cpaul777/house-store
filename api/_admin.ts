// Shared server helpers for Vercel functions. The underscore keeps Vercel from routing this file.
import { createClient, type SupabaseClient } from '@supabase/supabase-js'

export function json(body: unknown, status = 200): Response {
  return Response.json(body, { status })
}

function serviceClient(): SupabaseClient {
  const url = process.env.VITE_SUPABASE_URL
  const key = process.env.SUPABASE_SECRET_KEY
  if (!url || !key) throw new Error('Server is missing VITE_SUPABASE_URL or SUPABASE_SECRET_KEY')
  return createClient(url, key, { auth: { persistSession: false, autoRefreshToken: false } })
}

/** Resolves the caller from their Bearer token; returns an error Response unless they are an admin. */
export async function requireAdmin(
  request: Request,
): Promise<{ db: SupabaseClient; callerId: string } | Response> {
  const token = request.headers.get('authorization')?.match(/^Bearer (.+)$/)?.[1]
  if (!token) return json({ error: 'not signed in' }, 401)
  const db = serviceClient()
  const { data, error } = await db.auth.getUser(token)
  if (error || !data.user) return json({ error: 'not signed in' }, 401)
  const { data: profile, error: profileError } = await db.from('profiles').select('role').eq('id', data.user.id).maybeSingle()
  if (profileError) return json({ error: `profiles: ${profileError.message}` }, 500)
  if (profile?.role !== 'admin') return json({ error: 'admins only' }, 403)
  return { db, callerId: data.user.id }
}

export async function readJson(request: Request): Promise<Record<string, unknown>> {
  const body: unknown = await request.json().catch(() => null)
  return body && typeof body === 'object' ? (body as Record<string, unknown>) : {}
}
