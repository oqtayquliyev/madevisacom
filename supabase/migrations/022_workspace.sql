-- Workspace: open-ended specialised roles (3 to any number of seats), the moth (who is working now) and a
-- client-chosen start order, contributor history (who worked before, who replaced whom), hourly or fixed pricing
-- with time logs, milestones, a private table chat, meetings, company pages. The 3D city is removed.
-- Timestamps are ISO-8601 strings; money is integer cents; flags are 0/1 integers.

-- ---- seats: lift the 20-seat cap, add a specialised role label, pricing mode and hourly rate ----
ALTER TABLE seats DROP CONSTRAINT IF EXISTS seats_position_check;
ALTER TABLE seats ADD CONSTRAINT seats_position_check CHECK (position >= 0 AND position < 1000);
ALTER TABLE seats ADD COLUMN IF NOT EXISTS role_label TEXT NOT NULL DEFAULT '';
ALTER TABLE seats ADD COLUMN IF NOT EXISTS pricing TEXT NOT NULL DEFAULT 'fixed' CHECK (pricing IN ('fixed', 'hourly'));
ALTER TABLE seats ADD COLUMN IF NOT EXISTS hourly_rate_cents INTEGER CHECK (hourly_rate_cents IS NULL OR hourly_rate_cents > 0);

-- ---- products: company shown on the table page, the moth (seat the client put to work) ----
ALTER TABLE products ADD COLUMN IF NOT EXISTS company_name TEXT NOT NULL DEFAULT '';
ALTER TABLE products ADD COLUMN IF NOT EXISTS moth_seat_id TEXT;
ALTER TABLE products DROP COLUMN IF EXISTS room_limit;

-- ---- users: hourly rate and specialisations (titles from the role market or typed by the professional) ----
ALTER TABLE users ADD COLUMN IF NOT EXISTS hourly_rate_cents INTEGER;
ALTER TABLE users ADD COLUMN IF NOT EXISTS specializations TEXT NOT NULL DEFAULT '';
ALTER TABLE users DROP COLUMN IF EXISTS city_status;
ALTER TABLE users DROP COLUMN IF EXISTS city_status_kind;
ALTER TABLE users DROP COLUMN IF EXISTS city_status_role;
ALTER TABLE users DROP COLUMN IF EXISTS city_status_at;

-- ---- who sat in each seat, in order: current holder, people who finished, left, lapsed or were replaced ----
CREATE TABLE IF NOT EXISTS seat_history (
  id TEXT PRIMARY KEY,
  seat_id TEXT NOT NULL REFERENCES seats(id) ON DELETE CASCADE,
  product_id TEXT NOT NULL REFERENCES products(id) ON DELETE CASCADE,
  user_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  started_at TEXT NOT NULL,
  ended_at TEXT,
  outcome TEXT NOT NULL DEFAULT 'active' CHECK (outcome IN ('active', 'approved', 'rejected', 'left', 'lapsed', 'removed')),
  note TEXT NOT NULL DEFAULT ''
);
CREATE INDEX IF NOT EXISTS seat_history_product_idx ON seat_history (product_id, started_at);
CREATE INDEX IF NOT EXISTS seat_history_seat_idx ON seat_history (seat_id, started_at);
INSERT INTO seat_history (id, seat_id, product_id, user_id, started_at, ended_at, outcome)
SELECT 'h_' || id, id, product_id, judge_id, COALESCE(claimed_at, submitted_at, decided_at, '1970-01-01T00:00:00.000Z'),
  CASE WHEN status IN ('approved', 'rejected') THEN decided_at ELSE NULL END,
  CASE WHEN status = 'approved' THEN 'approved' WHEN status = 'rejected' THEN 'rejected' ELSE 'active' END
FROM seats WHERE judge_id IS NOT NULL
ON CONFLICT (id) DO NOTHING;

