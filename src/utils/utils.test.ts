import { describe, expect, it } from 'vitest'
import css from '../index.css?raw'
import { formatPesos, parsePesos } from './money'
import { isRole, isValidPassword, normalizeUsername, usernameToEmail } from './users'
describe('money', () => {
  it('parses peso input into centavos', () => {
    expect(parsePesos('12')).toBe(1200)
    expect(parsePesos('12.5')).toBe(1250)
    expect(parsePesos('₱1,234.05')).toBe(123405)
    expect(parsePesos('0.1')).toBe(10)
  })
  it('rejects invalid input', () => {
    for (const bad of ['', 'abc', '-5', '1.234', '1.2.3']) expect(parsePesos(bad)).toBeNull()
  })
  it('formats centavos as pesos', () => {
    expect(formatPesos(123405)).toBe('₱1,234.05')
  })
})

describe('users', () => {
  it('normalizes valid usernames and rejects bad ones', () => {
    expect(normalizeUsername('  Aling.Nena ')).toBe('aling.nena')
    for (const bad of ['ab', 'has space', 'x'.repeat(33), 'nena@home']) expect(normalizeUsername(bad)).toBeNull()
  })
  it('derives a placeholder login email', () => {
    expect(usernameToEmail('nena')).toBe('nena@users.sarisari.local')
  })
  it('enforces minimum password length and known roles', () => {
    expect(isValidPassword('1234567')).toBe(false)
    expect(isValidPassword('12345678')).toBe(true)
    expect(isRole('admin') && isRole('user') && !isRole('owner')).toBe(true)
  })
})

describe('theme', () => {
  it('keeps raw colors inside the token blocks', () => {
    const components = css.split('body { margin: 0; }')[1]
    expect(components).toBeTruthy()
    expect(components).not.toMatch(/#[0-9a-f]{3,8}\b|\b(rgb|hsl)a?\(/i)
  })
})
