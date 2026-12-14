import { useCallback, useState } from 'react'
import { useLoad } from '../../utils/use_load'
import {
  assertValidEntry,
  deleteEntry,
  fetchCustomers,
  fetchEntries,
  fetchPriceList,
  insertCustomer,
  insertEntry,
  rowsBalance,
  type CustomerBalance,
  type EntryRow,
  type PriceItem,
  type UtangEntry,
} from './utang_model'

const message = (e: unknown) => (e instanceof Error ? e.message : String(e))

/** Product names and prices for charging by item. `error` is set if they couldn't load; typing an amount still works. */
export function usePriceList() {
  const [prices, setPrices] = useState<PriceItem[]>([])
  const [error, setError] = useState('')
  const load = useCallback(
    () =>
      fetchPriceList().then(
        (rows) => {
          setPrices(rows)
          setError('')
        },
        (e) => setError(message(e)),
      ),
    [],
  )
  useLoad(load)
  return { prices, error }
}

/** The customer list with balances. */
export function useCustomers() {
  const [customers, setCustomers] = useState<CustomerBalance[] | null>(null)
  const [error, setError] = useState('')
  const [saving, setSaving] = useState(false)

  const load = useCallback(
    () =>
      fetchCustomers().then(
        (rows) => {
          setCustomers(rows)
          setError('')
        },
        (e) => setError(message(e)),
      ),
    [],
  )

  useLoad(load)

  /** Returns true when the customer was saved. */
  async function addCustomer(name: string, note: string | null): Promise<boolean> {
    if (saving) return false
    setSaving(true)
    try {
      await insertCustomer(name, note)
    } catch (e) {
      setError(message(e))
      return false
    } finally {
      setSaving(false)
    }
    load()
    return true
  }

  const totalOwed = (customers ?? []).reduce((sum, c) => sum + Math.max(c.balance_centavos, 0), 0)

  return { customers, error, saving, totalOwed, load, addCustomer }
}

/** One customer's entries, newest first, and the actions on them. */
export function useCustomerLedger(customerId: number) {
  const [entries, setEntries] = useState<EntryRow[] | null>(null)
  const [error, setError] = useState('')
  const [loadError, setLoadError] = useState('')
  const [busy, setBusy] = useState(false)

  const load = useCallback(
    () =>
      fetchEntries(customerId).then(
        (rows) => {
          setEntries(rows)
          setLoadError('')
        },
        (e) => setLoadError(message(e)),
      ),
    [customerId],
  )

  useLoad(load)

  /** Returns true when the entry was saved. */
  async function addEntry(entry: UtangEntry, note: string | null): Promise<boolean> {
    assertValidEntry(entry)
    setBusy(true)
    setError('')
    try {
      await insertEntry(customerId, entry, note)
    } catch (e) {
      setBusy(false)
      // The save may have reached the server even though the reply failed; show the list before a retry doubles it.
      await load()
      setError(`${message(e)}. It may have saved anyway: check the list below before trying again.`)
      return false
    }
    setBusy(false)
    load()
    return true
  }

  async function removeEntry(id: number): Promise<void> {
    setError('')
    try {
      await deleteEntry(id)
    } catch (e) {
      return setError(message(e))
    }
    load()
  }

  const owed = entries ? rowsBalance(entries) : null

  return { entries, owed, error, setError, loadError, busy, load, addEntry, removeEntry }
}
