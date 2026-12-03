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
