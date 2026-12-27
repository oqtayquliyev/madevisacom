-- Marketplace City, part 2: extra tasks on a table, seat requests (an invitation to the client first), brand logo and colour.
-- Timestamps are ISO-8601 strings; flags are 0/1 integers.
-- Safe to run more than once.

ALTER TABLE products ADD COLUMN IF NOT EXISTS logo_id TEXT;
ALTER TABLE products ADD COLUMN IF NOT EXISTS brand_color TEXT NOT NULL DEFAULT '';
-- 1 = people must ask the client first; the client approves who sits (the spin-the-bottle draw is exempt).
ALTER TABLE products ADD COLUMN IF NOT EXISTS approve_seats INTEGER NOT NULL DEFAULT 0;

-- The client can add more tasks to a table after it opened. A task may belong to one seat (its holder works on it).
-- reward_cents is the planned payment, adjustable later; it is not part of the funded pool.
CREATE TABLE IF NOT EXISTS product_tasks (
  id TEXT PRIMARY KEY,
  product_id TEXT NOT NULL REFERENCES products(id) ON DELETE CASCADE,
  seat_id TEXT REFERENCES seats(id) ON DELETE SET NULL,
  title TEXT NOT NULL,
  details TEXT NOT NULL DEFAULT '',
  due_at TEXT,
  reward_cents INTEGER NOT NULL DEFAULT 0 CHECK (reward_cents >= 0),
  status TEXT NOT NULL DEFAULT 'todo' CHECK (status IN ('todo', 'doing', 'review', 'done')),
  position INTEGER NOT NULL DEFAULT 0,
  created_at TEXT NOT NULL,
  updated_at TEXT NOT NULL
);
CREATE INDEX IF NOT EXISTS product_tasks_product_idx ON product_tasks (product_id, position);

-- Someone who wants a seat asks the client first. The client approves or declines.
CREATE TABLE IF NOT EXISTS seat_requests (
  id TEXT PRIMARY KEY,
  seat_id TEXT NOT NULL REFERENCES seats(id) ON DELETE CASCADE,
  product_id TEXT NOT NULL REFERENCES products(id) ON DELETE CASCADE,
  user_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  status TEXT NOT NULL DEFAULT 'pending' CHECK (status IN ('pending', 'approved', 'declined', 'cancelled')),
  note TEXT NOT NULL DEFAULT '',
  created_at TEXT NOT NULL,
  decided_at TEXT,
  UNIQUE (seat_id, user_id)
);
CREATE INDEX IF NOT EXISTS seat_requests_product_idx ON seat_requests (product_id, status);

DO $$
DECLARE t TEXT;
BEGIN
  FOREACH t IN ARRAY ARRAY['product_tasks','seat_requests']
  LOOP
    EXECUTE format('ALTER TABLE public.%I ENABLE ROW LEVEL SECURITY', t);
    EXECUTE format('REVOKE ALL ON public.%I FROM anon, authenticated', t);
  END LOOP;
END $$;
