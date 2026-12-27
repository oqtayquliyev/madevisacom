-- Phase 1-3 foundations: money states, clearing, platform credit, trust, ownership proof,
-- dispute ladder, messages, reports, payout requests, reminders, error log.
-- Timestamps are ISO-8601 strings; money is integer cents; flags are 0/1 integers.

-- ---- users: trust, identity, payout, 2FA ----
ALTER TABLE users ADD COLUMN identity_verified_at TEXT;
ALTER TABLE users ADD COLUMN legal_name TEXT;
ALTER TABLE users ADD COLUMN country TEXT;
ALTER TABLE users ADD COLUMN tax_form_at TEXT;
ALTER TABLE users ADD COLUMN payout_last4 TEXT;
ALTER TABLE users ADD COLUMN payout_hash TEXT;
ALTER TABLE users ADD COLUMN signup_key TEXT;
ALTER TABLE users ADD COLUMN email_flag TEXT;
ALTER TABLE users ADD COLUMN match_alerts INTEGER NOT NULL DEFAULT 1;
ALTER TABLE users ADD COLUMN creator_warned_at TEXT;
ALTER TABLE users ADD COLUMN totp_secret TEXT;
ALTER TABLE users ADD COLUMN totp_enabled_at TEXT;
ALTER TABLE users ADD COLUMN deleted_at TEXT;
CREATE INDEX users_payout_hash_idx ON users (payout_hash);
CREATE INDEX users_signup_key_idx ON users (signup_key);

-- ---- products ----
ALTER TABLE products ADD COLUMN work_order TEXT NOT NULL DEFAULT 'parallel';
ALTER TABLE products ADD COLUMN extended_at TEXT;
ALTER TABLE products ADD COLUMN settled_at TEXT;
ALTER TABLE products ADD COLUMN terms_ack_at TEXT;

-- ---- seats: pause / skip / auto-approve extension / lapse tracking ----
ALTER TABLE seats ADD COLUMN skipped_at TEXT;
ALTER TABLE seats ADD COLUMN paused_at TEXT;
ALTER TABLE seats ADD COLUMN paused_reason TEXT;
ALTER TABLE seats ADD COLUMN approve_ext_at TEXT;
ALTER TABLE seats ADD COLUMN hold_ms INTEGER;
ALTER TABLE seats ADD COLUMN first_seen_at TEXT;

-- ---- takes: evidence image ----
ALTER TABLE takes ADD COLUMN evidence_image_id TEXT;
ALTER TABLE takes ADD COLUMN checklist TEXT NOT NULL DEFAULT '';

-- ---- ledger: clearing window ----
ALTER TABLE ledger_entries ADD COLUMN available_at TEXT;

-- ---- disputes: settle -> mediation -> final ----
ALTER TABLE disputes ADD COLUMN stage TEXT NOT NULL DEFAULT 'settle';
ALTER TABLE disputes ADD COLUMN settle_until TEXT;
ALTER TABLE disputes ADD COLUMN creator_reply TEXT NOT NULL DEFAULT '';
ALTER TABLE disputes ADD COLUMN proposal TEXT NOT NULL DEFAULT '';
ALTER TABLE disputes ADD COLUMN proposal_until TEXT;
ALTER TABLE disputes ADD COLUMN proposal_by TEXT;
ALTER TABLE disputes ADD COLUMN proposal_percent INTEGER NOT NULL DEFAULT 0;
ALTER TABLE disputes ADD COLUMN judge_accepts INTEGER;
ALTER TABLE disputes ADD COLUMN owner_accepts INTEGER;

-- ---- uploads: object storage pointer ----
ALTER TABLE uploads ADD COLUMN storage_path TEXT;
ALTER TABLE uploads ADD COLUMN width INTEGER;
ALTER TABLE uploads ADD COLUMN height INTEGER;
ALTER TABLE uploads ADD COLUMN purpose TEXT NOT NULL DEFAULT 'table';

