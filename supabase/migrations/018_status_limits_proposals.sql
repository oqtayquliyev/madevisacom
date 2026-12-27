-- Marketplace City, part 5: a status line above your head, room capacity set by the client, and proposals
-- (a seat request carries a short message, one optional link and one optional image).

ALTER TABLE users ADD COLUMN IF NOT EXISTS city_status TEXT NOT NULL DEFAULT '';
ALTER TABLE users ADD COLUMN IF NOT EXISTS city_status_kind TEXT NOT NULL DEFAULT '';
ALTER TABLE users ADD COLUMN IF NOT EXISTS city_status_role TEXT NOT NULL DEFAULT '';
ALTER TABLE users ADD COLUMN IF NOT EXISTS city_status_at TEXT;
ALTER TABLE products ADD COLUMN IF NOT EXISTS room_limit INTEGER NOT NULL DEFAULT 8;
ALTER TABLE seat_requests ADD COLUMN IF NOT EXISTS link TEXT NOT NULL DEFAULT '';
ALTER TABLE seat_requests ADD COLUMN IF NOT EXISTS upload_id TEXT;

-- these tables are already locked down; stating it again keeps every migration self-checking
DO $$
DECLARE
  t text;
BEGIN
  FOREACH t IN ARRAY ARRAY['users','products','seat_requests']
  LOOP
    EXECUTE format('ALTER TABLE public.%I ENABLE ROW LEVEL SECURITY', t);
    EXECUTE format('REVOKE ALL ON public.%I FROM anon, authenticated', t);
  END LOOP;
END $$;
