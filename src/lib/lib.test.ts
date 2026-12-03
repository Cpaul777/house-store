import { describe, expect, it } from 'vitest'
import css from '../index.css?raw'
import { formatPesos, parsePesos } from './money'
import { allRows, balance } from './ledger'
import { isRole, isValidPassword, normalizeUsername, usernameToEmail } from './users'
import { isLowStock, isOutOfStock } from './stock'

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

describe('ledger balance', () => {
  it('adds charges, subtracts payments, applies signed corrections', () => {
    expect(
      balance([
        { kind: 'charge', amountCentavos: 5000 },
        { kind: 'payment', amountCentavos: 2000 },
        { kind: 'correction', amountCentavos: -500 },
      ]),
    ).toBe(2500)
  })
  it('is zero with no entries', () => {
    expect(balance([])).toBe(0)
  })
  it('rejects non-positive charges and fractional centavos', () => {
    expect(() => balance([{ kind: 'charge', amountCentavos: 0 }])).toThrow()
    expect(() => balance([{ kind: 'payment', amountCentavos: 1.5 }])).toThrow()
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

describe('stock', () => {
  it('flags counted items at or below 2 as low, 0 as out', () => {
    expect(isLowStock({ tracksCount: true, stockCount: 3 })).toBe(false)
    expect(isLowStock({ tracksCount: true, stockCount: 2 })).toBe(true)
    expect(isLowStock({ tracksCount: true, stockCount: 0 })).toBe(false)
    expect(isOutOfStock({ tracksCount: true, stockCount: 0 })).toBe(true)
  })
  it('treats status-only items (e.g. cigarette packs) as in or out, never low', () => {
    expect(isLowStock({ tracksCount: false, inStock: true })).toBe(false)
    expect(isOutOfStock({ tracksCount: false, inStock: false })).toBe(true)
  })
})

describe('theme', () => {
  it('keeps raw colors inside the token blocks', () => {
    const components = css.split('body { margin: 0; }')[1]
    expect(components).toBeTruthy()
    expect(components).not.toMatch(/#[0-9a-f]{3,8}\b|\b(rgb|hsl)a?\(/i)
  })
})

describe('allRows', () => {
  it('reads past the per-request row cap', async () => {
    const ids = Array.from({ length: 25 }, (_, i) => 25 - i)
    const rows = await allRows(async (before) => ids.filter((id) => id < before).slice(0, 10).map((id) => ({ id })))
    expect(rows.map((r) => r.id)).toEqual(ids)
  })
})
