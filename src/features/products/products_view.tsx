import { useRef, useState } from 'react'
import { formatPesos } from '../../utils/money'
import { usePreferences } from '../../utils/preferences'
import { useProducts } from './products_controller'
import { pageOf, photoUrl, type Product } from './products_model'
import { PhotoViewer } from './products_components/photo_viewer'
import { ProductForm } from './products_components/product_form'
import { ScanPage } from './products_components/scan_page'
import { StockBadge } from './products_components/stock_badge'

export function ProductsView({ isAdmin, names }: { isAdmin: boolean; names: Map<string, string> }) {
  const { products, error, attention, load } = useProducts()
  const { showCost } = usePreferences()
  const [scanning, setScanning] = useState(false)
  const [search, setSearch] = useState('')
  const [editing, setEditing] = useState<Product | 'new' | null>(null)
  const [wantedPage, setWantedPage] = useState(0)
  const top = useRef<HTMLElement>(null)
  const [viewing, setViewing] = useState<Product | null>(null)

  if (scanning) {
    return (
      <ScanPage
        isAdmin={isAdmin}
        done={() => {
          setScanning(false)
          load()
        }}
      />
    )
  }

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
  const { shown, page, pages } = pageOf((products ?? []).filter((p) => p.name.toLowerCase().includes(q) || p.barcode?.includes(q)), wantedPage)

  function turnTo(next: number) {
    setWantedPage(next)
    top.current?.scrollIntoView()
  }

  return (
    <section className="stack" ref={top}>
      <div className="row">
        <input type="search" placeholder="Search products" value={search} onChange={(e) => { setSearch(e.target.value); setWantedPage(0) }} aria-label="Search products" />
        <button onClick={() => setScanning(true)}>Scan</button>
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
          <li key={p.id} className="product">
            {p.photo_path && (
              <button className="thumb" onClick={() => setViewing(p)} aria-label={`View photo of ${p.name}`}>
                <img src={photoUrl(p.photo_path)} alt="" loading="lazy" />
              </button>
            )}
            <button className="item" onClick={() => setEditing(p)}>
              {!p.photo_path && <span className="thumb" aria-hidden="true">{p.name.trim().charAt(0).toUpperCase()}</span>}
              <span className="label">
                <strong>{p.name}</strong>
                <small className="meta">
                  {showCost && p.cost_centavos !== null && <span>Cost {formatPesos(p.cost_centavos)}</span>}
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
      {pages > 1 && (
        <div className="pager" role="group" aria-label="Pages">
          <button onClick={() => turnTo(page - 1)} disabled={page === 0}>Previous</button>
          <span role="status">Page {page + 1} of {pages}</span>
          <button onClick={() => turnTo(page + 1)} disabled={page === pages - 1}>Next</button>
        </div>
      )}
      {viewing?.photo_path && <PhotoViewer name={viewing.name} src={photoUrl(viewing.photo_path)} onClose={() => setViewing(null)} />}
    </section>
  )
}
