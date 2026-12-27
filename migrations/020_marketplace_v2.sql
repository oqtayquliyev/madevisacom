-- Marketplace v2: 3 to N seats per table (no longer exactly five), paid tables only (a $25 minimum budget),
-- budgets paid in one go or as a deposit plus a balance, Gumroad price tiers kept in settings, professional
-- profiles (LinkedIn, headline, experience), client/professional choice after sign-up, and a sandbox for the admin test lab.
-- Timestamps are ISO-8601 strings; money is integer cents; flags are 0/1 integers.

-- ---- seats: lift the five-seat cap (SQLite cannot drop a CHECK, so the table is rebuilt; foreign keys are off during migrations) ----
CREATE TABLE seats_v2 (
  id TEXT PRIMARY KEY,
  product_id TEXT NOT NULL REFERENCES products(id) ON DELETE CASCADE,
  position INTEGER NOT NULL CHECK (position >= 0 AND position < 20),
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
  UNIQUE (product_id, position),
  UNIQUE (product_id, judge_id)
);
INSERT INTO seats_v2 (id, product_id, position, role, reward_cents, status, judge_id, via_spin, claimed_at, hold_expires_at, submitted_at, decided_at,
  decision_reason, is_top, mode, evidence_req, criteria, terms_accepted_at, terms_snapshot, skipped_at, paused_at, paused_reason, approve_ext_at, hold_ms, first_seen_at)
SELECT id, product_id, position, role, reward_cents, status, judge_id, via_spin, claimed_at, hold_expires_at, submitted_at, decided_at,
  decision_reason, is_top, mode, evidence_req, criteria, terms_accepted_at, terms_snapshot, skipped_at, paused_at, paused_reason, approve_ext_at, hold_ms, first_seen_at
FROM seats;
DROP TABLE seats;
ALTER TABLE seats_v2 RENAME TO seats;
CREATE INDEX seats_judge_idx ON seats (judge_id);

-- ---- users: professional profile, account type, sandbox ----
ALTER TABLE users ADD COLUMN account_type TEXT NOT NULL DEFAULT '';
ALTER TABLE users ADD COLUMN headline TEXT NOT NULL DEFAULT '';
ALTER TABLE users ADD COLUMN linkedin_url TEXT NOT NULL DEFAULT '';
ALTER TABLE users ADD COLUMN years_experience INTEGER;
ALTER TABLE users ADD COLUMN languages TEXT NOT NULL DEFAULT '';
ALTER TABLE users ADD COLUMN rate_cents INTEGER;
ALTER TABLE users ADD COLUMN available INTEGER NOT NULL DEFAULT 1;
ALTER TABLE users ADD COLUMN company TEXT NOT NULL DEFAULT '';
ALTER TABLE users ADD COLUMN client_goal TEXT NOT NULL DEFAULT '';
ALTER TABLE users ADD COLUMN is_test INTEGER NOT NULL DEFAULT 0;
-- Everyone who already picked roles is a professional; everyone who already onboarded without roles is a client.
UPDATE users SET account_type = 'pro' WHERE skills <> '';
UPDATE users SET account_type = 'client' WHERE account_type = '' AND onboarded_at IS NOT NULL;

-- ---- products: the budget (what the client pays, fee included), money received so far, the deposit, sandbox ----
ALTER TABLE products ADD COLUMN budget_cents INTEGER NOT NULL DEFAULT 0;
ALTER TABLE products ADD COLUMN paid_cents INTEGER NOT NULL DEFAULT 0;
ALTER TABLE products ADD COLUMN deposit_cents INTEGER NOT NULL DEFAULT 0;
ALTER TABLE products ADD COLUMN is_test INTEGER NOT NULL DEFAULT 0;
UPDATE products SET budget_cents = reward_pool_cents + fee_cents;
UPDATE products SET paid_cents = reward_pool_cents + fee_cents WHERE funded_at IS NOT NULL;

-- ---- orders: what the payment was for and which Gumroad product it went through ----
ALTER TABLE orders ADD COLUMN kind TEXT NOT NULL DEFAULT 'full';
ALTER TABLE orders ADD COLUMN gumroad_product_id TEXT;
ALTER TABLE orders ADD COLUMN allow_test INTEGER NOT NULL DEFAULT 0;
ALTER TABLE orders ADD COLUMN created_by TEXT;

-- ---- admin-editable settings (Gumroad price tiers, deposit rule, seat limits) ----
CREATE TABLE app_settings (
  key TEXT PRIMARY KEY,
  value TEXT NOT NULL,
  updated_by TEXT,
  updated_at TEXT NOT NULL
);
