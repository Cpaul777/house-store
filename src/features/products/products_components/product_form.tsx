import { useRef, useState, type ChangeEvent, type FormEvent } from 'react'
import { centavosToInput, parsePesos } from '../../../utils/money'
import { useProductForm } from '../products_controller'
import type { Product } from '../products_model'

export function ProductForm({ product, isAdmin, done }: { product: Product | null; isAdmin: boolean; done: () => void }) {
  const { error, setError, busy, save: saveRow, remove: removeProduct, photoSrc, preparing, pickPhoto, clearPhoto } = useProductForm(product, done)
  const camera = useRef<HTMLInputElement>(null)
  const gallery = useRef<HTMLInputElement>(null)
  const [tracksCount, setTracksCount] = useState(product?.tracks_count ?? true)

  function save(e: FormEvent<HTMLFormElement>) {
    e.preventDefault()
    const f = new FormData(e.currentTarget)
    const name = String(f.get('name')).trim()
    const costText = String(f.get('cost')).trim()
    const cost = costText ? parsePesos(costText) : null
    const price = parsePesos(String(f.get('price')))
    const count = Number(f.get('count'))
    if (!name) return setError('Enter a product name.')
    if ((costText && cost === null) || price === null) return setError('Enter prices like 12 or 12.50.')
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

  function pick(e: ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0]
    e.target.value = '' // so picking the same file again still counts as a change
    if (file) pickPhoto(file)
  }

  function remove() {
    if (!product || !confirm(`Delete ${product.name}?`)) return
    removeProduct()
  }

  const pesos = (c?: number | null) => (c == null ? '' : centavosToInput(c))

  return (
    <form onSubmit={save} className="stack">
      <h2>{product ? 'Edit product' : 'New product'}</h2>
      <label>
        Name
        <input name="name" defaultValue={product?.name} required />
      </label>
      <div className="row">
        <label>
          Cost, optional (₱)
          <input name="cost" inputMode="decimal" defaultValue={pesos(product?.cost_centavos)} />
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
      <fieldset>
        <legend>Photo (optional)</legend>
        {photoSrc && <img className="photo-preview" src={photoSrc} alt="Product photo" />}
        {preparing && <p role="status">Getting the photo ready…</p>}
        <div className="row">
          <button type="button" onClick={() => camera.current?.click()} disabled={preparing || busy}>Take photo</button>
          <button type="button" onClick={() => gallery.current?.click()} disabled={preparing || busy}>Choose photo</button>
        </div>
        {/* Two inputs: `capture` opens the camera directly, and without it some phones offer only the gallery. */}
        <input ref={camera} type="file" accept="image/*" capture="environment" aria-label="Take photo" onChange={pick} hidden />
        <input ref={gallery} type="file" accept="image/*" aria-label="Choose photo" onChange={pick} hidden />
        {photoSrc && <button type="button" onClick={clearPhoto} disabled={preparing || busy}>Remove photo</button>}
      </fieldset>
      {error && <p className="error" role="alert">{error}</p>}
      <div className="row">
        <button type="button" onClick={done}>Cancel</button>
        <button type="submit" className="primary" disabled={busy || preparing}>{busy ? 'Saving…' : 'Save'}</button>
      </div>
      {product && isAdmin && (
        <button type="button" className="danger" onClick={remove}>Delete product</button>
      )}
    </form>
  )
}
