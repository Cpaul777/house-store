# Utang

A family member can see how much each customer owes, record a new utang (charge), and record a payment that lowers it.

## Sub-features

- `utang-lookup`: see one customer's balance and their entries.
- `utang-charge`: add an utang entry, which raises the balance.
- `utang-payment`: record a payment, which lowers the balance.

## How to get to it (user POV)

- `utang-lookup`: Open the app and sign in. The `Utang` tab opens first. Type part of the name in `Search customers`, then tap the customer. Their page shows `Owes: ₱…`.
- `utang-charge`: Open the app and sign in. The `Utang` tab opens first. Find the customer with `Search customers` (or scroll the list) and tap them. On their page, `Utang` is already selected among the three entry-type buttons (`Utang`, `Payment`, `Correction`). Type the amount in `Amount (₱)`, optionally a `Note (optional)`, then tap `Add utang`. Or search `Add products (optional)`, tap products and set how many; the amount fills in from their selling prices and can still be changed. The items are saved in the entry's note; stock doesn't change.
- `utang-payment`: Open the app and sign in. In the `Utang` tab, find and tap the customer. On their page, tap the `Payment` button. Type the amount in `Amount (₱)`, then tap `Add payment`.

## Driving it

Preconditions:

- Signed in as a test account on a test copy of the database, never the live store.
- A customer named `Test Suki` exists with a charge of ₱100 and no other entries.

- **Find the customer.** In the `Utang` tab, type `Test` into the `Search customers` box. A button `Test Suki ₱100.00` is listed.
- **Open their page.** Tap `Test Suki`. A heading `Test Suki` appears with `Owes: ₱100.00`, and the list shows one `Utang` entry of `+₱100.00` with who added it.
- **Second view.** Tap `← All customers`. `Test Suki` still shows `₱100.00`, and `Total utang` includes it.
- **Charge ₱50 (`utang-charge`).** Open `Test Suki`. With `Utang` selected, type `50` in `Amount (₱)` and `2 sardinas` in `Note (optional)`, then tap `Add utang`. The newest entry, at the top of the list below the form, reads `Utang — 2 sardinas` and `+₱50.00` in red, with your username. `Owes:` goes from `₱100.00` to `₱150.00`.
- **Charge by product (`utang-charge`).** Needs a product `Test Sardinas` priced ₱22.50. With `Utang` selected, type `sard` in `Add products (optional)` and tap `Test Sardinas ₱22.50`. Tap `One more Test Sardinas`; the count shows `2` and `Amount (₱)` fills with `₱45.00`. Tap `Add utang`. The newest entry reads `Utang — 2× Test Sardinas` and `+₱45.00`, and `Owes:` rises by ₱45.00. Undo it with a correction (or an admin delete) before the next step, or adjust the expected balances.
- **Pay ₱30 (`utang-payment`).** Tap `Payment`; the button now reads `Add payment`. Type `30` in `Amount (₱)` and tap `Add payment`. The newest entry reads `Payment` and `−₱30.00` in green. `Owes:` goes from `₱150.00` to `₱120.00`.
- **Second view.** Tap `← All customers`. `Test Suki` shows `₱120.00`; this number comes from the database, not the page you just used. Open `Test Suki` again: both new entries are still listed.

## Gotchas

- The balance on the list comes from the database; the balance on the customer's page is added up in the app. Both should match. If they don't, that's a bug, not a flaky check.
- A failed save can still have reached the server. The app says so and reloads the list. Check the list before retrying, or the entry may be doubled.
- After an entry saves, the entry-type button stays where it was. After a payment, the next entry is also a payment unless you tap `Utang` first.
- Paying more than the customer owes shows `Overpaid: ₱…` instead of a negative `Owes:`. Check for that wording, not a minus sign.
- The balance changes by the amount entered; it doesn't become that amount. Write the expected balance as before → after.
