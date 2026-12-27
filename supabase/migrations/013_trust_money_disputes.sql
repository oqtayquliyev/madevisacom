-- Phase 1-3 foundations: money states, clearing, platform credit, trust, ownership proof,
-- dispute ladder, messages, reports, payout requests, reminders, error log.
-- Safe to run more than once.
-- Timestamps are ISO-8601 strings; money is integer cents; flags are 0/1 integers.

-- ---- users: trust, identity, payout, 2FA ----
ALTER TABLE users ADD COLUMN IF NOT EXISTS identity_verified_at TEXT;
ALTER TABLE users ADD COLUMN IF NOT EXISTS legal_name TEXT;
ALTER TABLE users ADD COLUMN IF NOT EXISTS country TEXT;
ALTER TABLE users ADD COLUMN IF NOT EXISTS tax_form_at TEXT;
ALTER TABLE users ADD COLUMN IF NOT EXISTS payout_last4 TEXT;
ALTER TABLE users ADD COLUMN IF NOT EXISTS payout_hash TEXT;
ALTER TABLE users ADD COLUMN IF NOT EXISTS signup_key TEXT;
ALTER TABLE users ADD COLUMN IF NOT EXISTS email_flag TEXT;
ALTER TABLE users ADD COLUMN IF NOT EXISTS match_alerts INTEGER NOT NULL DEFAULT 1;
ALTER TABLE users ADD COLUMN IF NOT EXISTS creator_warned_at TEXT;
ALTER TABLE users ADD COLUMN IF NOT EXISTS totp_secret TEXT;
ALTER TABLE users ADD COLUMN IF NOT EXISTS totp_enabled_at TEXT;
ALTER TABLE users ADD COLUMN IF NOT EXISTS deleted_at TEXT;
CREATE INDEX IF NOT EXISTS users_payout_hash_idx ON users (payout_hash);
CREATE INDEX IF NOT EXISTS users_signup_key_idx ON users (signup_key);

-- ---- products ----
ALTER TABLE products ADD COLUMN IF NOT EXISTS work_order TEXT NOT NULL DEFAULT 'parallel';
ALTER TABLE products ADD COLUMN IF NOT EXISTS extended_at TEXT;
ALTER TABLE products ADD COLUMN IF NOT EXISTS settled_at TEXT;
ALTER TABLE products ADD COLUMN IF NOT EXISTS terms_ack_at TEXT;

-- ---- seats: pause / skip / auto-approve extension / lapse tracking ----
ALTER TABLE seats ADD COLUMN IF NOT EXISTS skipped_at TEXT;
ALTER TABLE seats ADD COLUMN IF NOT EXISTS paused_at TEXT;
ALTER TABLE seats ADD COLUMN IF NOT EXISTS paused_reason TEXT;
ALTER TABLE seats ADD COLUMN IF NOT EXISTS approve_ext_at TEXT;
ALTER TABLE seats ADD COLUMN IF NOT EXISTS hold_ms INTEGER;
ALTER TABLE seats ADD COLUMN IF NOT EXISTS first_seen_at TEXT;

-- ---- takes: evidence image ----
ALTER TABLE takes ADD COLUMN IF NOT EXISTS evidence_image_id TEXT;
ALTER TABLE takes ADD COLUMN IF NOT EXISTS checklist TEXT NOT NULL DEFAULT '';

-- ---- ledger: clearing window ----
ALTER TABLE ledger_entries ADD COLUMN IF NOT EXISTS available_at TEXT;

-- ---- disputes: settle -> mediation -> final ----
ALTER TABLE disputes ADD COLUMN IF NOT EXISTS stage TEXT NOT NULL DEFAULT 'settle';
ALTER TABLE disputes ADD COLUMN IF NOT EXISTS settle_until TEXT;
ALTER TABLE disputes ADD COLUMN IF NOT EXISTS creator_reply TEXT NOT NULL DEFAULT '';
ALTER TABLE disputes ADD COLUMN IF NOT EXISTS proposal TEXT NOT NULL DEFAULT '';
ALTER TABLE disputes ADD COLUMN IF NOT EXISTS proposal_until TEXT;
ALTER TABLE disputes ADD COLUMN IF NOT EXISTS proposal_by TEXT;
ALTER TABLE disputes ADD COLUMN IF NOT EXISTS proposal_percent INTEGER NOT NULL DEFAULT 0;
ALTER TABLE disputes ADD COLUMN IF NOT EXISTS judge_accepts INTEGER;
ALTER TABLE disputes ADD COLUMN IF NOT EXISTS owner_accepts INTEGER;

