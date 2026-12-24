import { supabase } from '../../utils/supabase'
import type { Product } from './products_model'

// One barcode per product, unique in the store (DEC-024).

/**
 * The one form a barcode is stored in, or null if it can't be a product barcode. The last digit is a check digit, so
 * most typing mistakes are caught. A 12-digit code (UPC-A) is the same code as its 13-digit form with a leading 0.
 */
export function normalizeBarcode(input: string): string | null {
  const digits = input.replace(/[\s-]/g, '')
  if (!/^(\d{8}|\d{12}|\d{13})$/.test(digits)) return null
  const code = digits.length === 12 ? `0${digits}` : digits
  const sum = [...code.slice(0, -1)].reverse().reduce((total, d, i) => total + Number(d) * (i % 2 === 0 ? 3 : 1), 0)
  return (10 - (sum % 10)) % 10 === Number(code.at(-1)) ? code : null
}

export const BAD_BARCODE = 'Check the barcode number. It has 8, 12 or 13 digits, printed under the bars.'

const SAME_READS = 2
const CLEAR_FRAMES = 6

/**
 * Decides when the camera has really read a barcode. Feed it what each frame saw; it returns a code once the same
 * one is seen twice in a row. `handled` is the barcode just dealt with: it is ignored until it leaves the picture, so
 * the item still in your hand isn't scanned again.
 */
export function makeScanReader(handled: string | null): (seen: readonly string[]) => string | null {
  let ignore = handled
  let last: string | null = null
  let reads = 0
  let clear = 0
  return (seen) => {
    const codes = seen.map(normalizeBarcode).filter((c) => c !== null)
    clear = ignore !== null && codes.includes(ignore) ? 0 : clear + 1
    if (clear >= CLEAR_FRAMES) ignore = null
    const code = codes.find((c) => c !== ignore) ?? null
    reads = code !== null && code === last ? reads + 1 : 1
    last = code
    return code !== null && reads >= SAME_READS ? code : null
  }
}

/** Asks the database, not the loaded list, so the stock shown is the stock right now. Throws if it can't ask within 6 seconds. */
export async function findByBarcode(barcode: string): Promise<Product | null> {
  const { data, error } = await supabase
    .from('products')
    .select('*')
    .eq('barcode', barcode)
    .retry(false) // its built-in retries take over 10 seconds; scanning again is quicker
    .abortSignal(AbortSignal.timeout(6000))
    .maybeSingle()
  if (error) throw new Error(error.message)
  return data as Product | null
}

/**
 * Adds to a counted product's stock, or marks an in/out product as in stock. Returns the product as saved.
 * Refused if it changed since it was scanned, so a repeated or simultaneous save can't add the stock twice.
 */
export async function addStock(product: Product, quantity: number): Promise<Product> {
  const { data, error } = await supabase
    .from('products')
    .update(product.tracks_count ? { stock_count: (product.stock_count ?? 0) + quantity } : { in_stock: true })
    .eq('id', product.id)
    .eq('updated_at', product.updated_at)
    .select('*')
  if (error) throw new Error(`${error.message}. Scan it again to see whether the stock was added.`)
  if (data.length === 0) throw new Error('This product changed after you scanned it. Scan it again to see its stock now.')
  return data[0] as Product
}

/** The product's name from Open Food Facts (free, public, no key), or null. Never throws: the name can be typed instead. */
export async function lookUpName(barcode: string): Promise<string | null> {
  try {
    const res = await fetch(`https://world.openfoodfacts.org/api/v2/product/${barcode}?fields=product_name`, {
      credentials: 'omit',
      referrerPolicy: 'no-referrer',
      signal: AbortSignal.timeout(6000),
    })
    const name: unknown = res.ok ? (await res.json())?.product?.product_name : null
    return typeof name === 'string' && name.trim() ? name.trim().slice(0, 100) : null
  } catch {
    return null
  }
}
