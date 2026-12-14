import { supabase } from '../../utils/supabase'

// Utang is an append-only ledger; balances are computed, never stored (DEC-007).

export type EntryKind = 'charge' | 'payment' | 'correction'

export interface UtangEntry {
  kind: EntryKind
  /** Centavos. Positive for charge/payment; signed for correction (+ raises, - lowers what is owed). */
  amountCentavos: number
}

export function assertValidEntry(e: UtangEntry): void {
  if (!Number.isInteger(e.amountCentavos)) throw new Error('amount must be whole centavos')
  if (e.kind === 'correction' ? e.amountCentavos === 0 : e.amountCentavos <= 0) {
    throw new Error(`invalid ${e.kind} amount: ${e.amountCentavos}`)
  }
}

/** Every row, newest first. Supabase caps rows per request, so page by id until a page comes back empty. */
export async function allRows<T extends { id: number }>(page: (beforeId: number) => PromiseLike<T[]>): Promise<T[]> {
  const rows: T[] = []
  for (let before = Number.MAX_SAFE_INTEGER; ; before = rows[rows.length - 1].id) {
    const next = await page(before)
    if (next.length === 0) return rows
    rows.push(...next)
  }
}

// Mirrored by the customer_balances view in supabase/migrations; keep them in sync.
/** What the customer owes, in centavos. Negative means the store owes them (overpaid). */
export function balance(entries: readonly UtangEntry[]): number {
  return entries.reduce((sum, e) => {
    assertValidEntry(e)
    return e.kind === 'payment' ? sum - e.amountCentavos : sum + e.amountCentavos
  }, 0)
}

// --- Supabase reads/writes ---

export interface CustomerBalance {
  customer_id: number
  name: string
  balance_centavos: number
}

export interface EntryRow {
  id: number
  kind: EntryKind
  amount_centavos: number
  note: string | null
  created_by: string
  created_at: string
}

export const KIND_LABEL: Record<EntryKind, string> = { charge: 'Utang', payment: 'Payment', correction: 'Correction' }

export async function fetchCustomers(): Promise<CustomerBalance[]> {
  const { data, error } = await supabase.from('customer_balances').select('*').order('name')
  if (error) throw new Error(error.message)
  return data as CustomerBalance[]
}

export async function insertCustomer(name: string, note: string | null): Promise<void> {
  const { error } = await supabase.from('customers').insert({ name, note })
  if (error) throw new Error(error.message)
}

export function fetchEntries(customerId: number): Promise<EntryRow[]> {
  return allRows<EntryRow>(async (beforeId) => {
    const { data, error } = await supabase
      .from('utang_entries')
      .select('id, kind, amount_centavos, note, created_by, created_at')
      .eq('customer_id', customerId)
      .lt('id', beforeId)
      .order('id', { ascending: false })
    if (error) throw new Error(error.message)
    return data as EntryRow[]
  })
}

export async function insertEntry(customerId: number, entry: UtangEntry, note: string | null): Promise<void> {
  const { error } = await supabase
    .from('utang_entries')
    .insert({ customer_id: customerId, kind: entry.kind, amount_centavos: entry.amountCentavos, note })
  if (error) throw new Error(error.message)
}

export async function deleteEntry(id: number): Promise<void> {
  const { error } = await supabase.from('utang_entries').delete().eq('id', id)
  if (error) throw new Error(error.message)
}

export function rowsBalance(rows: readonly EntryRow[]): number {
  return balance(rows.map((r) => ({ kind: r.kind, amountCentavos: r.amount_centavos })))
}

// --- Charging from the product list (saved as one charge; the items live only in its note) ---

export interface PriceItem {
  id: number
  name: string
  price_centavos: number
}

export interface ChargeItem extends PriceItem {
  qty: number
}

/** Names and selling prices only. Its own read, because a feature doesn't import another (architecture.md). */
export async function fetchPriceList(): Promise<PriceItem[]> {
  const { data, error } = await supabase.from('products').select('id, name, price_centavos').order('name')
  if (error) throw new Error(error.message)
  return data as PriceItem[]
}

export function itemsTotal(items: readonly ChargeItem[]): number {
  return items.reduce((sum, i) => sum + i.price_centavos * i.qty, 0)
}

/** e.g. "2× Sardinas, 1× Rice". */
export function itemsNote(items: readonly ChargeItem[]): string {
  return items.map((i) => `${i.qty}× ${i.name}`).join(', ')
}

/** What was owed right after each entry, for rows ordered newest first (as fetchEntries returns them). */
export function balancesAfter(rows: readonly EntryRow[]): number[] {
  let after = rowsBalance(rows)
  return rows.map((r) => {
    const b = after
    after -= r.kind === 'payment' ? -r.amount_centavos : r.amount_centavos
    return b
  })
}
