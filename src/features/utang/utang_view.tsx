import { useState, type FormEvent } from 'react'
import { formatPesos } from '../../utils/money'
import { useCustomers } from './utang_controller'
import type { CustomerBalance } from './utang_model'
import { CustomerLedger } from './utang_components/customer_ledger'

export function UtangView({ isAdmin, names }: { isAdmin: boolean; names: Map<string, string> }) {
  const { customers, error, saving, totalOwed, load, addCustomer } = useCustomers()
  const [search, setSearch] = useState('')
  const [selected, setSelected] = useState<CustomerBalance | null>(null)
  const [adding, setAdding] = useState(false)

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

  async function submitCustomer(e: FormEvent<HTMLFormElement>) {
    e.preventDefault()
    const f = new FormData(e.currentTarget)
    const name = String(f.get('name')).trim()
    const note = String(f.get('note')).trim() || null
    if (!name) return
    if (await addCustomer(name, note)) setAdding(false)
  }

  const q = search.trim().toLowerCase()
  const shown = (customers ?? []).filter((c) => c.name.toLowerCase().includes(q))

  return (
    <section className="stack">
      <p className="total">Total utang: <strong>{formatPesos(totalOwed)}</strong></p>
      <div className="row">
        <input type="search" placeholder="Search customers" value={search} onChange={(e) => setSearch(e.target.value)} aria-label="Search customers" />
        <button className="primary" onClick={() => setAdding(!adding)}>{adding ? 'Close' : 'Add'}</button>
      </div>
      {adding && (
        <form onSubmit={submitCustomer} className="stack card">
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
