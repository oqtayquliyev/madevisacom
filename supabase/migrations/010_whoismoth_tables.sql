-- WHOISMOTH schema (Supabase / Postgres, production).
-- Run once in Supabase → SQL Editor on a FRESH database, or via npm run db:migrate.
-- If this database still holds tables from the previous WhoIsMoth app, run supabase/reset_previous_app.sql first.

CREATE TABLE IF NOT EXISTS schema_migrations (name TEXT PRIMARY KEY, applied_at TEXT NOT NULL);


CREATE TABLE users (
  id TEXT PRIMARY KEY,
  email TEXT NOT NULL UNIQUE,
  email_verified_at TEXT,
  password_hash TEXT,
  name TEXT NOT NULL,
  handle TEXT NOT NULL UNIQUE,
  bio TEXT NOT NULL DEFAULT '',
  skills TEXT NOT NULL DEFAULT '',
  portfolio_url TEXT,
  payout_method TEXT,
  payout_details TEXT,
  notify_email INTEGER NOT NULL DEFAULT 1,
  banned_at TEXT,
  created_at TEXT NOT NULL
);

CREATE TABLE auth_accounts (
  id TEXT PRIMARY KEY,
  user_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  provider TEXT NOT NULL,
  provider_account_id TEXT NOT NULL,
  created_at TEXT NOT NULL,
  UNIQUE (provider, provider_account_id)
);

CREATE TABLE sessions (
  id_hash TEXT PRIMARY KEY,
  user_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  created_at TEXT NOT NULL,
  expires_at TEXT NOT NULL
);

CREATE TABLE email_tokens (
  token_hash TEXT PRIMARY KEY,
  user_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  purpose TEXT NOT NULL CHECK (purpose IN ('verify', 'reset')),
  created_at TEXT NOT NULL,
  expires_at TEXT NOT NULL,
  used_at TEXT
);

CREATE TABLE products (
  id TEXT PRIMARY KEY,
  slug TEXT NOT NULL UNIQUE,
  owner_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  name TEXT NOT NULL,
  tagline TEXT NOT NULL,
  url TEXT NOT NULL,
  description TEXT NOT NULL,
  category TEXT NOT NULL,
  audience TEXT NOT NULL,
  stage TEXT NOT NULL CHECK (stage IN ('idea', 'prototype', 'beta', 'launched')),
  question TEXT NOT NULL,
  instructions TEXT NOT NULL DEFAULT '',
  competitors TEXT NOT NULL DEFAULT '',
  test_scope TEXT NOT NULL DEFAULT '',
  status TEXT NOT NULL CHECK (status IN ('awaiting_funding', 'open', 'closed', 'hidden')),
  reward_pool_cents INTEGER NOT NULL DEFAULT 0,
  fee_cents INTEGER NOT NULL DEFAULT 0,
  funded_at TEXT,
  deadline_at TEXT NOT NULL,
  report_token TEXT NOT NULL,
  upvote_count INTEGER NOT NULL DEFAULT 0,
  created_at TEXT NOT NULL,
  updated_at TEXT NOT NULL
);
CREATE INDEX products_status_idx ON products (status, created_at);
CREATE INDEX products_owner_idx ON products (owner_id);

CREATE TABLE seats (
  id TEXT PRIMARY KEY,
  product_id TEXT NOT NULL REFERENCES products(id) ON DELETE CASCADE,
  position INTEGER NOT NULL CHECK (position >= 0 AND position < 5),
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
  UNIQUE (product_id, position),
  UNIQUE (product_id, judge_id)
);
CREATE INDEX seats_judge_idx ON seats (judge_id);

CREATE TABLE takes (
  id TEXT PRIMARY KEY,
  seat_id TEXT NOT NULL UNIQUE REFERENCES seats(id) ON DELETE CASCADE,
  judge_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  headline TEXT NOT NULL DEFAULT '',
  works TEXT NOT NULL DEFAULT '',
  fixes TEXT NOT NULL DEFAULT '',
  suggestion TEXT NOT NULL DEFAULT '',
  score INTEGER,
  basis TEXT NOT NULL DEFAULT 'opinion' CHECK (basis IN ('tested', 'opinion', 'mixed')),
  evidence_url TEXT NOT NULL DEFAULT '',
  coi_declared INTEGER NOT NULL DEFAULT 0,
  content_hash TEXT,
  flags TEXT NOT NULL DEFAULT '',
  version INTEGER NOT NULL DEFAULT 0,
  created_at TEXT NOT NULL,
  updated_at TEXT NOT NULL
);
CREATE INDEX takes_hash_idx ON takes (content_hash);

