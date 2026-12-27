-- Global Professional Intelligence Database extensions for PostgreSQL / Neon / Supabase
-- Additive migration: preserves all existing tables and records.

CREATE TABLE IF NOT EXISTS hx_project_blueprints (
  id TEXT PRIMARY KEY,
  slug TEXT NOT NULL UNIQUE,
  name TEXT NOT NULL,
  category TEXT NOT NULL DEFAULT 'Software development',
  summary TEXT NOT NULL DEFAULT '',
  work_order TEXT NOT NULL DEFAULT 'sequential' CHECK (work_order IN ('parallel', 'sequential')),
  objectives_json TEXT NOT NULL DEFAULT '[]',
  outcomes_json TEXT NOT NULL DEFAULT '[]',
  roles_json TEXT NOT NULL DEFAULT '[]',
  edges_json TEXT NOT NULL DEFAULT '[]',
  recommended_additions_json TEXT NOT NULL DEFAULT '[]',
  keywords TEXT NOT NULL DEFAULT '',
  origin TEXT NOT NULL DEFAULT 'seed' CHECK (origin IN ('seed', 'admin')),
  status TEXT NOT NULL DEFAULT 'published' CHECK (status IN ('published', 'draft', 'archived')),
  updated_at TEXT NOT NULL
);
CREATE INDEX IF NOT EXISTS hx_project_blueprints_status ON hx_project_blueprints(status, category);

CREATE TABLE IF NOT EXISTS hx_project_plans (
  id TEXT PRIMARY KEY,
  owner_id TEXT REFERENCES users(id) ON DELETE SET NULL,
  blueprint_slug TEXT NOT NULL DEFAULT '',
  title TEXT NOT NULL,
  project_type TEXT NOT NULL DEFAULT '',
  category TEXT NOT NULL DEFAULT 'Software development',
  objectives_json TEXT NOT NULL DEFAULT '[]',
  outcomes_json TEXT NOT NULL DEFAULT '[]',
  brief TEXT NOT NULL DEFAULT '',
  work_order TEXT NOT NULL DEFAULT 'sequential' CHECK (work_order IN ('parallel', 'sequential')),
  roles_json TEXT NOT NULL DEFAULT '[]',
  edges_json TEXT NOT NULL DEFAULT '[]',
  product_id TEXT REFERENCES products(id) ON DELETE SET NULL,
  status TEXT NOT NULL DEFAULT 'draft' CHECK (status IN ('draft', 'published', 'archived')),
  created_at TEXT NOT NULL,
  updated_at TEXT NOT NULL
);
CREATE INDEX IF NOT EXISTS hx_project_plans_owner ON hx_project_plans(owner_id, updated_at);
CREATE INDEX IF NOT EXISTS hx_project_plans_product ON hx_project_plans(product_id);

CREATE TABLE IF NOT EXISTS hx_role_invites (
  id TEXT PRIMARY KEY,
  plan_id TEXT NOT NULL REFERENCES hx_project_plans(id) ON DELETE CASCADE,
  role_uid TEXT NOT NULL,
  role_title TEXT NOT NULL,
  pro_user_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  inviter_id TEXT REFERENCES users(id) ON DELETE SET NULL,
  note TEXT NOT NULL DEFAULT '',
  status TEXT NOT NULL DEFAULT 'sent' CHECK (status IN ('sent', 'accepted', 'declined')),
  created_at TEXT NOT NULL,
  UNIQUE (plan_id, role_uid, pro_user_id)
);
CREATE INDEX IF NOT EXISTS hx_role_invites_plan ON hx_role_invites(plan_id);
CREATE INDEX IF NOT EXISTS hx_role_invites_pro ON hx_role_invites(pro_user_id);

-- Row level security: the app connects as the service role; nothing is exposed to anon or authenticated clients.
DO $$
DECLARE t TEXT;
BEGIN
  FOREACH t IN ARRAY ARRAY[
    'hx_project_blueprints',
    'hx_project_plans',
    'hx_role_invites'
  ]
  LOOP
    EXECUTE format('ALTER TABLE public.%I ENABLE ROW LEVEL SECURITY', t);
    IF EXISTS (SELECT 1 FROM pg_roles WHERE rolname = 'anon') AND EXISTS (SELECT 1 FROM pg_roles WHERE rolname = 'authenticated') THEN
      EXECUTE format('REVOKE ALL ON public.%I FROM anon, authenticated', t);
    END IF;
  END LOOP;
END $$;
