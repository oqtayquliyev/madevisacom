-- Workspace: open-ended specialised roles (3 to any number of seats), the moth (who is working now) and a
-- client-chosen start order, contributor history (who worked before, who replaced whom), hourly or fixed pricing
-- with time logs, milestones, a private table chat, meetings, company pages. The 3D city is removed.
-- Timestamps are ISO-8601 strings; money is integer cents; flags are 0/1 integers.

-- ---- seats: lift the 20-seat cap, add a specialised role label, pricing mode and hourly rate ----
CREATE TABLE seats_v3 (
  id TEXT PRIMARY KEY,
  product_id TEXT NOT NULL REFERENCES products(id) ON DELETE CASCADE,
  position INTEGER NOT NULL CHECK (position >= 0 AND position < 1000),
  role TEXT NOT NULL,
  reward_cents INTEGER NOT NULL DEFAULT 0 CHECK (reward_cents >= 0),
  status TEXT NOT NULL CHECK (status IN ('open', 'taken', 'submitted', 'revision', 'approved', 'rejected')),
  judge_id TEXT REFERENCES users(id) ON DELETE SET NULL,
  via_spin INTEGER NOT NULL DEFAULT 0,
  claimed_at TEXT,
  hold_expires_at TEXT,
  submitted_at TEXT,
  decided_at TEXT,
  decision_reason TEXT,
  is_top INTEGER NOT NULL DEFAULT 0,
  mode TEXT NOT NULL DEFAULT 'human_led' CHECK (mode IN ('human_only', 'human_led', 'collab')),
  evidence_req TEXT NOT NULL DEFAULT 'none' CHECK (evidence_req IN ('none', 'link', 'steps', 'both')),
  criteria TEXT NOT NULL DEFAULT '',
  terms_accepted_at TEXT,
  terms_snapshot TEXT NOT NULL DEFAULT '',
  skipped_at TEXT,
  paused_at TEXT,
  paused_reason TEXT,
  approve_ext_at TEXT,
  hold_ms INTEGER,
  first_seen_at TEXT,
  reward_pending INTEGER NOT NULL DEFAULT 0,
  role_label TEXT NOT NULL DEFAULT '',
  pricing TEXT NOT NULL DEFAULT 'fixed' CHECK (pricing IN ('fixed', 'hourly')),
  hourly_rate_cents INTEGER CHECK (hourly_rate_cents IS NULL OR hourly_rate_cents > 0),
  UNIQUE (product_id, position),
  UNIQUE (product_id, judge_id)
);
INSERT INTO seats_v3 (id, product_id, position, role, reward_cents, status, judge_id, via_spin, claimed_at, hold_expires_at, submitted_at, decided_at,
  decision_reason, is_top, mode, evidence_req, criteria, terms_accepted_at, terms_snapshot, skipped_at, paused_at, paused_reason, approve_ext_at, hold_ms, first_seen_at, reward_pending)
SELECT id, product_id, position, role, reward_cents, status, judge_id, via_spin, claimed_at, hold_expires_at, submitted_at, decided_at,
  decision_reason, is_top, mode, evidence_req, criteria, terms_accepted_at, terms_snapshot, skipped_at, paused_at, paused_reason, approve_ext_at, hold_ms, first_seen_at, reward_pending
FROM seats;
DROP TABLE seats;
ALTER TABLE seats_v3 RENAME TO seats;
CREATE INDEX seats_judge_idx ON seats (judge_id);

-- ---- products: company shown on the table page, the moth (seat the client put to work) ----
ALTER TABLE products ADD COLUMN company_name TEXT NOT NULL DEFAULT '';
ALTER TABLE products ADD COLUMN moth_seat_id TEXT;
ALTER TABLE products DROP COLUMN room_limit;

-- ---- users: hourly rate and specialisations (titles from the role market or typed by the professional) ----
ALTER TABLE users ADD COLUMN hourly_rate_cents INTEGER;
ALTER TABLE users ADD COLUMN specializations TEXT NOT NULL DEFAULT '';
ALTER TABLE users DROP COLUMN city_status;
ALTER TABLE users DROP COLUMN city_status_kind;
ALTER TABLE users DROP COLUMN city_status_role;
ALTER TABLE users DROP COLUMN city_status_at;

-- ---- who sat in each seat, in order: current holder, people who finished, left, lapsed or were replaced ----
CREATE TABLE seat_history (
  id TEXT PRIMARY KEY,
  seat_id TEXT NOT NULL REFERENCES seats(id) ON DELETE CASCADE,
  product_id TEXT NOT NULL REFERENCES products(id) ON DELETE CASCADE,
  user_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  started_at TEXT NOT NULL,
  ended_at TEXT,
  outcome TEXT NOT NULL DEFAULT 'active' CHECK (outcome IN ('active', 'approved', 'rejected', 'left', 'lapsed', 'removed')),
  note TEXT NOT NULL DEFAULT ''
);
CREATE INDEX seat_history_product_idx ON seat_history (product_id, started_at);
CREATE INDEX seat_history_seat_idx ON seat_history (seat_id, started_at);
INSERT INTO seat_history (id, seat_id, product_id, user_id, started_at, ended_at, outcome)
SELECT 'h_' || id, id, product_id, judge_id, COALESCE(claimed_at, submitted_at, decided_at, '1970-01-01T00:00:00.000Z'),
  CASE WHEN status IN ('approved', 'rejected') THEN decided_at ELSE NULL END,
  CASE WHEN status = 'approved' THEN 'approved' WHEN status = 'rejected' THEN 'rejected' ELSE 'active' END
FROM seats WHERE judge_id IS NOT NULL;

-- ---- time logs (hourly seats are paid from approved time, capped at the seat budget) ----
CREATE TABLE time_entries (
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
CREATE INDEX time_entries_seat_idx ON time_entries (seat_id, work_date);

-- ---- milestones, proposed by the client or by a professional at the table ----
CREATE TABLE milestones (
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
CREATE INDEX milestones_product_idx ON milestones (product_id, position);

-- ---- the private table channel (client + everyone who sits or sat at the table) ----
CREATE TABLE table_messages (
  id TEXT PRIMARY KEY,
  product_id TEXT NOT NULL REFERENCES products(id) ON DELETE CASCADE,
  user_id TEXT REFERENCES users(id) ON DELETE SET NULL,
  kind TEXT NOT NULL DEFAULT 'text' CHECK (kind IN ('text', 'system')),
  body TEXT NOT NULL,
  created_at TEXT NOT NULL
);
CREATE INDEX table_messages_product_idx ON table_messages (product_id, created_at);
INSERT INTO table_messages (id, product_id, user_id, kind, body, created_at)
SELECT m.id, substr(m.channel, 6), m.user_id, 'text', m.body, m.created_at
FROM city_messages m JOIN products p ON p.id = substr(m.channel, 6) WHERE m.channel LIKE 'room:%';

-- ---- scheduled meetings (the live voice room reuses voice_signals) ----
CREATE TABLE meetings (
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
CREATE INDEX meetings_product_idx ON meetings (product_id, starts_at);

-- ---- the 3D city is gone ----
DROP TABLE city_messages;
DROP TABLE city_locks;
DROP TABLE city_presence;
