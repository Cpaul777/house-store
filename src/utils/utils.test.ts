import { describe, expect, it } from 'vitest'
import css from '../index.css?raw'
import { centavosToInput, formatPesos, parsePesos } from './money'
import { parsePreferences } from './preferences'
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
  it('turns centavos back into a form value that parses to the same amount', () => {
    expect(centavosToInput(1250)).toBe('12.50')
    expect(centavosToInput(5)).toBe('0.05')
    expect(centavosToInput(0)).toBe('0.00')
    expect(parsePesos(centavosToInput(123405))).toBe(123405)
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

describe('preferences', () => {
  it('keeps what was saved', () => {
    const saved = { theme: 'dark', text: 'large', startTab: 'products', showCost: false }
    expect(parsePreferences(JSON.stringify(saved))).toEqual(saved)
  })
  it('falls back to the defaults for missing, unknown or damaged values', () => {
    const defaults = { theme: 'auto', text: 'normal', startTab: 'utang', showCost: true }
    for (const bad of [null, 'null', '{oops', '{"theme":"pink","text":9,"startTab":"users"}']) expect(parsePreferences(bad)).toEqual(defaults)
  })
})

describe('theme', () => {
  it('gives dark mode the same colors whether the phone or Settings picks it', () => {
    const block = (start: string) => css.split(start)[1].split('}')[0].match(/--[\w-]+: [^;]+/g)
    expect(block(":root:not([data-theme='light']) {")).toHaveLength(12)
    expect(block(":root[data-theme='dark'] {")).toEqual(block(":root:not([data-theme='light']) {"))
  })
  it('keeps raw colors inside the token blocks', () => {
    const components = css.split('body { margin: 0; }')[1]
    expect(components).toBeTruthy()
    expect(components).not.toMatch(/#[0-9a-f]{3,8}\b|\b(rgb|hsl)a?\(/i)
  })
})
