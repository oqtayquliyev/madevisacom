-- Autopilot and the proof loop: idempotent automation runs, seat offers (Opportunity Inbox), issue-coded findings,
-- fix outcomes (shipped and measured), public predictions and credibility events.
-- Timestamps are ISO-8601 strings; money is integer cents; flags are 0/1 integers.

-- Every automated action runs at most once: the key is built by planActions() (autopilot.ts).
CREATE TABLE IF NOT EXISTS autopilot_runs (
  key TEXT PRIMARY KEY,
  kind TEXT NOT NULL,
  created_at TEXT NOT NULL
);
CREATE INDEX IF NOT EXISTS autopilot_runs_kind_idx ON autopilot_runs (kind, created_at);

-- Opportunity Inbox: a seat offered to a reviewer in a batch. First to accept claims it (claimSeat stays the authority).
CREATE TABLE IF NOT EXISTS seat_offers (
  id TEXT PRIMARY KEY,
  seat_id TEXT NOT NULL REFERENCES seats(id) ON DELETE CASCADE,
  user_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  batch INTEGER NOT NULL DEFAULT 1,
  score INTEGER NOT NULL DEFAULT 0,
  status TEXT NOT NULL DEFAULT 'offered' CHECK (status IN ('offered', 'accepted', 'declined', 'expired', 'taken')),
  created_at TEXT NOT NULL,
  decided_at TEXT,
  UNIQUE (seat_id, user_id)
);
CREATE INDEX IF NOT EXISTS seat_offers_user_idx ON seat_offers (user_id, status);

-- One row per fix in a take, tagged with an issue code from the taxonomy (e.g. 'copy.headline.vague').
CREATE TABLE IF NOT EXISTS finding_codes (
  id TEXT PRIMARY KEY,
  take_id TEXT NOT NULL REFERENCES takes(id) ON DELETE CASCADE,
  seat_id TEXT NOT NULL REFERENCES seats(id) ON DELETE CASCADE,
  product_id TEXT NOT NULL REFERENCES products(id) ON DELETE CASCADE,
  code TEXT NOT NULL,
  text TEXT NOT NULL DEFAULT '',
  evidence_level INTEGER NOT NULL DEFAULT 1 CHECK (evidence_level BETWEEN 1 AND 4),
  effort TEXT NOT NULL DEFAULT 'M' CHECK (effort IN ('S', 'M', 'L')),
  position INTEGER NOT NULL DEFAULT 0,
  created_at TEXT NOT NULL
);
CREATE INDEX IF NOT EXISTS finding_codes_product_idx ON finding_codes (product_id, code);
CREATE INDEX IF NOT EXISTS finding_codes_code_idx ON finding_codes (code);

-- What happened after the report: accepted, shipped, measured. Feeds credibility and the Issue Graph.
CREATE TABLE IF NOT EXISTS fix_outcomes (
  id TEXT PRIMARY KEY,
  product_id TEXT NOT NULL REFERENCES products(id) ON DELETE CASCADE,
  code TEXT NOT NULL,
  task_id TEXT REFERENCES product_tasks(id) ON DELETE SET NULL,
  accepted_at TEXT NOT NULL,
  shipped_at TEXT,
  metric TEXT NOT NULL DEFAULT '',
  before_value REAL,
  after_value REAL,
  -- 'creator' (self-reported, capped), 'retest' (a re-test table), 'analytics' (connected source)
  source TEXT NOT NULL DEFAULT 'creator' CHECK (source IN ('creator', 'retest', 'analytics')),
  public INTEGER NOT NULL DEFAULT 0,
  updated_at TEXT NOT NULL
);
CREATE INDEX IF NOT EXISTS fix_outcomes_product_idx ON fix_outcomes (product_id);

-- Public predictions on a table's verdict (no money). Locked 24 h before the reveal.
CREATE TABLE IF NOT EXISTS predictions (
  id TEXT PRIMARY KEY,
  product_id TEXT NOT NULL REFERENCES products(id) ON DELETE CASCADE,
  user_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  verdict TEXT NOT NULL CHECK (verdict IN ('ship', 'fix', 'rethink')),
  top_code TEXT NOT NULL DEFAULT '',
  correct INTEGER,
  created_at TEXT NOT NULL,
  UNIQUE (product_id, user_id)
);

-- Append-only credibility history per role (balances are sums, like ledger_entries).
CREATE TABLE IF NOT EXISTS credibility_events (
  id TEXT PRIMARY KEY,
  user_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  role TEXT NOT NULL,
  kind TEXT NOT NULL CHECK (kind IN ('approved', 'outcome', 'foresight', 'adjustment')),
  ref_id TEXT NOT NULL,
  points REAL NOT NULL,
  created_at TEXT NOT NULL,
  UNIQUE (user_id, kind, ref_id)
);
CREATE INDEX IF NOT EXISTS credibility_events_user_idx ON credibility_events (user_id, role, created_at);

-- Pre-registered goal and audience context for a table (the Context Seat).
ALTER TABLE products ADD COLUMN IF NOT EXISTS goal_metric TEXT NOT NULL DEFAULT '';
ALTER TABLE products ADD COLUMN IF NOT EXISTS traffic_context TEXT NOT NULL DEFAULT '';
ALTER TABLE products ADD COLUMN IF NOT EXISTS verdict TEXT NOT NULL DEFAULT '';
ALTER TABLE products ADD COLUMN IF NOT EXISTS verdict_at TEXT;

DO $$
DECLARE
  t text;
BEGIN
  FOREACH t IN ARRAY ARRAY['autopilot_runs','seat_offers','finding_codes','fix_outcomes','predictions','credibility_events','products']
  LOOP
    EXECUTE format('ALTER TABLE public.%I ENABLE ROW LEVEL SECURITY', t);
    EXECUTE format('REVOKE ALL ON public.%I FROM anon, authenticated', t);
  END LOOP;
END $$;
