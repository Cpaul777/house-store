// Logins are username + password; Supabase Auth needs an email, so we derive a
// placeholder one that is never mailed (DEC-005).
// shortcut: synthetic emails mean no self-service password reset; revisit with the session design.
export const LOGIN_EMAIL_DOMAIN = 'users.sarisari.local'

export type Role = 'admin' | 'user'

export interface Profile {
  id: string
  username: string
  role: Role
}

export const MIN_PASSWORD_LENGTH = 8

/** Lowercase letters, digits, dot, dash, underscore; 3–32 chars. Returns the normalized name or null. */
export function normalizeUsername(input: string): string | null {
  const u = input.trim().toLowerCase()
  return /^[a-z0-9._-]{3,32}$/.test(u) ? u : null
}

export function usernameToEmail(username: string): string {
  return `${username}@${LOGIN_EMAIL_DOMAIN}`
}

export function isValidPassword(password: string): boolean {
  return password.length >= MIN_PASSWORD_LENGTH
}

export function isRole(value: unknown): value is Role {
  return value === 'admin' || value === 'user'
}
