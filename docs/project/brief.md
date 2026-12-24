# Project Brief: Sari-sari Store Manager

Decisions referenced here are recorded in the [decision log](decisions.md).

## Problem
Several family members take turns tending a home sari-sari store. Today:
- Utang (customer credit) is hard to track and lives in a notebook or in memory.
- Prices are inconsistent, because cost prices change and markups aren't recorded.
- Nobody knows the daily profit.

## Users
Family members who tend the store, each on their own phone. Each has a username and password. An admin creates accounts and resets passwords (DEC-005).

## Outcome
Anyone tending the store can see who owes what, record new utang and payments,
and check or update product prices and stock.

## First release (DEC-001)
**In scope**
- Utang ledger: customers, charges, payments, corrections, and computed balances (DEC-007).
- Product list: selling price, optional cost price and photo (DEC-022), plus either a stock count with a low-stock alert at 2 or a simple in/out status (DEC-015).
- Adding stock by scanning a barcode (DEC-024).
- User accounts managed by an admin, and a manual backup download (DEC-005, DEC-010).

**Out of scope for now**
- Sales recording and the daily/weekly sales and profit summary (planned for release 2).
- Offline use (DEC-006), OAuth or email login, and a native mobile app (Q-007; installing the web app from the browser is enough for now).

## Constraints
- About ₱0 running cost (DEC-010), built by the owner with Claude Code.
- Mobile-first web app on members' own phones; internet required (DEC-002, DEC-006).
- Money in integer centavos, PHP only (DEC-008).

## Success measures
- The paper utang notebook is retired; all credit is tracked in the app.
- Any family member can answer "how much does X owe?" in seconds.
- Every family member charges the same price for the same item.
