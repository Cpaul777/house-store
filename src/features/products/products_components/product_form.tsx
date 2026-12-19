import { useState, type FormEvent } from 'react'
import { centavosToInput, parsePesos } from '../../../utils/money'
import { useProductForm } from '../products_controller'
import type { Product } from '../products_model'

export function ProductForm({ product, isAdmin, done }: { product: Product | null; isAdmin: boolean; done: () => void }) {
  const { error, setError, busy, save: saveRow, remove: removeProduct } = useProductForm(product, done)
  const [tracksCount, setTracksCount] = useState(product?.tracks_count ?? true)

  function save(e: FormEvent<HTMLFormElement>) {
    e.preventDefault()
    const f = new FormData(e.currentTarget)
    const name = String(f.get('name')).trim()
    const cost = parsePesos(String(f.get('cost')))
    const price = parsePesos(String(f.get('price')))
    const count = Number(f.get('count'))
    if (!name) return setError('Enter a product name.')
    if (cost === null || price === null) return setError('Enter prices like 12 or 12.50.')
    if (tracksCount && !(Number.isInteger(count) && count >= 0)) return setError('Stock count must be a whole number, 0 or more.')

    saveRow({
      name,
      cost_centavos: cost,
      price_centavos: price,
      tracks_count: tracksCount,
      stock_count: tracksCount ? count : null,
      in_stock: tracksCount ? null : f.get('inStock') === 'on',
    })
  }

  function remove() {
    if (!product || !confirm(`Delete ${product.name}?`)) return
    removeProduct()
  }

  const pesos = (c?: number) => (c === undefined ? '' : centavosToInput(c))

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
