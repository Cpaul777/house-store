import type { ReactNode } from 'react'
import { setPreferences, usePreferences } from '../../utils/preferences'
import type { Profile } from '../../utils/users'

function Choice<T extends string>({ label, value, options, onPick }: { label: string; value: T; options: [T, string][]; onPick: (v: T) => void }) {
  return (
    <div className="stack" role="group" aria-label={label}>
      <span>{label}</span>
      <div className="segmented">
        {options.map(([v, text]) => (
          <button key={v} type="button" aria-pressed={v === value} onClick={() => onPick(v)}>{text}</button>
        ))}
      </div>
    </div>
  )
}

/** Everyone's own settings. `children` is the admin-only part, passed in by the app shell. */
export function SettingsView({ me, children }: { me: Profile; children?: ReactNode }) {
  const p = usePreferences()

  return (
    <section className="stack">
      <div className="card stack">
        <h2>This phone</h2>
        <Choice label="Theme" value={p.theme} options={[['auto', 'Automatic'], ['light', 'Light'], ['dark', 'Dark']]} onPick={(theme) => setPreferences({ theme })} />
        <Choice label="Text size" value={p.text} options={[['normal', 'Normal'], ['large', 'Large']]} onPick={(text) => setPreferences({ text })} />
        <Choice label="Open the app on" value={p.startTab} options={[['utang', 'Utang'], ['products', 'Products']]} onPick={(startTab) => setPreferences({ startTab })} />
        <label className="inline">
          <input type="checkbox" checked={p.showCost} onChange={(e) => setPreferences({ showCost: e.target.checked })} /> Show cost in the product list
        </label>
        <p className="hint">Hide the cost if customers can see your screen. These settings stay on this phone and don't change anyone else's.</p>
      </div>

      <div className="card stack">
        <h2>Your account</h2>
        <p>
          <strong>{me.username}</strong> <small>{me.role}</small>
        </p>
        <p className="hint">
          {me.role === 'admin'
            ? 'You can do everything, including deleting, managing accounts and downloading the backup.'
            : 'You can record utang and add or change products. Ask an admin to delete something or reset your password.'}
        </p>
      </div>

      {children}
    </section>
  )
}
