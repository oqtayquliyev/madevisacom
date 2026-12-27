-- Capability Development Platform (PostgreSQL / Supabase / Neon mirror of migrations/029_capability_development.sql).

ALTER TABLE hx_assessment_attempts ADD COLUMN IF NOT EXISTS assessment_version TEXT NOT NULL DEFAULT 'v2.0';
ALTER TABLE hx_assessment_attempts ADD COLUMN IF NOT EXISTS difficulty TEXT NOT NULL DEFAULT 'standard';
ALTER TABLE hx_assessment_attempts ADD COLUMN IF NOT EXISTS accuracy_pct INTEGER NOT NULL DEFAULT 0;
ALTER TABLE hx_assessment_attempts ADD COLUMN IF NOT EXISTS consistency_pct INTEGER NOT NULL DEFAULT 0;
ALTER TABLE hx_assessment_attempts ADD COLUMN IF NOT EXISTS adaptability_pct INTEGER NOT NULL DEFAULT 0;
ALTER TABLE hx_assessment_attempts ADD COLUMN IF NOT EXISTS level_num INTEGER NOT NULL DEFAULT 1;

CREATE TABLE IF NOT EXISTS hx_dev_paths (
  id TEXT PRIMARY KEY,
  user_id TEXT REFERENCES users(id) ON DELETE CASCADE,
  session_key TEXT NOT NULL DEFAULT '',
  current_role_id INTEGER REFERENCES hx_roles(id) ON DELETE SET NULL,
  current_role_title TEXT NOT NULL DEFAULT '',
  target_role_id INTEGER REFERENCES hx_roles(id) ON DELETE SET NULL,
  target_role_title TEXT NOT NULL DEFAULT '',
  created_at TEXT NOT NULL,
  updated_at TEXT NOT NULL
);
CREATE INDEX IF NOT EXISTS hx_dev_paths_user ON hx_dev_paths(user_id, updated_at);
CREATE INDEX IF NOT EXISTS hx_dev_paths_session ON hx_dev_paths(session_key, updated_at);

CREATE TABLE IF NOT EXISTS hx_certificates (
  id TEXT PRIMARY KEY,
  cert_code TEXT NOT NULL UNIQUE,
  user_id TEXT REFERENCES users(id) ON DELETE SET NULL,
  session_key TEXT NOT NULL DEFAULT '',
  holder_name TEXT NOT NULL,
  capability_id TEXT NOT NULL DEFAULT '',
  capability_name TEXT NOT NULL,
  assessment_slug TEXT NOT NULL,
  assessment_title TEXT NOT NULL,
  assessment_version TEXT NOT NULL DEFAULT 'v2.0',
  methodology TEXT NOT NULL DEFAULT '',
  achieved_level TEXT NOT NULL,
  level_num INTEGER NOT NULL DEFAULT 1,
  score INTEGER NOT NULL DEFAULT 0,
  attempt_id TEXT REFERENCES hx_assessment_attempts(id) ON DELETE SET NULL,
  issued_at TEXT NOT NULL
);
CREATE INDEX IF NOT EXISTS hx_certificates_user ON hx_certificates(user_id, issued_at);
CREATE INDEX IF NOT EXISTS hx_certificates_session ON hx_certificates(session_key, issued_at);
CREATE INDEX IF NOT EXISTS hx_certificates_code ON hx_certificates(cert_code);

DO $$
DECLARE t TEXT;
BEGIN
  FOREACH t IN ARRAY ARRAY['hx_dev_paths', 'hx_certificates']
  LOOP
    EXECUTE format('ALTER TABLE public.%I ENABLE ROW LEVEL SECURITY', t);
    IF EXISTS (SELECT 1 FROM pg_roles WHERE rolname = 'anon') AND EXISTS (SELECT 1 FROM pg_roles WHERE rolname = 'authenticated') THEN
      EXECUTE format('REVOKE ALL ON public.%I FROM anon, authenticated', t);
    END IF;
  END LOOP;
END $$;