-- ---- platform credit (unfilled seats, tips budget) ----
CREATE TABLE credit_entries (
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
CREATE INDEX credit_user_idx ON credit_entries (user_id, created_at);

CREATE TABLE refund_requests (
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
CREATE INDEX refund_requests_status_idx ON refund_requests (status, created_at);

-- ---- ownership proof for security-tester seats ----
CREATE TABLE domain_proofs (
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
CREATE TABLE messages (
  id TEXT PRIMARY KEY,
  seat_id TEXT NOT NULL REFERENCES seats(id) ON DELETE CASCADE,
  sender_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  body TEXT NOT NULL,
  attachment_id TEXT,
  masked INTEGER NOT NULL DEFAULT 0,
  created_at TEXT NOT NULL
);
CREATE INDEX messages_seat_idx ON messages (seat_id, created_at);

-- ---- reports + moderation ----
CREATE TABLE reports (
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
CREATE INDEX reports_status_idx ON reports (status, created_at);

-- ---- reviewer reliability ----
CREATE TABLE hold_lapses (
  id TEXT PRIMARY KEY,
  user_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  seat_id TEXT NOT NULL UNIQUE,
  created_at TEXT NOT NULL
);
CREATE INDEX hold_lapses_user_idx ON hold_lapses (user_id, created_at);

CREATE TABLE seat_reminders (
  seat_id TEXT NOT NULL REFERENCES seats(id) ON DELETE CASCADE,
  kind TEXT NOT NULL,
  sent_at TEXT NOT NULL,
  PRIMARY KEY (seat_id, kind)
);

CREATE TABLE role_badges (
  user_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  role TEXT NOT NULL,
  earned_at TEXT NOT NULL,
  PRIMARY KEY (user_id, role)
);

CREATE TABLE match_alert_log (
  user_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  product_id TEXT NOT NULL REFERENCES products(id) ON DELETE CASCADE,
  created_at TEXT NOT NULL,
  PRIMARY KEY (user_id, product_id)
);
CREATE INDEX match_alert_user_idx ON match_alert_log (user_id, created_at);

-- ---- trust and anti-abuse ----
CREATE TABLE account_links (
  id TEXT PRIMARY KEY,
  user_a TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  user_b TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  kind TEXT NOT NULL,
  created_at TEXT NOT NULL,
  UNIQUE (user_a, user_b, kind)
);

CREATE TABLE saved_reviewers (
  owner_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  reviewer_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  created_at TEXT NOT NULL,
  PRIMARY KEY (owner_id, reviewer_id)
);

CREATE TABLE creator_ratings (
  seat_id TEXT PRIMARY KEY REFERENCES seats(id) ON DELETE CASCADE,
  rater_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  ratee_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  brief_clear INTEGER NOT NULL,
  fair INTEGER NOT NULL,
  comment TEXT NOT NULL DEFAULT '',
  created_at TEXT NOT NULL
);
CREATE INDEX creator_ratings_ratee_idx ON creator_ratings (ratee_id);

CREATE TABLE idempotency_keys (
  key TEXT NOT NULL,
  user_id TEXT NOT NULL,
  kind TEXT NOT NULL,
  result TEXT NOT NULL DEFAULT '',
  created_at TEXT NOT NULL,
  PRIMARY KEY (key, user_id)
);

CREATE TABLE table_views (
  id TEXT PRIMARY KEY,
  product_id TEXT NOT NULL REFERENCES products(id) ON DELETE CASCADE,
  user_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  created_at TEXT NOT NULL
);
CREATE INDEX table_views_product_idx ON table_views (product_id, created_at);

CREATE TABLE contractor_terms (
  user_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  version TEXT NOT NULL,
  accepted_at TEXT NOT NULL,
  PRIMARY KEY (user_id, version)
);

-- ---- payout requests (two-person approval above a threshold) ----
CREATE TABLE payout_requests (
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
CREATE INDEX payout_requests_status_idx ON payout_requests (status, created_at);

-- ---- diagnostics ----
CREATE TABLE error_log (
  id TEXT PRIMARY KEY,
  message TEXT NOT NULL,
  stack TEXT NOT NULL DEFAULT '',
  path TEXT NOT NULL DEFAULT '',
  digest TEXT NOT NULL DEFAULT '',
  created_at TEXT NOT NULL
);
CREATE INDEX error_log_created_idx ON error_log (created_at);

CREATE TABLE bug_reports (
  id TEXT PRIMARY KEY,
  user_id TEXT REFERENCES users(id) ON DELETE SET NULL,
  page TEXT NOT NULL DEFAULT '',
  detail TEXT NOT NULL,
  created_at TEXT NOT NULL
);
