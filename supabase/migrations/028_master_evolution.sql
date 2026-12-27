-- Master Product Evolution (PostgreSQL / Supabase / Neon mirror of migrations/028_master_evolution.sql).

ALTER TABLE hx_capabilities ADD COLUMN IF NOT EXISTS indicators TEXT NOT NULL DEFAULT '';
ALTER TABLE hx_capabilities ADD COLUMN IF NOT EXISTS related_caps TEXT NOT NULL DEFAULT '';
ALTER TABLE hx_capabilities ADD COLUMN IF NOT EXISTS ai_exposure TEXT NOT NULL DEFAULT 'Low';
ALTER TABLE hx_capabilities ADD COLUMN IF NOT EXISTS assessment_methods TEXT NOT NULL DEFAULT '';
ALTER TABLE hx_capabilities ADD COLUMN IF NOT EXISTS development_methods TEXT NOT NULL DEFAULT '';
ALTER TABLE hx_capabilities ADD COLUMN IF NOT EXISTS importance_tier TEXT NOT NULL DEFAULT 'essential';

ALTER TABLE hx_project_blueprints ADD COLUMN IF NOT EXISTS phases_json TEXT NOT NULL DEFAULT '[]';
ALTER TABLE hx_project_blueprints ADD COLUMN IF NOT EXISTS typical_budget_cents INTEGER NOT NULL DEFAULT 0;
ALTER TABLE hx_project_blueprints ADD COLUMN IF NOT EXISTS typical_weeks INTEGER NOT NULL DEFAULT 6;

ALTER TABLE hx_project_plans ADD COLUMN IF NOT EXISTS phases_json TEXT NOT NULL DEFAULT '[]';
ALTER TABLE hx_project_plans ADD COLUMN IF NOT EXISTS constraints TEXT NOT NULL DEFAULT '';
ALTER TABLE hx_project_plans ADD COLUMN IF NOT EXISTS target_budget_cents INTEGER NOT NULL DEFAULT 0;
ALTER TABLE hx_project_plans ADD COLUMN IF NOT EXISTS deadline TEXT NOT NULL DEFAULT '';

CREATE TABLE IF NOT EXISTS hx_assessments (
  id TEXT PRIMARY KEY,
  slug TEXT NOT NULL UNIQUE,
  title TEXT NOT NULL,
  family_id TEXT NOT NULL REFERENCES hx_families(id),
  instrument_type TEXT NOT NULL CHECK (instrument_type IN ('validated', 'experimental')),
  methodology TEXT NOT NULL,
  duration_min INTEGER NOT NULL DEFAULT 5,
  summary TEXT NOT NULL DEFAULT '',
  measures_text TEXT NOT NULL DEFAULT '',
  how_it_works TEXT NOT NULL DEFAULT '',
  capability_ids TEXT NOT NULL DEFAULT '',
  scenarios_json TEXT NOT NULL DEFAULT '[]',
  development_json TEXT NOT NULL DEFAULT '[]',
  published INTEGER NOT NULL DEFAULT 1,
  updated_at TEXT NOT NULL
);
CREATE INDEX IF NOT EXISTS hx_assessments_family ON hx_assessments(family_id, published);

CREATE TABLE IF NOT EXISTS hx_assessment_attempts (
  id TEXT PRIMARY KEY,
  user_id TEXT REFERENCES users(id) ON DELETE SET NULL,
  session_key TEXT NOT NULL DEFAULT '',
  assessment_id TEXT NOT NULL REFERENCES hx_assessments(id) ON DELETE CASCADE,
  score INTEGER NOT NULL DEFAULT 0,
  level_label TEXT NOT NULL DEFAULT '',
  answers_json TEXT NOT NULL DEFAULT '[]',
  dimensions_json TEXT NOT NULL DEFAULT '[]',
  recommendations_json TEXT NOT NULL DEFAULT '[]',
  duration_sec INTEGER NOT NULL DEFAULT 0,
  created_at TEXT NOT NULL
);
CREATE INDEX IF NOT EXISTS hx_attempts_user ON hx_assessment_attempts(user_id, created_at);
CREATE INDEX IF NOT EXISTS hx_attempts_session ON hx_assessment_attempts(session_key, created_at);
CREATE INDEX IF NOT EXISTS hx_attempts_assessment ON hx_assessment_attempts(assessment_id, created_at);

DO $$
DECLARE t TEXT;
BEGIN
  FOREACH t IN ARRAY ARRAY['hx_assessments', 'hx_assessment_attempts']
  LOOP
    EXECUTE format('ALTER TABLE public.%I ENABLE ROW LEVEL SECURITY', t);
    IF EXISTS (SELECT 1 FROM pg_roles WHERE rolname = 'anon') AND EXISTS (SELECT 1 FROM pg_roles WHERE rolname = 'authenticated') THEN
      EXECUTE format('REVOKE ALL ON public.%I FROM anon, authenticated', t);
    END IF;
  END LOOP;
END $$;
