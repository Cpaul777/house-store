import { describe, expect, it, vi } from 'vitest'
import { allRows, balance, balancesAfter, itemsNote, itemsTotal } from './utang_model'

// The rules under test never call Supabase; this keeps the tests free of .env.local.
vi.mock('../../utils/supabase', () => ({ supabase: {} }))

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

describe('balancesAfter', () => {
  it('gives the balance right after each entry, newest first', () => {
    const row = (kind: 'charge' | 'payment' | 'correction', amount_centavos: number) =>
      ({ id: 0, kind, amount_centavos, note: null, created_by: '', created_at: '' })
    // Oldest to newest: charge 100, payment 30, correction -5, charge 20.
    expect(balancesAfter([row('charge', 2000), row('correction', -500), row('payment', 3000), row('charge', 10000)]))
      .toEqual([8500, 6500, 7000, 10000])
  })
})

describe('charging from products', () => {
  const items = [
    { id: 1, name: 'Sardinas', price_centavos: 2250, qty: 2 },
    { id: 2, name: 'Rice', price_centavos: 5500, qty: 1 },
  ]
  it('totals price times quantity in centavos', () => {
    expect(itemsTotal(items)).toBe(10000)
    expect(itemsTotal([])).toBe(0)
  })
  it('writes the items as a note', () => {
    expect(itemsNote(items)).toBe('2× Sardinas, 1× Rice')
  })
})

describe('allRows', () => {
  it('reads past the per-request row cap', async () => {
    const ids = Array.from({ length: 25 }, (_, i) => 25 - i)
    const rows = await allRows(async (before) => ids.filter((id) => id < before).slice(0, 10).map((id) => ({ id })))
    expect(rows.map((r) => r.id)).toEqual(ids)
  })
})
