-- MadeVisa database (Cloudflare D1).
--
-- Paste this whole file into Cloudflare → Storage & databases → D1 → madevisa → Console
-- and press Execute. Running it again is safe (it only creates what is missing).
--
-- Free plan limits it is designed around: 500 MB per database, 5 million rows read and
-- 100,000 rows written per day. The website reads ready-made lists ("blobs") instead of
-- scanning the jobs table, and the daily job cycle only writes new and closed jobs.

-- Every live job. Filled and cleaned by the daily job cycle (fetcher/run.ts).
CREATE TABLE IF NOT EXISTS jobs (
  id          TEXT PRIMARY KEY,          -- short stable id, e.g. "k3x9q2m1ab"
  source      TEXT NOT NULL,             -- where it came from, e.g. "greenhouse:stripe"
  title       TEXT NOT NULL,
  company     TEXT NOT NULL,
  country     TEXT,                      -- ISO code (DE, NL …) or NULL when unclear / several
  city        TEXT,
  location    TEXT,                      -- location exactly as the company wrote it
  remote      INTEGER NOT NULL DEFAULT 0,
  arrangement TEXT,                      -- onsite | hybrid | remote
  visa        TEXT,                      -- offered | not_offered | NULL (ad doesn't say)
  employment  TEXT,
  experience  TEXT,
  salary      TEXT,
  department  TEXT,
  url         TEXT NOT NULL,             -- the company's own job page
  posted_at   TEXT NOT NULL,             -- ISO date the company posted it
  first_seen  TEXT NOT NULL,             -- ISO date MadeVisa first saw it
  description TEXT                       -- cleaned HTML
);
CREATE INDEX IF NOT EXISTS jobs_posted ON jobs (posted_at);
CREATE INDEX IF NOT EXISTS jobs_country ON jobs (country, posted_at);
CREATE INDEX IF NOT EXISTS jobs_visa ON jobs (visa, posted_at);
CREATE INDEX IF NOT EXISTS jobs_company ON jobs (company, posted_at);

-- Ready-made lists the website serves as they are (all jobs for the board, statistics,
-- the sitemap). Split into parts because one SQL statement may be at most 100 KB.
CREATE TABLE IF NOT EXISTS blobs (
  key        TEXT NOT NULL,
  part       INTEGER NOT NULL,
  body       TEXT NOT NULL,
  updated_at TEXT NOT NULL,
  PRIMARY KEY (key, part)
);

-- One line per run of the daily job cycle (shown on /job-market and /status).
CREATE TABLE IF NOT EXISTS runs (
  id             INTEGER PRIMARY KEY AUTOINCREMENT,
  started_at     TEXT NOT NULL,
  finished_at    TEXT,
  added          INTEGER NOT NULL DEFAULT 0,
  removed        INTEGER NOT NULL DEFAULT 0,
  total          INTEGER NOT NULL DEFAULT 0,
  sources_ok     INTEGER NOT NULL DEFAULT 0,
  sources_failed INTEGER NOT NULL DEFAULT 0,
  failed_list    TEXT,                   -- which company feeds failed, so they can be fixed or removed
  note           TEXT
);

-- ============================================================================
-- Admin: UX Case Study & Design Evidence Center (persistent D1 storage)
-- ============================================================================

CREATE TABLE IF NOT EXISTS ux_sections (
  slug         TEXT PRIMARY KEY,
  title        TEXT NOT NULL,
  status       TEXT NOT NULL DEFAULT 'needs_review',
  content_json TEXT NOT NULL,
  ai_generated INTEGER NOT NULL DEFAULT 0,
  updated_at   TEXT NOT NULL
);

CREATE TABLE IF NOT EXISTS ux_evidence (
  id                  TEXT PRIMARY KEY,
  title               TEXT NOT NULL,
  description         TEXT NOT NULL DEFAULT '',
  category            TEXT NOT NULL DEFAULT 'screenshot',
  evidence_type       TEXT NOT NULL DEFAULT 'screenshot',
  source_url          TEXT NOT NULL DEFAULT '',
  file_mime           TEXT NOT NULL DEFAULT '',
  file_data           TEXT NOT NULL DEFAULT '',
  before_data         TEXT NOT NULL DEFAULT '',
  annotations_json    TEXT NOT NULL DEFAULT '[]',
  related_feature     TEXT NOT NULL DEFAULT '',
  section_slug        TEXT NOT NULL DEFAULT 'overview',
  verification_status TEXT NOT NULL DEFAULT 'verified',
  evidence_date       TEXT NOT NULL DEFAULT '',
  created_at          TEXT NOT NULL
);
CREATE INDEX IF NOT EXISTS ux_evidence_section ON ux_evidence (section_slug, created_at);

CREATE TABLE IF NOT EXISTS ux_decisions (
  id                 TEXT PRIMARY KEY,
  title              TEXT NOT NULL,
  feature            TEXT NOT NULL DEFAULT '',
  problem            TEXT NOT NULL DEFAULT '',
  original_decision  TEXT NOT NULL DEFAULT '',
  alternatives       TEXT NOT NULL DEFAULT '',
  rationale          TEXT NOT NULL DEFAULT '',
  improvements       TEXT NOT NULL DEFAULT '',
  before_evidence_id TEXT NOT NULL DEFAULT '',
  after_evidence_id  TEXT NOT NULL DEFAULT '',
  ai_suggestions     TEXT NOT NULL DEFAULT '',
  status             TEXT NOT NULL DEFAULT 'needs_review',
  created_at         TEXT NOT NULL,
  updated_at         TEXT NOT NULL
);

CREATE TABLE IF NOT EXISTS ux_manual_metrics (
  id         TEXT PRIMARY KEY,
  name       TEXT NOT NULL,
  value      TEXT NOT NULL,
  unit       TEXT NOT NULL DEFAULT '',
  date_range TEXT NOT NULL DEFAULT '',
  source     TEXT NOT NULL DEFAULT '',
  notes      TEXT NOT NULL DEFAULT '',
  created_at TEXT NOT NULL
);

CREATE TABLE IF NOT EXISTS ux_figma_links (
  id             TEXT PRIMARY KEY,
  file_key       TEXT NOT NULL DEFAULT '',
  file_name      TEXT NOT NULL,
  figma_url      TEXT NOT NULL,
  frame_name     TEXT NOT NULL DEFAULT '',
  section_slug   TEXT NOT NULL DEFAULT 'design-system',
  component_name TEXT NOT NULL DEFAULT '',
  thumbnail_url  TEXT NOT NULL DEFAULT '',
  status         TEXT NOT NULL DEFAULT 'linked',
  notes          TEXT NOT NULL DEFAULT '',
  created_at     TEXT NOT NULL
);

