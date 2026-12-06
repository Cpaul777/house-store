import { useCallback, useState, type FormEvent } from 'react'
import { supabase } from './lib/supabase'
import { useLoad } from './lib/useLoad'
import { formatPesos, parsePesos } from './lib/money'
import { allRows, assertValidEntry, balance, type EntryKind, type UtangEntry } from './lib/ledger'

interface CustomerBalance {
  customer_id: number
  name: string
  balance_centavos: number
}

interface EntryRow {
  id: number
  kind: EntryKind
  amount_centavos: number
  note: string | null
  created_by: string
  created_at: string
}

const KIND_LABEL: Record<EntryKind, string> = { charge: 'Utang', payment: 'Payment', correction: 'Correction' }

export default function Utang({ isAdmin, names }: { isAdmin: boolean; names: Map<string, string> }) {
  const [customers, setCustomers] = useState<CustomerBalance[] | null>(null)
  const [error, setError] = useState('')
  const [search, setSearch] = useState('')
  const [selected, setSelected] = useState<CustomerBalance | null>(null)
  const [adding, setAdding] = useState(false)
  const [saving, setSaving] = useState(false)

  const load = useCallback(
    () =>
      supabase.from('customer_balances').select('*').order('name').then(({ data, error }) => {
        if (error) return setError(error.message)
        setCustomers(data as CustomerBalance[])
        setError('')
      }),
    [],
  )

  useLoad(load)

  if (selected) {
    return (
      <CustomerLedger
        customer={selected}
        isAdmin={isAdmin}
        names={names}
        back={() => {
          setSelected(null)
          load()
        }}
      />
    )
  }

  async function addCustomer(e: FormEvent<HTMLFormElement>) {
    e.preventDefault()
    const f = new FormData(e.currentTarget)
    const name = String(f.get('name')).trim()
    const note = String(f.get('note')).trim() || null
    if (!name || saving) return
    setSaving(true)
    const { error } = await supabase.from('customers').insert({ name, note })
    setSaving(false)
    if (error) return setError(error.message)
    setAdding(false)
    load()
  }

  const q = search.trim().toLowerCase()
  const shown = (customers ?? []).filter((c) => c.name.toLowerCase().includes(q))
  const totalOwed = (customers ?? []).reduce((sum, c) => sum + Math.max(c.balance_centavos, 0), 0)

  return (
    <section className="stack">
      <p className="total">Total utang: <strong>{formatPesos(totalOwed)}</strong></p>
      <div className="row">
        <input type="search" placeholder="Search customers" value={search} onChange={(e) => setSearch(e.target.value)} aria-label="Search customers" />
        <button className="primary" onClick={() => setAdding(!adding)}>{adding ? 'Close' : 'Add'}</button>
      </div>
      {adding && (
        <form onSubmit={addCustomer} className="stack card">
          <label>
            Customer name
            <input name="name" required autoFocus />
          </label>
          <label>
            Note (optional)
            <input name="note" placeholder="e.g. neighbor, suki" />
          </label>
          <button type="submit" className="primary" disabled={saving}>{saving ? 'Saving…' : 'Save customer'}</button>
        </form>
      )}
      {error && <p className="error" role="alert">{error}</p>}
      {!customers && !error && <p>Loading…</p>}
      {customers && shown.length === 0 && (q ? <p className="empty">No customers match.</p> : !adding && (
        <div className="empty">
          <p>No customers yet. Add the first person who has utang.</p>
          <button onClick={() => setAdding(true)}>Add customer</button>
        </div>
      ))}
      <ul className="list">
        {shown.map((c) => (
          <li key={c.customer_id}>
            <button className="item" onClick={() => setSelected(c)}>
              <strong>{c.name}</strong>
              <span className={c.balance_centavos > 0 ? 'amount owes' : 'amount'}>{formatPesos(c.balance_centavos)}</span>
            </button>
          </li>
        ))}
      </ul>
    </section>
  )
}

