-- Marketplace City: public and room chat, and door locks for stores.
-- Timestamps are ISO-8601 strings; flags are 0/1 integers.
-- Safe to run more than once.

-- channel is 'city:YYYY-MM-DD' (public chat of that day's city) or 'room:<product id>' (inside one store).
CREATE TABLE IF NOT EXISTS city_messages (
  id TEXT PRIMARY KEY,
  channel TEXT NOT NULL,
  user_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  handle TEXT NOT NULL,
  name TEXT NOT NULL,
  body TEXT NOT NULL,
  created_at TEXT NOT NULL
);
CREATE INDEX IF NOT EXISTS city_messages_channel_idx ON city_messages (channel, created_at);

-- A client can lock the door of their store. One row per locked store.
CREATE TABLE IF NOT EXISTS city_locks (
  product_id TEXT PRIMARY KEY REFERENCES products(id) ON DELETE CASCADE,
  locked INTEGER NOT NULL DEFAULT 1,
  updated_at TEXT NOT NULL
);

DO $$
DECLARE t TEXT;
BEGIN
  FOREACH t IN ARRAY ARRAY['city_messages','city_locks']
  LOOP
    EXECUTE format('ALTER TABLE public.%I ENABLE ROW LEVEL SECURITY', t);
    EXECUTE format('REVOKE ALL ON public.%I FROM anon, authenticated', t);
  END LOOP;
END $$;
