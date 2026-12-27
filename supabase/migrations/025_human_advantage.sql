-- Human Advantage Explorer: capability taxonomy, role ↔ capability relationships, future professions,
-- evidence sources, saved capability profiles, and human skills on seats and professional profiles.
-- Taxonomy and roles are seeded by the app on first use (src/lib/human/store.ts, versioned in hx_meta),
-- so admin edits survive re-seeds. Text lists are newline-separated capability ids.

CREATE TABLE IF NOT EXISTS hx_meta (key TEXT PRIMARY KEY, value TEXT NOT NULL);

CREATE TABLE IF NOT EXISTS hx_families (
  id TEXT PRIMARY KEY,
  code TEXT NOT NULL UNIQUE,
  name TEXT NOT NULL,
  icon TEXT NOT NULL DEFAULT 'compass',
  color TEXT NOT NULL DEFAULT '#495057',
  position INTEGER NOT NULL DEFAULT 0,
  summary TEXT NOT NULL DEFAULT '',
  why TEXT NOT NULL DEFAULT '',
  ai_assist TEXT NOT NULL DEFAULT '',
  human_remains TEXT NOT NULL DEFAULT '',
  updated_at TEXT NOT NULL
);

CREATE TABLE IF NOT EXISTS hx_capabilities (
  id TEXT PRIMARY KEY,
  num INTEGER NOT NULL DEFAULT 0,
  aliases TEXT NOT NULL DEFAULT '',
  name TEXT NOT NULL,
  family_id TEXT NOT NULL REFERENCES hx_families(id),
  basis TEXT NOT NULL DEFAULT 'assist' CHECK (basis IN ('assist', 'simulate', 'relation', 'presence', 'authority', 'accountable', 'context')),
  definition TEXT NOT NULL DEFAULT '',
  why_value TEXT NOT NULL DEFAULT '',
  ai_assist TEXT NOT NULL DEFAULT '',
  human_remains TEXT NOT NULL DEFAULT '',
  examples TEXT NOT NULL DEFAULT '',
  industries TEXT NOT NULL DEFAULT '',
  sections TEXT NOT NULL DEFAULT '',
  sources TEXT NOT NULL DEFAULT '',
  status TEXT NOT NULL DEFAULT 'published' CHECK (status IN ('published', 'draft', 'archived')),
  origin TEXT NOT NULL DEFAULT 'seed' CHECK (origin IN ('seed', 'admin')),
  search TEXT NOT NULL DEFAULT '',
  updated_at TEXT NOT NULL
);
CREATE INDEX IF NOT EXISTS hx_capabilities_family ON hx_capabilities(family_id, status);
CREATE INDEX IF NOT EXISTS hx_capabilities_name ON hx_capabilities(name);

CREATE TABLE IF NOT EXISTS hx_roles (
  id INTEGER PRIMARY KEY,
  title TEXT NOT NULL,
  industry TEXT NOT NULL,
  industry_slug TEXT NOT NULL,
  grp TEXT NOT NULL,
  level TEXT NOT NULL,
  classification TEXT NOT NULL CHECK (classification IN ('existing', 'evolved', 'new', 'emerging', 'speculative')),
  timeline TEXT NOT NULL,
  outlook TEXT NOT NULL,
  exposure TEXT NOT NULL,
  task_automation INTEGER NOT NULL DEFAULT 0,
  evidence TEXT NOT NULL,
  confidence TEXT NOT NULL,
  remote INTEGER NOT NULL DEFAULT 0,
  freelance INTEGER NOT NULL DEFAULT 0,
  changer INTEGER NOT NULL DEFAULT 0,
  no_degree INTEGER NOT NULL DEFAULT 0,
  interpersonal INTEGER NOT NULL DEFAULT 0,
  physical INTEGER NOT NULL DEFAULT 0,
  accountability INTEGER NOT NULL DEFAULT 0,
  creative INTEGER NOT NULL DEFAULT 0,
  investigative INTEGER NOT NULL DEFAULT 0,
  leadership INTEGER NOT NULL DEFAULT 0,
  community INTEGER NOT NULL DEFAULT 0,
  adaptive INTEGER NOT NULL DEFAULT 0,
  growth_rank INTEGER NOT NULL DEFAULT 0,
  status TEXT NOT NULL DEFAULT 'published' CHECK (status IN ('published', 'draft', 'archived')),
  classification_override TEXT,
  search TEXT NOT NULL DEFAULT '',
  updated_at TEXT NOT NULL
);
CREATE INDEX IF NOT EXISTS hx_roles_industry ON hx_roles(industry_slug);
CREATE INDEX IF NOT EXISTS hx_roles_filter ON hx_roles(status, classification, outlook, exposure);