-- ---- uploads: object storage pointer ----
ALTER TABLE uploads ADD COLUMN IF NOT EXISTS storage_path TEXT;
ALTER TABLE uploads ADD COLUMN IF NOT EXISTS width INTEGER;
ALTER TABLE uploads ADD COLUMN IF NOT EXISTS height INTEGER;
ALTER TABLE uploads ADD COLUMN IF NOT EXISTS purpose TEXT NOT NULL DEFAULT 'table';

-- ---- platform credit (unfilled seats, tips budget) ----
CREATE TABLE IF NOT EXISTS credit_entries (
  id TEXT PRIMARY KEY,
  user_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  amount_cents INTEGER NOT NULL,
  kind TEXT NOT NULL,
  product_id TEXT REFERENCES products(id) ON DELETE SET NULL,
  seat_id TEXT REFERENCES seats(id) ON DELETE SET NULL,
  memo TEXT NOT NULL DEFAULT '',
  created_at TEXT NOT NULL,
  UNIQUE (kind, seat_id)
);
CREATE INDEX IF NOT EXISTS credit_user_idx ON credit_entries (user_id, created_at);

CREATE TABLE IF NOT EXISTS refund_requests (
  id TEXT PRIMARY KEY,
  user_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  amount_cents INTEGER NOT NULL CHECK (amount_cents > 0),
  status TEXT NOT NULL DEFAULT 'open',
  note TEXT NOT NULL DEFAULT '',
  resolution TEXT NOT NULL DEFAULT '',
  resolved_by TEXT REFERENCES users(id) ON DELETE SET NULL,
  created_at TEXT NOT NULL,
  resolved_at TEXT
);
CREATE INDEX IF NOT EXISTS refund_requests_status_idx ON refund_requests (status, created_at);

-- ---- ownership proof for security-tester seats ----
CREATE TABLE IF NOT EXISTS domain_proofs (
  id TEXT PRIMARY KEY,
  user_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  host TEXT NOT NULL,
  token TEXT NOT NULL,
  method TEXT,
  verified_at TEXT,
  last_checked_at TEXT,
  created_at TEXT NOT NULL,
  UNIQUE (user_id, host)
);

-- ---- per-seat message thread ----
CREATE TABLE IF NOT EXISTS messages (
  id TEXT PRIMARY KEY,
  seat_id TEXT NOT NULL REFERENCES seats(id) ON DELETE CASCADE,
  sender_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  body TEXT NOT NULL,
  attachment_id TEXT,
  masked INTEGER NOT NULL DEFAULT 0,
  created_at TEXT NOT NULL
);
CREATE INDEX IF NOT EXISTS messages_seat_idx ON messages (seat_id, created_at);

-- ---- reports + moderation ----
CREATE TABLE IF NOT EXISTS reports (
  id TEXT PRIMARY KEY,
  reporter_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  target_kind TEXT NOT NULL,
  target_id TEXT NOT NULL,
  reason TEXT NOT NULL,
  detail TEXT NOT NULL DEFAULT '',
  status TEXT NOT NULL DEFAULT 'open',
  resolution TEXT NOT NULL DEFAULT '',
  resolved_by TEXT REFERENCES users(id) ON DELETE SET NULL,
  created_at TEXT NOT NULL,
  resolved_at TEXT,
  UNIQUE (reporter_id, target_kind, target_id)
);
CREATE INDEX IF NOT EXISTS reports_status_idx ON reports (status, created_at);

-- ---- reviewer reliability ----
CREATE TABLE IF NOT EXISTS hold_lapses (
  id TEXT PRIMARY KEY,
  user_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  seat_id TEXT NOT NULL UNIQUE,
  created_at TEXT NOT NULL
);
CREATE INDEX IF NOT EXISTS hold_lapses_user_idx ON hold_lapses (user_id, created_at);

CREATE TABLE IF NOT EXISTS seat_reminders (
  seat_id TEXT NOT NULL REFERENCES seats(id) ON DELETE CASCADE,
  kind TEXT NOT NULL,
  sent_at TEXT NOT NULL,
  PRIMARY KEY (seat_id, kind)
);

CREATE TABLE IF NOT EXISTS role_badges (
  user_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  role TEXT NOT NULL,
  earned_at TEXT NOT NULL,
  PRIMARY KEY (user_id, role)
);

