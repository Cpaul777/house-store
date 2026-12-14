import { isLowStock, isOutOfStock, stockOf, type Product } from '../products_model'

export function StockBadge({ p }: { p: Product }) {
  const s = stockOf(p)
  if (isOutOfStock(s)) return <span className="badge out">Out of stock</span>
  if (isLowStock(s)) return <span className="badge low">Low: {p.stock_count} left</span>
  return <span className="badge">{p.tracks_count ? `${p.stock_count} left` : 'In stock'}</span>
}
