-- Human Contribution Protocol (Supabase / Postgres). Safe to run more than once.: contribution modes, accepted terms, observations,
-- AI-use declarations, follow-up questions, integrity signals and the receipt event log.

ALTER TABLE seats ADD COLUMN IF NOT EXISTS mode TEXT NOT NULL DEFAULT 'human_led' CHECK (mode IN ('human_only', 'human_led', 'collab'));
ALTER TABLE seats ADD COLUMN IF NOT EXISTS evidence_req TEXT NOT NULL DEFAULT 'none' CHECK (evidence_req IN ('none', 'link', 'steps', 'both'));
ALTER TABLE seats ADD COLUMN IF NOT EXISTS criteria TEXT NOT NULL DEFAULT '';
ALTER TABLE seats ADD COLUMN IF NOT EXISTS terms_accepted_at TEXT;
ALTER TABLE seats ADD COLUMN IF NOT EXISTS terms_snapshot TEXT NOT NULL DEFAULT '';

ALTER TABLE takes ADD COLUMN IF NOT EXISTS observations TEXT NOT NULL DEFAULT '';
ALTER TABLE takes ADD COLUMN IF NOT EXISTS ai_use TEXT NOT NULL DEFAULT 'none' CHECK (ai_use IN ('none', 'editing', 'collab'));
ALTER TABLE takes ADD COLUMN IF NOT EXISTS ai_note TEXT NOT NULL DEFAULT '';
ALTER TABLE takes ADD COLUMN IF NOT EXISTS q_relevance INTEGER;
ALTER TABLE takes ADD COLUMN IF NOT EXISTS q_specific INTEGER;
ALTER TABLE takes ADD COLUMN IF NOT EXISTS q_actionable INTEGER;
ALTER TABLE takes ADD COLUMN IF NOT EXISTS q_evidence INTEGER;

-- Append-only record of what actually happened to a seat. The Contribution Receipt is built from it.
CREATE TABLE IF NOT EXISTS contribution_events (
  id TEXT PRIMARY KEY,
  seat_id TEXT NOT NULL REFERENCES seats(id) ON DELETE CASCADE,
  kind TEXT NOT NULL,
  detail TEXT NOT NULL DEFAULT '',
  actor_id TEXT,
  created_at TEXT NOT NULL
);
CREATE INDEX IF NOT EXISTS contribution_events_seat_idx ON contribution_events (seat_id, created_at);

-- One follow-up per seat, grounded in a specific submitted finding.
CREATE TABLE IF NOT EXISTS followups (
  id TEXT PRIMARY KEY,
  seat_id TEXT NOT NULL UNIQUE REFERENCES seats(id) ON DELETE CASCADE,
  question TEXT NOT NULL,
  source TEXT NOT NULL CHECK (source IN ('system', 'creator')),
  answer TEXT,
  asked_at TEXT NOT NULL,
  answered_at TEXT
);

-- Warning signals. Never proof of misconduct: a moderator dismisses or confirms each one.
CREATE TABLE IF NOT EXISTS integrity_signals (
  id TEXT PRIMARY KEY,
  seat_id TEXT NOT NULL REFERENCES seats(id) ON DELETE CASCADE,
  kind TEXT NOT NULL,
  detail TEXT NOT NULL DEFAULT '',
  status TEXT NOT NULL CHECK (status IN ('open', 'dismissed', 'confirmed')),
  reviewed_by TEXT REFERENCES users(id) ON DELETE SET NULL,
  review_note TEXT NOT NULL DEFAULT '',
  created_at TEXT NOT NULL,
  reviewed_at TEXT,
  UNIQUE (seat_id, kind)
);
CREATE INDEX IF NOT EXISTS integrity_signals_status_idx ON integrity_signals (status, created_at);

DO $$
DECLARE t TEXT;
BEGIN
  FOREACH t IN ARRAY ARRAY['contribution_events','followups','integrity_signals']
  LOOP
    EXECUTE format('ALTER TABLE public.%I ENABLE ROW LEVEL SECURITY', t);
    EXECUTE format('REVOKE ALL ON public.%I FROM anon, authenticated', t);
  END LOOP;
END $$;
