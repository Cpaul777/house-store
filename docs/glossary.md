# Glossary

- **Sari-sari store**: a small neighborhood convenience store, here run from the family home.
- **Utang**: credit given to a customer; an amount they owe the store. _Avoid_: debt, loan.
- **Customer**: a person the store gives utang to. _Avoid_: client, debtor.
- **Suki**: a regular, trusted customer.
- **Entry**: one line in a customer's utang ledger: a charge, payment or correction. _Avoid_: transaction, record.
- **Charge**: a ledger entry that increases what a customer owes.
- **Payment**: a ledger entry that decreases what a customer owes.
- **Correction**: a signed ledger entry that fixes a mistake. Entries are never edited; an admin may delete one ([DEC-018](project/decisions.md)).
- **Balance**: what a customer currently owes, computed from all of their entries. A negative balance means the customer has overpaid.
- **Centavos**: 1/100 of a peso. All money is stored as whole centavos ([DEC-008](project/decisions.md)).
- **Cost price / selling price**: what the store pays the supplier for an item, and what it charges customers.
- **Low-stock alert**: a warning when a counted item's stock is 1 or 2 ([DEC-015](project/decisions.md)).
- **Status-only item**: a product tracked only as in stock or out of stock (e.g. cigarette packs), with no count.
- **Barcode**: the number printed under a product's bars. A product has at most one, and no two products share one ([DEC-024](project/decisions.md)).
- **Admin / user**: account roles. Admins create users, set passwords and roles, and may delete customers, products and utang entries. Users do day-to-day work ([DEC-005](project/decisions.md)).
- **Member**: anyone with an account (a row in `profiles`). Only members can see or change store data.
