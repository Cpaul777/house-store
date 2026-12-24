import { useState, type FormEvent } from 'react'
import { formatPesos } from '../../../utils/money'
import { canScan, useScan } from '../products_barcode_controller'
import { BAD_BARCODE, normalizeBarcode } from '../products_barcode_model'
import { photoUrl, type Product } from '../products_model'
import { BarcodeCamera } from './barcode_camera'
import { ProductForm } from './product_form'
import { StockBadge } from './stock_badge'

export function ScanPage({ isAdmin, done }: { isAdmin: boolean; done: () => void }) {
  const { step, handled, message, error, setError, busy, found, add, next, edit } = useScan()

  if (step.at === 'new' || step.at === 'edit') {
    return (
      <ProductForm
        product={step.at === 'edit' ? step.product : null}
        scanned={step.at === 'new' ? step : undefined}
        isAdmin={isAdmin}
        done={(saved) => next(saved && `${saved} is saved.`)}
      />
    )
  }

  function type(e: FormEvent<HTMLFormElement>) {
    e.preventDefault()
    const barcode = normalizeBarcode(String(new FormData(e.currentTarget).get('barcode')))
    if (!barcode) return setError(BAD_BARCODE)
    found(barcode)
  }

  return (
    <section className="stack">
      <div><button className="link" onClick={done}>← Products</button></div>
      <h2>Scan barcode</h2>
      {message && <p className="banner" role="status">{message}</p>}
      {step.at === 'known' && <KnownProduct key={step.product.id} product={step.product} busy={busy} add={add} edit={edit} />}
      {step.at === 'looking' && <p role="status">Looking it up…</p>}
      {error && <p className="error" role="alert">{error}</p>}
      {step.at === 'known' && <button onClick={() => next()}>Scan another</button>}
      {step.at === 'scan' && (
        <>
          {canScan
            ? <BarcodeCamera onCode={found} handled={handled} />
            : <p className="hint">This phone's browser can't scan with the camera. Chrome on an Android phone can. You can still type the number.</p>}
          <form onSubmit={type} className="row">
            <label>
              Or type the barcode number
              <input name="barcode" inputMode="numeric" autoComplete="off" required />
            </label>
            <button type="submit">Find</button>
          </form>
        </>
      )}
    </section>
  )
}

function KnownProduct({ product, busy, add, edit }: { product: Product; busy: boolean; add: (p: Product, quantity: number) => void; edit: (p: Product) => void }) {
  const [text, setText] = useState('1')
  const quantity = /^\d{1,4}$/.test(text) ? Number(text) : 0

  function submit(e: FormEvent) {
    e.preventDefault()
    if (quantity > 0 || !product.tracks_count) add(product, quantity)
  }

  return (
    <form onSubmit={submit} className="card stack">
      <div className="scanned">
        {product.photo_path && <img className="thumb" src={photoUrl(product.photo_path)} alt="" />}
        <strong>{product.name}</strong>
        <span className="right">
          <strong className="price">{formatPesos(product.price_centavos)}</strong>
          <StockBadge p={product} />
        </span>
      </div>
      {product.tracks_count && (
        <div className="row">
          <button type="button" className="step" aria-label="One less" disabled={quantity <= 1} onClick={() => setText(String(quantity - 1))}>−</button>
          <label>
            How many to add
            <input type="number" inputMode="numeric" min="1" max="9999" step="1" value={text} onChange={(e) => setText(e.target.value)} onFocus={(e) => e.target.select()} required />
          </label>
          <button type="button" className="step" aria-label="One more" disabled={quantity >= 9999} onClick={() => setText(String(quantity + 1))}>+</button>
        </div>
      )}
      <div className="row">
        <button type="button" onClick={() => edit(product)}>Edit product</button>
        {(product.tracks_count || !product.in_stock) && (
          <button type="submit" className="primary" disabled={busy}>{busy ? 'Saving…' : product.tracks_count ? 'Add stock' : 'Mark in stock'}</button>
        )}
      </div>
    </form>
  )
}
