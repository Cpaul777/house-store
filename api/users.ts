// Admin-only user management (DEC-005). Listing users needs no endpoint: members can read `profiles`.
import { isRole, isValidPassword, MIN_PASSWORD_LENGTH, normalizeUsername, usernameToEmail } from '../src/utils/users.js'
import { json, readJson, requireAdmin } from './_admin.js'

/** Create a user: { username, password, role? } */
export async function POST(request: Request): Promise<Response> {
  const auth = await requireAdmin(request)
  if (auth instanceof Response) return auth
  const body = await readJson(request)

  const username = normalizeUsername(String(body.username ?? ''))
  const password = String(body.password ?? '')
  const role = body.role ?? 'user'
  if (!username) return json({ error: 'username must be 3–32 letters, digits, . _ or -' }, 400)
  if (!isValidPassword(password)) return json({ error: `password needs at least ${MIN_PASSWORD_LENGTH} characters` }, 400)
  if (!isRole(role)) return json({ error: 'role must be admin or user' }, 400)

  const { data, error } = await auth.db.auth.admin.createUser({
    email: usernameToEmail(username),
    password,
    email_confirm: true,
    app_metadata: { username, role }, // read by the handle_new_user trigger
  })
  if (error) return json({ error: error.message }, 400)
  return json({ id: data.user.id, username, role }, 201)
}

/** Change a user's password and/or role: { userId, password?, role? } */
export async function PATCH(request: Request): Promise<Response> {
  const auth = await requireAdmin(request)
  if (auth instanceof Response) return auth
  const body = await readJson(request)

  const userId = typeof body.userId === 'string' ? body.userId : ''
  const { password, role } = body
  if (!userId) return json({ error: 'userId is required' }, 400)
  if (password === undefined && role === undefined) return json({ error: 'nothing to change' }, 400)
  if (password !== undefined && !(typeof password === 'string' && isValidPassword(password))) {
    return json({ error: `password needs at least ${MIN_PASSWORD_LENGTH} characters` }, 400)
  }
  if (role !== undefined && !isRole(role)) return json({ error: 'role must be admin or user' }, 400)
  // Prevents an admin from demoting themselves and leaving the store with no admin.
  if (role !== undefined && userId === auth.callerId) return json({ error: 'you cannot change your own role' }, 400)

  if (typeof password === 'string') {
    const { error } = await auth.db.auth.admin.updateUserById(userId, { password })
    if (error) return json({ error: error.message }, 400)
  }
  if (role !== undefined) {
    const { error } = await auth.db.from('profiles').update({ role }).eq('id', userId)
    if (error) return json({ error: error.message }, 400)
  }
  return json({ ok: true })
}
