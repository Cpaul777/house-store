# Design System

The established look and behavior of the app ([DEC-014](project/decisions.md)).
Every UI change follows this file. To change the style, update this file and
`src/index.css` in the same change. Don't add one-off styles that bypass it.

## Direction
A painted sari-sari storefront: teal wall, signboard yellow, a striped awning under the tabs, ruled rows and large figures. The awning and price tags are the only decoration. Product photos are content, not decoration. No decorative images or animation; use motion only when it shows what happened, like saving or a balance change.

## Principles
1. **Phone first.** Most use is one-handed on a phone at the store counter. Design at 360px wide first, then check that wider screens still look right. Never require hover, and never require a wide screen.
2. **Fast at the counter.** The common tasks (record utang, record a payment, check a price) take as few taps as possible. Put the main action at the top of a screen.
3. **Plain and readable.** Large text, high contrast, no decoration that doesn't help a task. Show money exactly as `₱1,234.50`.
4. **Nothing lost silently.** Every save shows progress (`Saving…`), and failures show a visible error next to the form. Typed input is kept when a save fails.
5. **Ready to be wrapped as an app.** Keep it a single-page app with no browser-only assumptions, so it can later be packaged as a mobile app (see Q-007 in the [decision log](project/decisions.md)).

## Layout
- One column, centered, `max-width: 640px`, with 12px side padding (`#root`).
- Top bar: app name on the left, then the current user and an outlined "Sign out" button. The username (`.username`) is small italic, quieter than anything tappable.
- The top bar and tabs form one `--brand` teal band with white text, the app name in `--highlight`, and a yellow and red awning stripe below.
- Tabs (`nav`) sit under the top bar, at equal widths. Tabs look like folder tabs: the active one (`aria-current="page"`) is filled `--highlight` with bold dark text, the others are outlined. No router: tabs are component state.
- Vertical rhythm: `.stack` has a 12px gap. `.row` puts items side by side with an 8px gap; use it only for 2–3 short controls that fit at 360px.
- Drill-in screens (a customer ledger, a product form) replace the list and offer a "← back" link or a Cancel button. No modals, except the photo viewer (DEC-022).

## Tokens
Defined as CSS variables in `src/index.css`. Always use the variables, never raw colors.

| Token | Light | Dark | Use |
| --- | --- | --- | --- |
| `--bg` | `#f3faf8` | `#0d1c1a` | Page and input background |
| `--fg` | `#12302c` | `#e8f5f2` | Main text |
| `--muted` | `#4d6661` | `#9bbab4` | Labels, timestamps, hints |
| `--line` | `#c5ddd8` | `#24433e` | Borders and list dividers |
| `--card` | `#dff1ed` | `#142b27` | Cards, neutral badges |
| `--accent` | `#0b6e63` | `#5fd6c4` | Selected segment, links, list top rule, total edge, focus ring |
| `--on-accent` | `#fff` | `#06231f` | Text on `--accent` |
| `--brand` | `#0b6e63` | `#0a5249` | Top bar and tabs (white text) |
| `--paid` | `#1d6f2f` | `#7fd67a` | Payments and lowering corrections |
| `--highlight` | `#ffd54a` | `#e8bd2e` | Price tag and active tab (text `--on-highlight`), primary buttons, app name |
| `--danger` | `#b3261e` | `#ff8a80` | Errors, amounts owed, out of stock, destructive actions |
| `--warn-bg` | `#fff4d6` | `#3a3000` | Banners, low-stock badges |
| `--on-brand` | `#fff` | same | Text, outlines and focus ring on `--brand` |
| `--on-brand-muted` | `#d3ece7` | same | Quiet text on `--brand` (username) |
| `--on-brand-line` | `#fff6` | same | Inactive tab outline |
| `--on-highlight` | `#1a1a1a` | same | Text on `--highlight` |
| `--stripe` | `#d9432f` | same | Second awning colour |
| `--scrim` | `#000b` | same | Behind the photo viewer |

- Dark mode follows the phone's setting (`prefers-color-scheme`) unless Settings picks Light or Dark (`data-theme` on `<html>`, DEC-023). The dark values are written twice in `src/index.css`; a test keeps them equal.
- Font: the system UI font at a 17px base (20px when Settings picks Large, so use `rem` for text) and 1.4 line height. Headings: `h1` 1.6rem (login only), `h2` 1.2rem. `small` is 0.8rem muted. Totals are 2.2rem; row amounts and prices are 1.15rem, with tabular figures.
- Radius: 8px for controls, 10px for cards, pill-shaped for badges.

