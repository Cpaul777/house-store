-- DEC-024: a product may have one barcode, and no two products share one.
-- Stored in one form only: 8 digits (EAN-8) or 13 (EAN-13). The app writes 12-digit UPC-A codes with a leading 0,
-- so the same item can't be saved twice under two spellings. Mirrors normalizeBarcode() in products_barcode_model.ts.
alter table public.products
  add column barcode text
  constraint products_barcode_key unique
  constraint products_barcode_format check (barcode ~ '^([0-9]{8}|[0-9]{13})$');
