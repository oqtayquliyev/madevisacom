-- Payoneer business invoices: single-use payment links, one per order, created by an admin with the exact amount.
ALTER TABLE orders ADD COLUMN pay_url TEXT;
