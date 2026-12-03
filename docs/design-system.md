# Design System

The established look and behavior of the app ([DEC-014](project/decisions.md)).
Every UI change follows this file. To change the style, update this file and
`src/index.css` in the same change. Don't add one-off styles that bypass it.

## Principles
1. **Phone first.** Most use is one-handed on a phone at the store counter. Design at 360px wide first, then check that wider screens still look right. Never require hover, and never require a wide screen.
2. **Fast at the counter.** The common tasks (record utang, record a payment, check a price) take as few taps as possible. Put the main action at the top of a screen.
3. **Plain and readable.** Large text, high contrast, no decoration that doesn't help a task. Show money exactly as `₱1,234.50`.
4. **Nothing lost silently.** Every save shows progress (`Saving…`), and failures show a visible error next to the form. Typed input is kept when a save fails.
5. **Ready to be wrapped as an app.** Keep it a single-page app with no browser-only assumptions, so it can later be packaged as a mobile app (see Q-007 in the [decision log](project/decisions.md)).

## Layout
- One column, centered, `max-width: 640px`, with 12px side padding (`#root`).
- Top bar: app name on the left, then the current user and a "Sign out" link.
- Tabs (`nav`) sit under the top bar, at equal widths. The active tab has `aria-current="page"` and a 3px accent underline. No router: tabs are component state.
- Vertical rhythm: `.stack` has a 12px gap. `.row` puts items side by side with an 8px gap; use it only for 2–3 short controls that fit at 360px.
- Drill-in screens (a customer ledger, a product form) replace the list and offer a "← back" link or a Cancel button. No modals.

## Tokens
Defined as CSS variables in `src/index.css`. Always use the variables, never raw colors.

| Token | Light | Dark | Use |
| --- | --- | --- | --- |
| `--bg` | `#fff` | `#151515` | Page and input background |
| `--fg` | `#1a1a1a` | `#eee` | Main text |
| `--muted` | `#666` | `#aaa` | Labels, timestamps, hints |
| `--line` | `#ddd` | `#333` | Borders and list dividers |
| `--card` | `#f6f6f4` | `#1f1f1f` | Cards, neutral badges |
| `--accent` | `#1d6f42` | `#4fbf7f` | Primary actions, active tab, payments |
| `--danger` | `#b3261e` | `#ff8a80` | Errors, amounts owed, out of stock, destructive actions |
| `--warn-bg` | `#fff4d6` | `#3a3000` | Banners, low-stock badges |

- Dark mode follows the phone's setting (`prefers-color-scheme`). There is no toggle.
- Font: the system UI font at a 17px base and 1.4 line height. Headings: `h1` 1.6rem (login only), `h2` 1.2rem. `small` is 0.8rem muted.
- Radius: 8px for controls, 10px for cards, pill-shaped for badges.

## Touch and input
- Every tappable control is at least **44px** tall. Checkboxes and radios are 22px, inside a 44px-tall `label.inline`.
- Labels sit above inputs (`label` wraps the input; 0.9rem muted text).
- Money inputs: `inputMode="decimal"`, a label ending in `(₱)`, parsed with `parsePesos`, and shown with `formatPesos`. Never `type="number"` for money.
- Whole-number inputs (stock): `type="number" inputMode="numeric" min="0" step="1"`.
- Usernames: `autoCapitalize="none"`.

## Components
These are the existing classes. Reuse them before adding a new one.

| Pattern | Markup / class | Notes |
| --- | --- | --- |
| Primary button | `button.primary` | One per form or screen, for the main action. |
| Secondary button | plain `button` | Cancel, password reset, and similar. |
| Destructive button | `button.danger` | Admin-only deletes. Always confirm first (`confirm()`). |
| Text link | `button.link` | Back, sign out. |
| Search + add | `.row` containing `input[type=search]` and `button.primary` "Add" | Top of every list screen. |
| List | `ul.list` with `button.item` (tappable) or `li.entry` (static) | Name on the left, value on the right. |
| Card | `.card` | Groups a form or a section inside a list screen. |
| Segmented choice | `.segmented` with `button[aria-pressed]` | Pick one of 2–3 options, such as the entry type. |
| Badge | `.badge`, `.badge.low`, `.badge.out` | Stock state. |
| Banner | `p.banner` | Offline notice, success messages, attention counts. |
| Error | `p.error` with `role="alert"` | Placed directly above the form's submit button. |
| Hint | `p.hint` | One-line explanations of rules (e.g. "Entries can't be edited"). |
| Money owed / paid | `.owes` (danger), `.paid` (accent) | Ledger amounts get a `+` or `−` prefix. |

## Copy
- English, keeping the familiar local terms: **utang**, **suki** ([DEC-009](project/decisions.md), [glossary](glossary.md)).
- Short, plain sentences. Buttons are verbs ("Add payment", "Save", "Create account").
- Errors say how to fix the problem ("Enter prices like 12 or 12.50."), not what failed internally.
- Dates use `en-PH` format, for example "Dec 3, 2026, 7:45 PM".

## Accessibility
- Every input has a visible label. Search inputs also get an `aria-label`.
- Never use color alone: owed and paid amounts also carry `+`/`−`, and stock badges carry text.
- Selected states use `aria-current` (tabs) and `aria-pressed` (segmented buttons).
- Errors use `role="alert"` and successes use `role="status"`.

## Checking a UI change
Run `npm run dev` and check the change at **360px wide** in the browser's device toolbar, in both light and dark mode. Report what was checked ([verification](ai/verification.md)).