function CustomerLedger({ customer, isAdmin, names, back }: { customer: CustomerBalance; isAdmin: boolean; names: Map<string, string>; back: () => void }) {
  const [entries, setEntries] = useState<EntryRow[] | null>(null)
  const [kind, setKind] = useState<EntryKind>('charge')
  const [lowers, setLowers] = useState(true)
  const [error, setError] = useState('')
  const [loadError, setLoadError] = useState('')
  const [busy, setBusy] = useState(false)

  const load = useCallback(
    () =>
      allRows<EntryRow>(async (beforeId) => {
        const { data, error } = await supabase
          .from('utang_entries')
          .select('id, kind, amount_centavos, note, created_by, created_at')
          .eq('customer_id', customer.customer_id)
          .lt('id', beforeId)
          .order('id', { ascending: false })
        if (error) throw new Error(error.message)
        return data as EntryRow[]
      }).then(
        (rows) => {
          setEntries(rows)
          setLoadError('')
        },
        (e: Error) => setLoadError(e.message),
      ),
    [customer.customer_id],
  )

  useLoad(load)

  async function add(e: FormEvent<HTMLFormElement>) {
    e.preventDefault()
    const formEl = e.currentTarget
    const f = new FormData(formEl)
    const amount = parsePesos(String(f.get('amount')))
    const note = String(f.get('note')).trim() || null
    if (amount === null || amount === 0) return setError('Enter an amount like 25 or 25.50.')
    if (kind === 'correction' && !note) return setError('Say what the correction is for.')
    const entry: UtangEntry = { kind, amountCentavos: kind === 'correction' && lowers ? -amount : amount }
    assertValidEntry(entry)

    setBusy(true)
    setError('')
    const { error } = await supabase
      .from('utang_entries')
      .insert({ customer_id: customer.customer_id, kind, amount_centavos: entry.amountCentavos, note })
    setBusy(false)
    if (error) {
      // The save may have reached the server even though the reply failed; show the list before a retry doubles it.
      await load()
      return setError(`${error.message}. It may have saved anyway: check the list below before trying again.`)
    }
    formEl.reset()
    load()
  }

  async function remove(r: EntryRow) {
    if (!confirm(`Delete this ${KIND_LABEL[r.kind].toLowerCase()} of ${formatPesos(Math.abs(r.amount_centavos))} for ${customer.name}? This can't be undone.`)) return
    setError('')
    const { error } = await supabase.from('utang_entries').delete().eq('id', r.id)
    if (error) return setError(error.message)
    load()
  }

  const owed = entries ? balance(entries.map((r) => ({ kind: r.kind, amountCentavos: r.amount_centavos }))) : null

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
            <button key={k} type="button" aria-pressed={kind === k} onClick={() => setKind(k)}>{KIND_LABEL[k]}</button>
          ))}
        </div>
        {kind === 'correction' && (
          <div className="segmented" role="group" aria-label="Correction direction">
            <button type="button" aria-pressed={lowers} onClick={() => setLowers(true)}>Lower what they owe</button>
            <button type="button" aria-pressed={!lowers} onClick={() => setLowers(false)}>Raise what they owe</button>
          </div>
        )}
        <label>
          Amount (₱)
          <input name="amount" inputMode="decimal" required />
        </label>
        <label>
          {kind === 'correction' ? 'Reason' : 'Note (optional)'}
          <input name="note" placeholder={kind === 'charge' ? 'e.g. 2 sardinas, 1 rice' : undefined} />
        </label>
        {error && <p className="error" role="alert">{error}</p>}
        <button type="submit" className="primary" disabled={busy}>{busy ? 'Saving…' : `Add ${KIND_LABEL[kind].toLowerCase()}`}</button>
      </form>

      <ul className="list">
        {entries?.length === 0 && <li>No entries yet.</li>}
        {entries?.map((r) => (
          <li key={r.id} className="entry">
            <span>
              <strong>{KIND_LABEL[r.kind]}</strong> {r.note && <>— {r.note}</>}
              <small className="meta">
                <span>{new Date(r.created_at).toLocaleString('en-PH', { dateStyle: 'medium', timeStyle: 'short' })}</span>
                <span>by {names.get(r.created_by) ?? '?'}</span>
              </small>
            </span>
            <span className={r.kind === 'payment' || r.amount_centavos < 0 ? 'amount paid' : 'amount owes'}>
              {r.kind === 'payment' || r.amount_centavos < 0 ? '−' : '+'}{formatPesos(Math.abs(r.amount_centavos))}
            </span>
            {isAdmin && <button className="danger" onClick={() => remove(r)}>Delete</button>}
          </li>
        ))}
      </ul>
      <p className="hint">Entries can't be edited. Fix mistakes with a correction; only an admin can delete one.</p>
    </section>
  )
}