## Theming
A theme is the set of token values in `src/index.css`. Changing the theme should change only those values and the table above.

- Components use tokens only: no hex, `rgb()`, `hsl()` or named colours outside the two `:root` blocks (`transparent`, `inherit` and `currentColor` are fine). A test checks hex and colour functions.
- Name tokens by role (`--highlight`), never by hue (`--yellow`).
- Every filled surface has a matching text token (`--accent` with `--on-accent`).
- A new colour needs a token with a light value and, if it differs, a dark one, added to the table.
- `--danger` and `--paid` carry meaning. A theme may shift their shade, but they must stay distinct from each other and from `--accent`.
- Check text contrast (at least 4.5:1) in light and dark after changing values.
- Theme-specific decoration (the awning, the price tag shape) stays in CSS, never in component markup.

- The install files can't read CSS tokens. On a theme change, also update `index.html` (`theme-color`), `public/manifest.webmanifest`, `public/favicon.svg` and the PNG icons.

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
| Primary button | `button.primary` (`--highlight` fill, dark text) | One per form or screen, for the main action. |
| Secondary button | plain `button` | Cancel, password reset, and similar. |
| Destructive button | `button.danger` | Admin-only deletes. Always confirm first (`confirm()`). |
| Text link | `button.link` | Back. |
| Search + add | `.row` containing `input[type=search]` and `button.primary` "Add"; Products also has a plain "Scan" | Top of every list screen. |
| List | `ul.list` with `button.item` (tappable) or `li.entry` (static) | Name on the left, value on the right. |
| Card | `.card` | Groups a form or a section inside a list screen. |
| Segmented choice | `.segmented` with `button[aria-pressed]` | Pick one of 2–3 options, such as the entry type. |
| Quantity stepper | `.qty` with "−", the count, "+" (each button 44px wide) | Products picked for an utang charge. "−" at 1 removes the item. |
| Badge | `.badge`, `.badge.low`, `.badge.out` | Stock state. |
| Camera | `video.camera` | Barcode scanning. Off as soon as a code is read. Always offer typing the number too. |
| Stepper beside an input | `button.step` in a `.row` | "−" and "+" around a number that can also be typed (stock to add). |
| Banner | `p.banner` | Offline notice, success messages, attention counts. |
| Error | `p.error` with `role="alert"` | Placed directly above the form's submit button. |
| Hint | `p.hint` | One-line explanations of rules (e.g. "Entries can't be edited"). |
| Money owed / paid | `.owes` (danger), `.paid` (paid), with `.amount` in rows | Ledger amounts get a `+` or `−` prefix. |
| Total | `p.total` with `strong` | The screen's key figure, at the top. |
| Thumbnail | `.thumb` in `li.product` | 48px, left of the name. A photo is its own button and opens the viewer. Without one, the name's first letter shows, as part of the row's button. |
| Photo viewer | `dialog.viewer` | The only modal. Closes with Close, a tap outside, Escape or the back gesture. |
| Pager | `.pager`: Previous, "Page 1 of 4", Next | Below a list, only when there is more than one page. Searching goes back to page 1. |
| Price tag | `.price` | Selling price in the product list only. |
| Empty state | `.empty` | Say what to do first and offer the button. A search with no matches gets text only. |

## Copy
- Don't join details with middle dots. Give each its own element with space between (`.account`, `.meta`).
- English, keeping the familiar local terms: **utang**, **suki** ([DEC-009](project/decisions.md), [glossary](glossary.md)).
- Short, plain sentences. Buttons are verbs ("Add payment", "Save", "Create account").
- Errors say how to fix the problem ("Enter prices like 12 or 12.50."), not what failed internally.
- Dates use `en-PH` format, for example "Dec 3, 2026, 7:45 PM".
- A customer's ledger groups entries under a day row (`li.day`: "Today", "Yesterday", or "Dec 3, 2026"). Each entry shows its time, who added it, and under the amount what the customer owed right after it.

## Accessibility
- Every input has a visible label. Search inputs also get an `aria-label`.
- Never use color alone: owed and paid amounts also carry `+`/`−`, and stock badges carry text.
- Selected states use `aria-current` (tabs) and `aria-pressed` (segmented buttons).
- Errors use `role="alert"` and successes use `role="status"`.

## Checking a UI change
Run `npm run dev` and check the change at **360px wide** in the browser's device toolbar, in both light and dark mode. Report what was checked ([verification](ai/verification.md)).
