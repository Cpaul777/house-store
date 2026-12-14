import { callApi } from '../../utils/api'
import { supabase } from '../../utils/supabase'
import type { Profile, Role } from '../../utils/users'

export async function fetchProfiles(): Promise<Profile[]> {
  const { data, error } = await supabase.from('profiles').select('id, username, role').order('username')
  if (error) throw new Error(error.message)
  return (data as Profile[] | null) ?? []
}

export function createUser(username: string, password: string, role: Role): Promise<Response> {
  return callApi('/api/users', 'POST', { username, password, role })
}

export function setPassword(userId: string, password: string): Promise<Response> {
  return callApi('/api/users', 'PATCH', { userId, password })
}

export function setRole(userId: string, role: Role): Promise<Response> {
  return callApi('/api/users', 'PATCH', { userId, role })
}

/** Every customer, product and utang entry as one JSON file (DEC-010). */
export async function fetchBackup(): Promise<Blob> {
  return (await callApi('/api/backup')).blob()
}
