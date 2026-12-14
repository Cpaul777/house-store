import { useState } from 'react'
import { formatPesos } from '../../utils/money'
import { useProducts } from './products_controller'
import type { Product } from './products_model'
import { ProductForm } from './products_components/product_form'
import { StockBadge } from './products_components/stock_badge'

export function ProductsView({ isAdmin, names }: { isAdmin: boolean; names: Map<string, string> }) {
  const { products, error, attention, load } = useProducts()
  const [search, setSearch] = useState('')
  const [editing, setEditing] = useState<Product | 'new' | null>(null)

  if (editing) {
    return (
      <ProductForm
        product={editing === 'new' ? null : editing}
        isAdmin={isAdmin}
        done={() => {
          setEditing(null)
          load()
        }}
      />
    )
  }

  const q = search.trim().toLowerCase()
  const shown = (products ?? []).filter((p) => p.name.toLowerCase().includes(q))

  return (
    <section className="stack">
      <div className="row">
        <input type="search" placeholder="Search products" value={search} onChange={(e) => setSearch(e.target.value)} aria-label="Search products" />
        <button className="primary" onClick={() => setEditing('new')}>Add</button>
      </div>
      {attention > 0 && <p className="banner">{attention} product{attention > 1 ? 's' : ''} low or out of stock.</p>}
      {error && <p className="error" role="alert">{error}</p>}
      {!products && !error && <p>Loading…</p>}
      {products && shown.length === 0 && (q ? <p className="empty">No products match.</p> : (
        <div className="empty">
          <p>No products yet. Add one so everyone charges the same price.</p>
          <button onClick={() => setEditing('new')}>Add product</button>
        </div>
      ))}
      <ul className="list">
        {shown.map((p) => (
          <li key={p.id}>
            <button className="item" onClick={() => setEditing(p)}>
              <span>
                <strong>{p.name}</strong>
                <small className="meta">
                  <span>Cost {formatPesos(p.cost_centavos)}</span>
                  <span>by {names.get(p.updated_by) ?? '?'}</span>
                </small>
              </span>
              <span className="right">
                <strong className="price">{formatPesos(p.price_centavos)}</strong>
                <StockBadge p={p} />
              </span>
            </button>
          </li>
        ))}
      </ul>
    </section>
  )
}
