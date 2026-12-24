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

// --- Pages ---

export const PAGE_SIZE = 30

/** One page of a list, counting from 0. A page past the end (a search or delete shortened the list) gives the last one. */
export function pageOf<T>(items: readonly T[], wanted: number): { shown: T[]; page: number; pages: number } {
  const pages = Math.max(1, Math.ceil(items.length / PAGE_SIZE))
  const page = Math.min(wanted, pages - 1)
  return { shown: items.slice(page * PAGE_SIZE, (page + 1) * PAGE_SIZE), page, pages }
}

// --- Supabase reads/writes ---

export interface Product {
  id: number
  name: string
  /** Null when the cost isn't known yet, which is not the same as 0. */
  cost_centavos: number | null
  price_centavos: number
  tracks_count: boolean
  stock_count: number | null
  in_stock: boolean | null
  /** File name in the product-photos bucket (DEC-022). */
  photo_path: string | null
  /** As normalizeBarcode returns it; no two products share one (DEC-024). */
  barcode: string | null
  updated_by: string
  updated_at: string
}

/** The columns set from the form's fields. saveProduct sets photo_path; the database fills the rest. */
export type ProductInput = Pick<Product, 'name' | 'cost_centavos' | 'price_centavos' | 'tracks_count' | 'stock_count' | 'in_stock' | 'barcode'>

export function stockOf(p: Product): Stock {
  return p.tracks_count ? { tracksCount: true, stockCount: p.stock_count ?? 0 } : { tracksCount: false, inStock: !!p.in_stock }
}

/**
 * Every product, so search and the low-stock count cover all pages. The rows are small; photos load per page.
 * Supabase caps rows per request, so keep asking until `count` is reached.
 */
export async function fetchProducts(): Promise<Product[]> {
  const rows: Product[] = []
  for (;;) {
    const { data, error, count } = await supabase
      .from('products')
      .select('*', { count: 'exact' })
      .order('name')
      .range(rows.length, rows.length + 999)
    if (error) throw new Error(error.message)
    rows.push(...(data as Product[]))
    if (data.length === 0 || rows.length >= (count ?? 0)) return rows
  }
}

// --- Photos: one public bucket, a new random file name per upload, so a URL never changes content (DEC-022) ---

const photos = () => supabase.storage.from('product-photos')
const PHOTO_MAX_PX = 800

export function photoUrl(path: string): string {
  return photos().getPublicUrl(path).data.publicUrl
}

/** Phone photos are several MB; this makes a JPEG of roughly 100 KB. The list shows the same file, scaled down. */
export async function shrinkPhoto(file: Blob): Promise<Blob> {
  const bitmap = await createImageBitmap(file).catch(() => {
    throw new Error("That file can't be opened as a photo. Try another one.")
  })
  const scale = Math.min(1, PHOTO_MAX_PX / Math.max(bitmap.width, bitmap.height))
  const canvas = document.createElement('canvas')
  canvas.width = Math.max(1, Math.round(bitmap.width * scale))
  canvas.height = Math.max(1, Math.round(bitmap.height * scale))
  const ctx = canvas.getContext('2d')!
  // JPEG has no transparency; without this, see-through areas turn black.
  ctx.fillStyle = 'white'
  ctx.fillRect(0, 0, canvas.width, canvas.height)
  ctx.drawImage(bitmap, 0, 0, canvas.width, canvas.height)
  bitmap.close()
  const blob = await new Promise<Blob | null>((done) => canvas.toBlob(done, 'image/jpeg', 0.8))
  if (!blob) throw new Error("That photo couldn't be prepared. Try another one.")
  return blob
}

async function uploadPhoto(photo: Blob): Promise<string> {
  const path = `${crypto.randomUUID()}.jpg`
  const { error } = await photos().upload(path, photo, { cacheControl: '31536000' })
  if (error) throw new Error(`The photo couldn't be uploaded, so nothing was saved: ${error.message}`)
  return path
}

/** Best effort: a leftover file nobody links to is harmless, so a failure here is not shown. */
async function removePhoto(path: string | null): Promise<void> {
  if (path) await photos().remove([path]).catch(() => {})
}

/**
 * Inserts when `existing` is null. `photo`: a new one, null to remove it, or undefined to leave it alone.
 * Throws an Error with a message fit to show.
 */
export async function saveProduct(existing: Product | null, input: ProductInput, photo?: Blob | null): Promise<void> {
  const uploaded = photo ? await uploadPhoto(photo) : null
  const row = photo === undefined ? input : { ...input, photo_path: uploaded }
  // On edit, only save if nobody changed the product since it was opened (updated_at is stamped by a trigger).
  const { data, error } = existing
    ? await supabase.from('products').update(row).eq('id', existing.id).eq('updated_at', existing.updated_at).select('id')
    : await supabase.from('products').insert(row).select('id')
  if (error) {
    // Only an error with a code came from the database. Without one the save may have gone through, so keep its photo.
    if (error.code) await removePhoto(uploaded)
    if (error.code !== '23505') throw new Error(error.message)
    throw new Error(error.message.includes('products_barcode_key') ? 'Another product already has that barcode.' : 'A product with that name already exists.')
  }
  if (data.length === 0) {
    await removePhoto(uploaded)
    throw new Error('Someone else changed or deleted this product. Cancel and open it again.')
  }
  if (photo !== undefined) await removePhoto(existing?.photo_path ?? null)
}

export async function deleteProduct(product: Product): Promise<void> {
  // RLS hides a refused delete as zero rows, so check before removing the photo.
  const { data, error } = await supabase.from('products').delete().eq('id', product.id).select('id')
  if (error) throw new Error(error.message)
  if (data.length > 0) await removePhoto(product.photo_path)
}
