-- Marketplace City, part 4: table meetings with voice. Browsers set up peer-to-peer audio calls and pass their
-- connection offers through this short-lived table (nothing here is audio). Rows are deleted after a couple of minutes.

CREATE TABLE IF NOT EXISTS voice_signals (
  id TEXT PRIMARY KEY,
  product_id TEXT NOT NULL REFERENCES products(id) ON DELETE CASCADE,
  from_handle TEXT NOT NULL,
  to_handle TEXT NOT NULL DEFAULT '',
  kind TEXT NOT NULL,
  payload TEXT NOT NULL DEFAULT '',
  created_at TEXT NOT NULL
);
CREATE INDEX IF NOT EXISTS voice_signals_room_idx ON voice_signals (product_id, created_at);

DO $$
DECLARE
  t text;
BEGIN
  FOREACH t IN ARRAY ARRAY['voice_signals']
  LOOP
    EXECUTE format('ALTER TABLE public.%I ENABLE ROW LEVEL SECURITY', t);
    EXECUTE format('REVOKE ALL ON public.%I FROM anon, authenticated', t);
  END LOOP;
END $$;
