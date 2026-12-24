import { beforeEach, describe, expect, it, vi } from 'vitest'
import { fetchProducts, isLowStock, isOutOfStock, pageOf, saveProduct, type Product, type ProductInput } from './products_model'

// A stand-in for Supabase: what the next products request answers, and which photo files exist.
const fake = vi.hoisted(() => ({
  files: new Set<string>(),
  written: null as Record<string, unknown> | null,
  answer: { data: [{ id: 1 }], error: null } as { data: { id: number }[] | null; error: { code: string; message: string } | null },
  table: [] as { id: number }[],
  uploadError: null as { message: string } | null,
}))

vi.mock('../../utils/supabase', () => {
  const write = (row: Record<string, unknown>) => {
    fake.written = row
    const query = { eq: () => query, select: async () => fake.answer }
    return query
  }
  const read = {
    order: () => read,
    // The real server never returns more than 1000 rows per request.
    range: async (from: number, to: number) => ({ data: fake.table.slice(from, Math.min(to + 1, from + 1000)), error: null, count: fake.table.length }),
  }
  const bucket = {
    upload: async (path: string) => {
      if (!fake.uploadError) fake.files.add(path)
      return { error: fake.uploadError }
    },
    remove: async (paths: string[]) => paths.forEach((p) => fake.files.delete(p)),
  }
  return { supabase: { from: () => ({ insert: write, update: write, select: () => read }), storage: { from: () => bucket } } }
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

describe('pages', () => {
  const items = Array.from({ length: 61 }, (_, i) => i)
  it('shows 30 at a time, with the rest on the last page', () => {
    expect(pageOf(items, 0)).toEqual({ shown: items.slice(0, 30), page: 0, pages: 3 })
    expect(pageOf(items, 2)).toEqual({ shown: [60], page: 2, pages: 3 })
    expect(pageOf(items.slice(0, 30), 0).pages).toBe(1)
  })
  it('falls back to the last page when the list got shorter', () => {
    expect(pageOf(items.slice(0, 31), 2)).toEqual({ shown: [30], page: 1, pages: 2 })
    expect(pageOf([], 2)).toEqual({ shown: [], page: 0, pages: 1 })
  })
  it('loads every product, past the 1000-row limit per request', async () => {
    fake.table = Array.from({ length: 2300 }, (_, id) => ({ id }))
    expect((await fetchProducts()).map((p) => p.id)).toEqual(fake.table.map((p) => p.id))
  })
})

describe('saving a product photo', () => {
  const input: ProductInput = { name: 'Sardinas', barcode: null, cost_centavos: null, price_centavos: 2250, tracks_count: true, stock_count: 5, in_stock: null }
  const existing: Product = { ...input, id: 1, photo_path: 'old.jpg', updated_by: 'u', updated_at: 't' }
  const photo = new Blob(['x'])

  beforeEach(() => {
    fake.files = new Set(['old.jpg'])
    fake.written = null
    fake.answer = { data: [{ id: 1 }], error: null }
    fake.uploadError = null
  })

  it('replaces the old photo once the product is saved', async () => {
    await saveProduct(existing, input, photo)
    expect([...fake.files]).toEqual([fake.written!.photo_path])
    expect(fake.files.has('old.jpg')).toBe(false)
  })
  it('leaves the photo alone when it was not changed', async () => {
    await saveProduct(existing, input)
    expect(fake.written).not.toHaveProperty('photo_path')
    expect([...fake.files]).toEqual(['old.jpg'])
  })
  it('removes the photo when asked', async () => {
    await saveProduct(existing, input, null)
    expect(fake.written!.photo_path).toBeNull()
    expect(fake.files.size).toBe(0)
  })
  it('keeps the old photo and drops the new one when the save is refused', async () => {
    fake.answer = { data: [], error: null }
    await expect(saveProduct(existing, input, photo)).rejects.toThrow('Someone else changed')
    expect([...fake.files]).toEqual(['old.jpg'])

    fake.answer = { data: null, error: { code: '23505', message: 'duplicate key' } }
    await expect(saveProduct(existing, input, photo)).rejects.toThrow('already exists')
    expect([...fake.files]).toEqual(['old.jpg'])
  })
  it('says whether the name or the barcode is already used', async () => {
    fake.answer = { data: null, error: { code: '23505', message: 'duplicate key value violates unique constraint "products_barcode_key"' } }
    await expect(saveProduct(existing, input)).rejects.toThrow('Another product already has that barcode')
    fake.answer = { data: null, error: { code: '23505', message: 'duplicate key value violates unique constraint "products_name_key"' } }
    await expect(saveProduct(existing, input)).rejects.toThrow('name already exists')
  })
  it('keeps both photos when the connection drops, because the save may have gone through', async () => {
    fake.answer = { data: null, error: { code: '', message: 'Failed to fetch' } }
    await expect(saveProduct(existing, input, photo)).rejects.toThrow('Failed to fetch')
    expect(fake.files.size).toBe(2)
  })
  it('saves nothing when the photo upload fails', async () => {
    fake.uploadError = { message: 'too large' }
    await expect(saveProduct(existing, input, photo)).rejects.toThrow('nothing was saved')
    expect(fake.written).toBeNull()
  })
})
