import { useCallback, useState } from 'react'
import { useLoad } from '../../utils/use_load'
import { deleteProduct, fetchProducts, isLowStock, isOutOfStock, photoUrl, saveProduct, shrinkPhoto, stockOf, type Product, type ProductInput } from './products_model'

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

/** Saving or deleting one product. `done` runs after either, with the product's name if it was saved. */
export function useProductForm(product: Product | null, done: (saved?: string) => void) {
  const [error, setError] = useState('')
  const [busy, setBusy] = useState(false)
  // undefined: leave the saved photo alone. null: remove it.
  const [picked, setPicked] = useState<{ blob: Blob; url: string } | null>()
  const [preparing, setPreparing] = useState(false)

  const savedUrl = product?.photo_path ? photoUrl(product.photo_path) : null
  const photoSrc = picked === undefined ? savedUrl : (picked?.url ?? null)

  async function pickPhoto(file: File): Promise<void> {
    setPreparing(true)
    setError('')
    try {
      const blob = await shrinkPhoto(file)
      setPicked({ blob, url: URL.createObjectURL(blob) })
    } catch (e) {
      setError(message(e))
    } finally {
      setPreparing(false)
    }
  }

  const clearPhoto = () => setPicked(savedUrl ? null : undefined)

  async function save(row: ProductInput): Promise<void> {
    setBusy(true)
    try {
      await saveProduct(product, row, picked && picked.blob)
    } catch (e) {
      return setError(message(e))
    } finally {
      setBusy(false)
    }
    done(row.name)
  }

  async function remove(): Promise<void> {
    if (!product) return
    try {
      await deleteProduct(product)
    } catch (e) {
      return setError(message(e))
    }
    done()
  }

  return { error, setError, busy, save, remove, photoSrc, preparing, pickPhoto, clearPhoto }
}
