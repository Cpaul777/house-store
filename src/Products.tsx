import { useCallback, useState, type FormEvent } from 'react'
import { supabase } from './lib/supabase'
import { useLoad } from './lib/useLoad'
import { formatPesos, parsePesos } from './lib/money'
import { isLowStock, isOutOfStock, type Stock } from './lib/stock'

interface Product {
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

function stockOf(p: Product): Stock {
  return p.tracks_count ? { tracksCount: true, stockCount: p.stock_count ?? 0 } : { tracksCount: false, inStock: !!p.in_stock }
}

function StockBadge({ p }: { p: Product }) {
  const s = stockOf(p)
  if (isOutOfStock(s)) return <span className="badge out">Out of stock</span>
  if (isLowStock(s)) return <span className="badge low">Low: {p.stock_count} left</span>
  return <span className="badge">{p.tracks_count ? `${p.stock_count} left` : 'In stock'}</span>
}

export default function Products({ isAdmin, names }: { isAdmin: boolean; names: Map<string, string> }) {
  const [products, setProducts] = useState<Product[] | null>(null)
  const [error, setError] = useState('')
  const [search, setSearch] = useState('')
  const [editing, setEditing] = useState<Product | 'new' | null>(null)

  const load = useCallback(
    () =>
      supabase.from('products').select('*').order('name').then(({ data, error }) => {
        if (error) return setError(error.message)
        setProducts(data as Product[])
        setError('')
      }),
    [],
  )

  useLoad(load)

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
  const attention = (products ?? []).filter((p) => isOutOfStock(stockOf(p)) || isLowStock(stockOf(p))).length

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

function ProductForm({ product, isAdmin, done }: { product: Product | null; isAdmin: boolean; done: () => void }) {
  const [tracksCount, setTracksCount] = useState(product?.tracks_count ?? true)
  const [error, setError] = useState('')
  const [busy, setBusy] = useState(false)

  async function save(e: FormEvent<HTMLFormElement>) {
    e.preventDefault()
    const f = new FormData(e.currentTarget)
    const name = String(f.get('name')).trim()
    const cost = parsePesos(String(f.get('cost')))
    const price = parsePesos(String(f.get('price')))
    const count = Number(f.get('count'))
    if (!name) return setError('Enter a product name.')
    if (cost === null || price === null) return setError('Enter prices like 12 or 12.50.')
    if (tracksCount && !(Number.isInteger(count) && count >= 0)) return setError('Stock count must be a whole number, 0 or more.')

    const row = {
      name,
      cost_centavos: cost,
      price_centavos: price,
      tracks_count: tracksCount,
      stock_count: tracksCount ? count : null,
      in_stock: tracksCount ? null : f.get('inStock') === 'on',
    }
    setBusy(true)
    // On edit, only save if nobody changed the product since it was opened (updated_at is stamped by a trigger).
    const { data, error } = product
      ? await supabase.from('products').update(row).eq('id', product.id).eq('updated_at', product.updated_at).select('id')
      : await supabase.from('products').insert(row).select('id')
    setBusy(false)
    if (error) setError(error.code === '23505' ? 'A product with that name already exists.' : error.message)
    else if (data.length === 0) setError('Someone else changed or deleted this product. Cancel and open it again.')
    else done()
  }

  async function remove() {
    if (!product || !confirm(`Delete ${product.name}?`)) return
    const { error } = await supabase.from('products').delete().eq('id', product.id)
    if (error) setError(error.message)
    else done()
  }

  const pesos = (c?: number) => (c === undefined ? '' : (c / 100).toFixed(2))

  return (
    <form onSubmit={save} className="stack">
      <h2>{product ? 'Edit product' : 'New product'}</h2>
      <label>
        Name
        <input name="name" defaultValue={product?.name} required />
      </label>
      <div className="row">
        <label>
          Cost price (₱)
          <input name="cost" inputMode="decimal" defaultValue={pesos(product?.cost_centavos)} required />
        </label>
        <label>
          Selling price (₱)
          <input name="price" inputMode="decimal" defaultValue={pesos(product?.price_centavos)} required />
        </label>
      </div>
      <fieldset>
        <legend>Stock</legend>
        <label className="inline">
          <input type="radio" checked={tracksCount} onChange={() => setTracksCount(true)} /> Count items
        </label>
        <label className="inline">
          <input type="radio" checked={!tracksCount} onChange={() => setTracksCount(false)} /> Just in / out (e.g. cigarette packs)
        </label>
        {tracksCount ? (
          <label>
            How many on hand
            <input name="count" type="number" min="0" step="1" inputMode="numeric" defaultValue={product?.stock_count ?? 0} required />
          </label>
        ) : (
          <label className="inline">
            <input name="inStock" type="checkbox" defaultChecked={product?.in_stock ?? true} /> In stock
          </label>
        )}
      </fieldset>
      {error && <p className="error" role="alert">{error}</p>}
      <div className="row">
        <button type="button" onClick={done}>Cancel</button>
        <button type="submit" className="primary" disabled={busy}>{busy ? 'Saving…' : 'Save'}</button>
      </div>
      {product && isAdmin && (
        <button type="button" className="danger" onClick={remove}>Delete product</button>
      )}
    </form>
  )
}
