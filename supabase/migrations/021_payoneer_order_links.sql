-- Payoneer business invoices: single-use payment links, one per order, created by an admin with the exact amount.
ALTER TABLE orders ADD COLUMN IF NOT EXISTS pay_url TEXT;

DO $$
DECLARE
  t text;
BEGIN
  FOREACH t IN ARRAY ARRAY['orders']
  LOOP
    EXECUTE format('ALTER TABLE public.%I ENABLE ROW LEVEL SECURITY', t);
    EXECUTE format('REVOKE ALL ON public.%I FROM anon, authenticated', t);
  END LOOP;
END $$;
