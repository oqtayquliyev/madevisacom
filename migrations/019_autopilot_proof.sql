-- Autopilot and the proof loop: idempotent automation runs, seat offers (Opportunity Inbox), issue-coded findings,
-- fix outcomes (shipped and measured), public predictions and credibility events.
-- Timestamps are ISO-8601 strings; money is integer cents; flags are 0/1 integers.
-- Works as-is in SQLite and Postgres (copy to supabase/migrations/019_autopilot_proof.sql and add the RLS lines at the end).

-- Every automated action runs at most once: the key is built by planActions() (autopilot.ts).
CREATE TABLE autopilot_runs (
  key TEXT PRIMARY KEY,
  kind TEXT NOT NULL,
  created_at TEXT NOT NULL
);
CREATE INDEX autopilot_runs_kind_idx ON autopilot_runs (kind, created_at);

-- Opportunity Inbox: a seat offered to a reviewer in a batch. First to accept claims it (claimSeat stays the authority).
CREATE TABLE seat_offers (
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
CREATE INDEX seat_offers_user_idx ON seat_offers (user_id, status);

-- One row per fix in a take, tagged with an issue code from the taxonomy (e.g. 'copy.headline.vague').
CREATE TABLE finding_codes (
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
CREATE INDEX finding_codes_product_idx ON finding_codes (product_id, code);
CREATE INDEX finding_codes_code_idx ON finding_codes (code);

-- What happened after the report: accepted, shipped, measured. Feeds credibility and the Issue Graph.
CREATE TABLE fix_outcomes (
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
CREATE INDEX fix_outcomes_product_idx ON fix_outcomes (product_id);

-- Public predictions on a table's verdict (no money). Locked 24 h before the reveal.
CREATE TABLE predictions (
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
CREATE TABLE credibility_events (
  id TEXT PRIMARY KEY,
  user_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  role TEXT NOT NULL,
  kind TEXT NOT NULL CHECK (kind IN ('approved', 'outcome', 'foresight', 'adjustment')),
  ref_id TEXT NOT NULL,
  points REAL NOT NULL,
  created_at TEXT NOT NULL,
  UNIQUE (user_id, kind, ref_id)
);
CREATE INDEX credibility_events_user_idx ON credibility_events (user_id, role, created_at);

-- Pre-registered goal and audience context for a table (the Context Seat).
ALTER TABLE products ADD COLUMN goal_metric TEXT NOT NULL DEFAULT '';
ALTER TABLE products ADD COLUMN traffic_context TEXT NOT NULL DEFAULT '';
ALTER TABLE products ADD COLUMN verdict TEXT NOT NULL DEFAULT '';
ALTER TABLE products ADD COLUMN verdict_at TEXT;

-- Postgres only (Supabase): keep the same lock-down as every other table.
-- ALTER TABLE autopilot_runs ENABLE ROW LEVEL SECURITY;      REVOKE ALL ON autopilot_runs FROM anon, authenticated;
-- ALTER TABLE seat_offers ENABLE ROW LEVEL SECURITY;         REVOKE ALL ON seat_offers FROM anon, authenticated;
-- ALTER TABLE finding_codes ENABLE ROW LEVEL SECURITY;       REVOKE ALL ON finding_codes FROM anon, authenticated;
-- ALTER TABLE fix_outcomes ENABLE ROW LEVEL SECURITY;        REVOKE ALL ON fix_outcomes FROM anon, authenticated;
-- ALTER TABLE predictions ENABLE ROW LEVEL SECURITY;         REVOKE ALL ON predictions FROM anon, authenticated;
-- ALTER TABLE credibility_events ENABLE ROW LEVEL SECURITY;  REVOKE ALL ON credibility_events FROM anon, authenticated;
