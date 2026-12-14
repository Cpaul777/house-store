import { Fragment, useMemo, useState, type FormEvent } from 'react'
import { formatPesos, parsePesos } from '../../../utils/money'
import { useCustomerLedger, usePriceList } from '../utang_controller'
import { KIND_LABEL, balancesAfter, itemsNote, itemsTotal, type ChargeItem, type CustomerBalance, type EntryKind, type EntryRow, type PriceItem } from '../utang_model'

/** "Today", "Yesterday", or a date like "Dec 3, 2026". */
function dayLabel(iso: string): string {
  const d = new Date(iso).toDateString()
  const now = new Date()
  if (d === now.toDateString()) return 'Today'
  now.setDate(now.getDate() - 1)
  if (d === now.toDateString()) return 'Yesterday'
  return new Date(iso).toLocaleDateString('en-PH', { dateStyle: 'medium' })
}

export function CustomerLedger({ customer, isAdmin, names, back }: { customer: CustomerBalance; isAdmin: boolean; names: Map<string, string>; back: () => void }) {
  const { entries, owed, error, setError, loadError, busy, load, addEntry, removeEntry } = useCustomerLedger(customer.customer_id)
  const [kind, setKind] = useState<EntryKind>('charge')
  const [lowers, setLowers] = useState(true)
  const balances = useMemo(() => entries && balancesAfter(entries), [entries])
  const { prices, error: priceError } = usePriceList()
  const [items, setItems] = useState<ChargeItem[]>([])
  const [query, setQuery] = useState('')
  const [amountText, setAmountText] = useState('')
  const q = query.trim().toLowerCase()
  const matches = q ? prices.filter((p) => p.name.toLowerCase().includes(q)).slice(0, 6) : []

  // Picking items fills in the amount; the member can still change it before saving.
  function setItemsAndAmount(next: ChargeItem[]) {
    setItems(next)
    setAmountText(next.length ? formatPesos(itemsTotal(next)) : '')
  }

  function addItem(p: PriceItem) {
    setItemsAndAmount(items.some((i) => i.id === p.id) ? items.map((i) => (i.id === p.id ? { ...i, qty: i.qty + 1 } : i)) : [...items, { ...p, qty: 1 }])
    setQuery('')
  }

  function changeQty(id: number, by: number) {
    setItemsAndAmount(items.map((i) => (i.id === id ? { ...i, qty: i.qty + by } : i)).filter((i) => i.qty > 0))
  }

  function pickKind(k: EntryKind) {
    setKind(k)
    if (k !== 'charge' && items.length) setItemsAndAmount([])
  }

  async function add(e: FormEvent<HTMLFormElement>) {
    e.preventDefault()
    const formEl = e.currentTarget
    const typed = String(new FormData(formEl).get('note')).trim()
    const amount = amountText.trim() === '' && items.length ? itemsTotal(items) : parsePesos(amountText)
    const note = [itemsNote(items), typed].filter(Boolean).join('; ') || null
    if (amount === null || amount === 0) return setError('Enter an amount like 25 or 25.50.')
    if (kind === 'correction' && !typed) return setError('Say what the correction is for.')
    if (await addEntry({ kind, amountCentavos: kind === 'correction' && lowers ? -amount : amount }, note)) {
      formEl.reset()
      setItemsAndAmount([])
    }
  }

  function remove(r: EntryRow) {
    if (!confirm(`Delete this ${KIND_LABEL[r.kind].toLowerCase()} of ${formatPesos(Math.abs(r.amount_centavos))} for ${customer.name}? This can't be undone.`)) return
    removeEntry(r.id)
  }

  return (
    <section className="stack">
      <button className="link" onClick={back}>← All customers</button>
      <h2>{customer.name}</h2>
      <p className="total">
        {owed === null ? (loadError ? null : 'Loading…') : owed < 0 ? <>Overpaid: <strong>{formatPesos(-owed)}</strong></> : <>Owes: <strong>{formatPesos(owed)}</strong></>}
      </p>
      {loadError && (
        <div className="stack">
          <p className="error" role="alert">Couldn't load entries: {loadError}</p>
          <button onClick={load}>Try again</button>
        </div>
      )}

      <form onSubmit={add} className="stack card">
        <div className="segmented" role="group" aria-label="Entry type">
          {(Object.keys(KIND_LABEL) as EntryKind[]).map((k) => (
            <button key={k} type="button" aria-pressed={kind === k} onClick={() => pickKind(k)}>{KIND_LABEL[k]}</button>
          ))}
        </div>
        {kind === 'correction' && (
          <div className="segmented" role="group" aria-label="Correction direction">
            <button type="button" aria-pressed={lowers} onClick={() => setLowers(true)}>Lower what they owe</button>
            <button type="button" aria-pressed={!lowers} onClick={() => setLowers(false)}>Raise what they owe</button>
          </div>
        )}
        {kind === 'charge' && (
          <>
            <label>
              Add products (optional)
              <input
                type="search"
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                // Enter picks the first match instead of saving the charge.
                onKeyDown={(e) => {
                  if (e.key !== 'Enter') return
                  e.preventDefault()
                  if (matches[0]) addItem(matches[0])
                }}
                placeholder="Search products"
              />
            </label>
            {priceError && <p className="error" role="alert">Couldn't load products: {priceError}. You can still type the amount.</p>}
            {q && (
              <ul className="list" aria-label="Matching products">
                {matches.length === 0 && <li className="entry">No product matches.</li>}
                {matches.map((p) => (
                  <li key={p.id}>
                    <button type="button" className="item" onClick={() => addItem(p)}>
                      <span>{p.name}</span>
                      <span>{formatPesos(p.price_centavos)}</span>
                    </button>
                  </li>
                ))}
              </ul>
            )}
            {items.length > 0 && (
              <ul className="list" aria-label="Products charged">
                {items.map((i) => (
                  <li key={i.id} className="entry">
                    <span>
                      {i.name}
                      <small>{formatPesos(i.price_centavos)} each</small>
                    </span>
                    <span className="qty">
                      <button type="button" aria-label={`One less ${i.name}`} onClick={() => changeQty(i.id, -1)}>−</button>
                      <span>{i.qty}</span>
                      <button type="button" aria-label={`One more ${i.name}`} onClick={() => changeQty(i.id, 1)}>+</button>
                    </span>
                  </li>
                ))}
              </ul>
            )}
          </>
        )}
        <label>
          Amount (₱)
          <input name="amount" inputMode="decimal" value={amountText} onChange={(e) => setAmountText(e.target.value)} required={!items.length} />
        </label>
        <label>
          {kind === 'correction' ? 'Reason' : 'Note (optional)'}
          <input name="note" placeholder={kind === 'charge' && !items.length ? 'e.g. 2 sardinas, 1 rice' : undefined} />
        </label>
        {error && <p className="error" role="alert">{error}</p>}
        <button type="submit" className="primary" disabled={busy}>{busy ? 'Saving…' : `Add ${KIND_LABEL[kind].toLowerCase()}`}</button>
      </form>

      <ul className="list">
        {entries?.length === 0 && <li>No entries yet.</li>}
        {entries?.map((r, i) => {
          const day = dayLabel(r.created_at)
          const after = balances![i]
          return (
            <Fragment key={r.id}>
              {(i === 0 || dayLabel(entries[i - 1].created_at) !== day) && <li className="day">{day}</li>}
              <li className="entry">
                <span>
                  <strong>{KIND_LABEL[r.kind]}</strong> {r.note && <>— {r.note}</>}
                  <small className="meta">
                    <span>{new Date(r.created_at).toLocaleTimeString('en-PH', { timeStyle: 'short' })}</span>
                    <span>by {names.get(r.created_by) ?? '?'}</span>
                  </small>
                </span>
                <span className="right">
                  <span className={r.kind === 'payment' || r.amount_centavos < 0 ? 'amount paid' : 'amount owes'}>
                    {r.kind === 'payment' || r.amount_centavos < 0 ? '−' : '+'}{formatPesos(Math.abs(r.amount_centavos))}
                  </span>
                  <small>{after < 0 ? `Overpaid ${formatPesos(-after)}` : `Owes ${formatPesos(after)}`}</small>
                </span>
                {isAdmin && <button className="danger" onClick={() => remove(r)}>Delete</button>}
              </li>
            </Fragment>
          )
        })}
      </ul>
      <p className="hint">Entries can't be edited. Fix mistakes with a correction; only an admin can delete one.</p>
    </section>
  )
}
