import { supabase } from '../../utils/supabase'

// Products are either counted, or simply in/out of stock (e.g. cigarette packs) — DEC-015.
export const LOW_STOCK_THRESHOLD = 2

export type Stock =
  | { tracksCount: true; stockCount: number }
  | { tracksCount: false; inStock: boolean }

export function isOutOfStock(s: Stock): boolean {
  return s.tracksCount ? s.stockCount <= 0 : !s.inStock
}

/** Low means counted, still available, and at or below the threshold. */
export function isLowStock(s: Stock): boolean {
  return s.tracksCount && s.stockCount > 0 && s.stockCount <= LOW_STOCK_THRESHOLD
}

// --- Supabase reads/writes ---

export interface Product {
  id: number
  name: string
  cost_centavos: number
  price_centavos: number
  tracks_count: boolean
  stock_count: number | null
  in_stock: boolean | null
  updated_by: string
  updated_at: string
}

/** The columns a member may set; the rest are filled by the database. */
export type ProductInput = Pick<Product, 'name' | 'cost_centavos' | 'price_centavos' | 'tracks_count' | 'stock_count' | 'in_stock'>

export function stockOf(p: Product): Stock {
  return p.tracks_count ? { tracksCount: true, stockCount: p.stock_count ?? 0 } : { tracksCount: false, inStock: !!p.in_stock }
}

export async function fetchProducts(): Promise<Product[]> {
  const { data, error } = await supabase.from('products').select('*').order('name')
  if (error) throw new Error(error.message)
  return data as Product[]
}

/** Inserts when `existing` is null. Throws an Error with a message fit to show. */
export async function saveProduct(existing: Product | null, row: ProductInput): Promise<void> {
  // On edit, only save if nobody changed the product since it was opened (updated_at is stamped by a trigger).
  const { data, error } = existing
    ? await supabase.from('products').update(row).eq('id', existing.id).eq('updated_at', existing.updated_at).select('id')
    : await supabase.from('products').insert(row).select('id')
  if (error) throw new Error(error.code === '23505' ? 'A product with that name already exists.' : error.message)
  if (data.length === 0) throw new Error('Someone else changed or deleted this product. Cancel and open it again.')
}

export async function deleteProduct(id: number): Promise<void> {
  const { error } = await supabase.from('products').delete().eq('id', id)
  if (error) throw new Error(error.message)
}