CREATE TABLE IF NOT EXISTS match_alert_log (
  user_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  product_id TEXT NOT NULL REFERENCES products(id) ON DELETE CASCADE,
  created_at TEXT NOT NULL,
  PRIMARY KEY (user_id, product_id)
);
CREATE INDEX IF NOT EXISTS match_alert_user_idx ON match_alert_log (user_id, created_at);

-- ---- trust and anti-abuse ----
CREATE TABLE IF NOT EXISTS account_links (
  id TEXT PRIMARY KEY,
  user_a TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  user_b TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  kind TEXT NOT NULL,
  created_at TEXT NOT NULL,
  UNIQUE (user_a, user_b, kind)
);

CREATE TABLE IF NOT EXISTS saved_reviewers (
  owner_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  reviewer_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  created_at TEXT NOT NULL,
  PRIMARY KEY (owner_id, reviewer_id)
);

CREATE TABLE IF NOT EXISTS creator_ratings (
  seat_id TEXT PRIMARY KEY REFERENCES seats(id) ON DELETE CASCADE,
  rater_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  ratee_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  brief_clear INTEGER NOT NULL,
  fair INTEGER NOT NULL,
  comment TEXT NOT NULL DEFAULT '',
  created_at TEXT NOT NULL
);
CREATE INDEX IF NOT EXISTS creator_ratings_ratee_idx ON creator_ratings (ratee_id);

CREATE TABLE IF NOT EXISTS idempotency_keys (
  key TEXT NOT NULL,
  user_id TEXT NOT NULL,
  kind TEXT NOT NULL,
  result TEXT NOT NULL DEFAULT '',
  created_at TEXT NOT NULL,
  PRIMARY KEY (key, user_id)
);

CREATE TABLE IF NOT EXISTS table_views (
  id TEXT PRIMARY KEY,
  product_id TEXT NOT NULL REFERENCES products(id) ON DELETE CASCADE,
  user_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  created_at TEXT NOT NULL
);
CREATE INDEX IF NOT EXISTS table_views_product_idx ON table_views (product_id, created_at);

CREATE TABLE IF NOT EXISTS contractor_terms (
  user_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  version TEXT NOT NULL,
  accepted_at TEXT NOT NULL,
  PRIMARY KEY (user_id, version)
);

-- ---- payout requests (two-person approval above a threshold) ----
CREATE TABLE IF NOT EXISTS payout_requests (
  id TEXT PRIMARY KEY,
  user_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  amount_cents INTEGER NOT NULL CHECK (amount_cents > 0),
  method TEXT NOT NULL,
  reference TEXT NOT NULL DEFAULT '',
  note TEXT NOT NULL DEFAULT '',
  status TEXT NOT NULL DEFAULT 'pending',
  requested_by TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  approved_by TEXT REFERENCES users(id) ON DELETE SET NULL,
  payout_id TEXT,
  created_at TEXT NOT NULL,
  decided_at TEXT
);
CREATE INDEX IF NOT EXISTS payout_requests_status_idx ON payout_requests (status, created_at);

-- ---- diagnostics ----
CREATE TABLE IF NOT EXISTS error_log (
  id TEXT PRIMARY KEY,
  message TEXT NOT NULL,
  stack TEXT NOT NULL DEFAULT '',
  path TEXT NOT NULL DEFAULT '',
  digest TEXT NOT NULL DEFAULT '',
  created_at TEXT NOT NULL
);
CREATE INDEX IF NOT EXISTS error_log_created_idx ON error_log (created_at);

CREATE TABLE IF NOT EXISTS bug_reports (
  id TEXT PRIMARY KEY,
  user_id TEXT REFERENCES users(id) ON DELETE SET NULL,
  page TEXT NOT NULL DEFAULT '',
  detail TEXT NOT NULL,
  created_at TEXT NOT NULL
);

DO $$
DECLARE t TEXT;
BEGIN
  FOREACH t IN ARRAY ARRAY['credit_entries','refund_requests','domain_proofs','messages','reports','hold_lapses','seat_reminders','role_badges','match_alert_log','account_links','saved_reviewers','creator_ratings','idempotency_keys','table_views','contractor_terms','payout_requests','error_log','bug_reports']
  LOOP
    EXECUTE format('ALTER TABLE public.%I ENABLE ROW LEVEL SECURITY', t);
    EXECUTE format('REVOKE ALL ON public.%I FROM anon, authenticated', t);
  END LOOP;
END $$;
