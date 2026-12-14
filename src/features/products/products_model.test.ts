import { describe, expect, it, vi } from 'vitest'
import { isLowStock, isOutOfStock } from './products_model'

// The rules under test never call Supabase; this keeps the tests free of .env.local.
vi.mock('../../utils/supabase', () => ({ supabase: {} }))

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