-- ---- time logs (hourly seats are paid from approved time, capped at the seat budget) ----
CREATE TABLE IF NOT EXISTS time_entries (
  id TEXT PRIMARY KEY,
  seat_id TEXT NOT NULL REFERENCES seats(id) ON DELETE CASCADE,
  product_id TEXT NOT NULL REFERENCES products(id) ON DELETE CASCADE,
  user_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  minutes INTEGER NOT NULL CHECK (minutes > 0 AND minutes <= 1440),
  work_date TEXT NOT NULL,
  note TEXT NOT NULL DEFAULT '',
  status TEXT NOT NULL DEFAULT 'logged' CHECK (status IN ('logged', 'approved', 'rejected')),
  created_at TEXT NOT NULL,
  decided_at TEXT
);
CREATE INDEX IF NOT EXISTS time_entries_seat_idx ON time_entries (seat_id, work_date);

-- ---- milestones, proposed by the client or by a professional at the table ----
CREATE TABLE IF NOT EXISTS milestones (
  id TEXT PRIMARY KEY,
  product_id TEXT NOT NULL REFERENCES products(id) ON DELETE CASCADE,
  seat_id TEXT REFERENCES seats(id) ON DELETE SET NULL,
  title TEXT NOT NULL,
  details TEXT NOT NULL DEFAULT '',
  due_at TEXT,
  amount_cents INTEGER NOT NULL DEFAULT 0 CHECK (amount_cents >= 0),
  status TEXT NOT NULL DEFAULT 'proposed' CHECK (status IN ('proposed', 'active', 'submitted', 'approved', 'declined')),
  created_by TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  created_by_side TEXT NOT NULL CHECK (created_by_side IN ('client', 'pro')),
  position INTEGER NOT NULL DEFAULT 0,
  created_at TEXT NOT NULL,
  updated_at TEXT NOT NULL
);
CREATE INDEX IF NOT EXISTS milestones_product_idx ON milestones (product_id, position);

-- ---- the private table channel (client + everyone who sits or sat at the table) ----
CREATE TABLE IF NOT EXISTS table_messages (
  id TEXT PRIMARY KEY,
  product_id TEXT NOT NULL REFERENCES products(id) ON DELETE CASCADE,
  user_id TEXT REFERENCES users(id) ON DELETE SET NULL,
  kind TEXT NOT NULL DEFAULT 'text' CHECK (kind IN ('text', 'system')),
  body TEXT NOT NULL,
  created_at TEXT NOT NULL
);
CREATE INDEX IF NOT EXISTS table_messages_product_idx ON table_messages (product_id, created_at);
DO $$ BEGIN IF to_regclass('public.city_messages') IS NOT NULL THEN
INSERT INTO table_messages (id, product_id, user_id, kind, body, created_at)
SELECT m.id, substr(m.channel, 6), m.user_id, 'text', m.body, m.created_at
FROM city_messages m JOIN products p ON p.id = substr(m.channel, 6) WHERE m.channel LIKE 'room:%'
ON CONFLICT (id) DO NOTHING;
END IF; END $$;

-- ---- scheduled meetings (the live voice room reuses voice_signals) ----
CREATE TABLE IF NOT EXISTS meetings (
  id TEXT PRIMARY KEY,
  product_id TEXT NOT NULL REFERENCES products(id) ON DELETE CASCADE,
  title TEXT NOT NULL,
  starts_at TEXT NOT NULL,
  minutes INTEGER NOT NULL DEFAULT 30 CHECK (minutes BETWEEN 5 AND 480),
  link TEXT NOT NULL DEFAULT '',
  agenda TEXT NOT NULL DEFAULT '',
  created_by TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  created_at TEXT NOT NULL,
  cancelled_at TEXT
);
CREATE INDEX IF NOT EXISTS meetings_product_idx ON meetings (product_id, starts_at);

-- ---- the 3D city is gone ----
DROP TABLE IF EXISTS city_messages;
DROP TABLE IF EXISTS city_locks;
DROP TABLE IF EXISTS city_presence;

DO $$
DECLARE t TEXT;
BEGIN
  FOREACH t IN ARRAY ARRAY['seat_history','time_entries','milestones','table_messages','meetings']
  LOOP
    EXECUTE format('ALTER TABLE public.%I ENABLE ROW LEVEL SECURITY', t);
    EXECUTE format('REVOKE ALL ON public.%I FROM anon, authenticated', t);
  END LOOP;
END $$;