CREATE TABLE upvotes (
  product_id TEXT NOT NULL REFERENCES products(id) ON DELETE CASCADE,
  user_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  created_at TEXT NOT NULL,
  PRIMARY KEY (product_id, user_id)
);

CREATE TABLE xp_events (
  id TEXT PRIMARY KEY,
  user_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  role TEXT NOT NULL,
  kind TEXT NOT NULL,
  points INTEGER NOT NULL,
  ref_id TEXT NOT NULL,
  created_at TEXT NOT NULL,
  UNIQUE (user_id, kind, ref_id)
);
CREATE INDEX xp_user_idx ON xp_events (user_id, created_at);

CREATE TABLE orders (
  id TEXT PRIMARY KEY,
  product_id TEXT NOT NULL REFERENCES products(id) ON DELETE CASCADE,
  ref TEXT NOT NULL UNIQUE,
  amount_cents INTEGER NOT NULL,
  status TEXT NOT NULL CHECK (status IN ('pending', 'paid', 'refunded')),
  external_sale_id TEXT UNIQUE,
  verification_method TEXT,
  is_test INTEGER NOT NULL DEFAULT 0,
  created_at TEXT NOT NULL,
  paid_at TEXT
);

CREATE TABLE payment_events (
  id TEXT PRIMARY KEY,
  event_key TEXT NOT NULL UNIQUE,
  external_sale_id TEXT,
  outcome TEXT NOT NULL,
  error_code TEXT,
  received_at TEXT NOT NULL
);

CREATE TABLE payouts (
  id TEXT PRIMARY KEY,
  user_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  amount_cents INTEGER NOT NULL CHECK (amount_cents > 0),
  method TEXT NOT NULL,
  reference TEXT NOT NULL DEFAULT '',
  status TEXT NOT NULL CHECK (status IN ('sent', 'failed')),
  note TEXT NOT NULL DEFAULT '',
  created_by TEXT REFERENCES users(id) ON DELETE SET NULL,
  created_at TEXT NOT NULL
);

-- Append-only. Balances are always SUM(amount_cents); nothing is ever updated in place.
CREATE TABLE ledger_entries (
  id TEXT PRIMARY KEY,
  user_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  kind TEXT NOT NULL CHECK (kind IN ('reward', 'reversal', 'payout', 'payout_return')),
  amount_cents INTEGER NOT NULL,
  seat_id TEXT REFERENCES seats(id) ON DELETE SET NULL,
  payout_id TEXT REFERENCES payouts(id) ON DELETE SET NULL,
  memo TEXT NOT NULL DEFAULT '',
  created_at TEXT NOT NULL,
  UNIQUE (seat_id, kind),
  UNIQUE (payout_id, kind)
);
CREATE INDEX ledger_user_idx ON ledger_entries (user_id, created_at);

CREATE TABLE disputes (
  id TEXT PRIMARY KEY,
  seat_id TEXT NOT NULL UNIQUE REFERENCES seats(id) ON DELETE CASCADE,
  judge_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  reason TEXT NOT NULL,
  status TEXT NOT NULL CHECK (status IN ('open', 'upheld', 'overturned')),
  resolution_note TEXT NOT NULL DEFAULT '',
  resolved_by TEXT REFERENCES users(id) ON DELETE SET NULL,
  created_at TEXT NOT NULL,
  resolved_at TEXT
);

CREATE TABLE notifications (
  id TEXT PRIMARY KEY,
  user_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  text TEXT NOT NULL,
  href TEXT NOT NULL,
  read_at TEXT,
  created_at TEXT NOT NULL
);
CREATE INDEX notifications_user_idx ON notifications (user_id, created_at);

CREATE TABLE audit_events (
  id TEXT PRIMARY KEY,
  actor_id TEXT,
  action TEXT NOT NULL,
  metadata_json TEXT NOT NULL DEFAULT '{}',
  created_at TEXT NOT NULL
);

CREATE TABLE rate_limits (
  bucket TEXT NOT NULL,
  window_start BIGINT NOT NULL,
  count INTEGER NOT NULL,
  PRIMARY KEY (bucket, window_start)
);

-- Lock every table away from Supabase's public API roles. The app connects
-- server-side as the database owner via DATABASE_URL; anon/authenticated get nothing.
DO $$
DECLARE t TEXT;
BEGIN
  FOREACH t IN ARRAY ARRAY['schema_migrations','users','auth_accounts','sessions','email_tokens','products','seats','takes','upvotes',
    'xp_events','orders','payment_events','payouts','ledger_entries','disputes','notifications','audit_events','rate_limits']
  LOOP
    EXECUTE format('ALTER TABLE public.%I ENABLE ROW LEVEL SECURITY', t);
    EXECUTE format('REVOKE ALL ON public.%I FROM anon, authenticated', t);
  END LOOP;
END $$;
