import { useCallback, useState } from 'react'
import { useLoad } from '../../utils/use_load'
import { deleteProduct, fetchProducts, isLowStock, isOutOfStock, saveProduct, stockOf, type Product, type ProductInput } from './products_model'

const message = (e: unknown) => (e instanceof Error ? e.message : String(e))

/** The product list. */
export function useProducts() {
  const [products, setProducts] = useState<Product[] | null>(null)
  const [error, setError] = useState('')

  const load = useCallback(
    () =>
      fetchProducts().then(
        (rows) => {
          setProducts(rows)
          setError('')
        },
        (e) => setError(message(e)),
      ),
    [],
  )

  useLoad(load)

  const attention = (products ?? []).filter((p) => isOutOfStock(stockOf(p)) || isLowStock(stockOf(p))).length

  return { products, error, attention, load }
}

/** Saving or deleting one product. `done` runs after a successful save or delete. */
export function useProductForm(product: Product | null, done: () => void) {
  const [error, setError] = useState('')
  const [busy, setBusy] = useState(false)

  async function save(row: ProductInput): Promise<void> {
    setBusy(true)
    try {
      await saveProduct(product, row)
    } catch (e) {
      return setError(message(e))
    } finally {
      setBusy(false)
    }
    done()
  }

  async function remove(): Promise<void> {
    if (!product) return
    try {
      await deleteProduct(product.id)
    } catch (e) {
      return setError(message(e))
    }
    done()
  }

  return { error, setError, busy, save, remove }
}