CREATE TABLE IF NOT EXISTS hx_role_caps (
  role_id INTEGER NOT NULL REFERENCES hx_roles(id) ON DELETE CASCADE,
  capability_id TEXT NOT NULL REFERENCES hx_capabilities(id) ON DELETE CASCADE,
  importance TEXT NOT NULL CHECK (importance IN ('essential', 'valuable', 'complementary')),
  weight INTEGER NOT NULL,
  source TEXT NOT NULL CHECK (source IN ('research', 'industry', 'text', 'admin')),
  evidence TEXT NOT NULL DEFAULT '',
  explanation TEXT NOT NULL DEFAULT '',
  context TEXT NOT NULL DEFAULT '',
  sources TEXT NOT NULL DEFAULT '',
  updated_at TEXT NOT NULL,
  PRIMARY KEY (role_id, capability_id)
);
CREATE INDEX IF NOT EXISTS hx_role_caps_cap ON hx_role_caps(capability_id, weight);

CREATE TABLE IF NOT EXISTS hx_sources (
  id TEXT PRIMARY KEY,
  title TEXT NOT NULL,
  publisher TEXT NOT NULL DEFAULT '',
  published TEXT NOT NULL DEFAULT '',
  geography TEXT NOT NULL DEFAULT '',
  evidence_type TEXT NOT NULL DEFAULT '',
  url TEXT NOT NULL DEFAULT '',
  note TEXT NOT NULL DEFAULT '',
  confidence TEXT NOT NULL DEFAULT 'Medium',
  reviewed_at TEXT NOT NULL DEFAULT '',
  updated_at TEXT NOT NULL
);

CREATE TABLE IF NOT EXISTS hx_future_roles (
  id TEXT PRIMARY KEY,
  title TEXT NOT NULL,
  industry TEXT NOT NULL,
  theme TEXT NOT NULL DEFAULT '',
  classification TEXT NOT NULL CHECK (classification IN ('existing', 'evolved', 'emerging', 'new', 'speculative')),
  horizon TEXT NOT NULL CHECK (horizon IN ('2027-2028', '2029-2030', '2031-2035', '2036-2040', '2041+')),
  confidence TEXT NOT NULL CHECK (confidence IN ('High', 'Medium', 'Low')),
  profile TEXT NOT NULL DEFAULT '{}',
  sources TEXT NOT NULL DEFAULT '',
  status TEXT NOT NULL DEFAULT 'published' CHECK (status IN ('published', 'draft', 'archived')),
  reviewed_at TEXT NOT NULL DEFAULT '',
  updated_at TEXT NOT NULL
);
CREATE INDEX IF NOT EXISTS hx_future_roles_horizon ON hx_future_roles(status, horizon);

CREATE TABLE IF NOT EXISTS hx_future_caps (
  future_id TEXT NOT NULL REFERENCES hx_future_roles(id) ON DELETE CASCADE,
  capability_id TEXT NOT NULL REFERENCES hx_capabilities(id) ON DELETE CASCADE,
  importance TEXT NOT NULL CHECK (importance IN ('essential', 'valuable', 'complementary')),
  weight INTEGER NOT NULL,
  PRIMARY KEY (future_id, capability_id)
);
CREATE INDEX IF NOT EXISTS hx_future_caps_cap ON hx_future_caps(capability_id);

CREATE TABLE IF NOT EXISTS hx_profiles (
  user_id TEXT PRIMARY KEY REFERENCES users(id) ON DELETE CASCADE,
  caps TEXT NOT NULL DEFAULT '',
  env TEXT NOT NULL DEFAULT '',
  prefs TEXT NOT NULL DEFAULT '',
  filters TEXT NOT NULL DEFAULT '',
  updated_at TEXT NOT NULL
);

ALTER TABLE seats ADD COLUMN IF NOT EXISTS human_skills TEXT NOT NULL DEFAULT '';
ALTER TABLE users ADD COLUMN IF NOT EXISTS human_skills TEXT NOT NULL DEFAULT '';

-- Row level security: the app connects as the service role; nothing is exposed to anon or authenticated clients.
DO $$
DECLARE t TEXT;
BEGIN
  FOREACH t IN ARRAY ARRAY['hx_meta', 'hx_families', 'hx_capabilities', 'hx_roles', 'hx_role_caps', 'hx_sources', 'hx_future_roles', 'hx_future_caps', 'hx_profiles']
  LOOP
    EXECUTE format('ALTER TABLE public.%I ENABLE ROW LEVEL SECURITY', t);
    EXECUTE format('REVOKE ALL ON public.%I FROM anon, authenticated', t);
  END LOOP;
END $$;
