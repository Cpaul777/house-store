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
