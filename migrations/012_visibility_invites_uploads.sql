-- Private/public tables, anonymous participants, screenshot uploads, per-seat invite links, onboarding.

ALTER TABLE products ADD COLUMN visibility TEXT NOT NULL DEFAULT 'public' CHECK (visibility IN ('public', 'private'));
ALTER TABLE products ADD COLUMN anonymous INTEGER NOT NULL DEFAULT 0;
ALTER TABLE products ADD COLUMN image_id TEXT;
ALTER TABLE users ADD COLUMN onboarded_at TEXT;

-- Screenshots (base64 text keeps one code path for SQLite and Postgres). Unattached files are purged after a day.
CREATE TABLE uploads (
  id TEXT PRIMARY KEY,
  owner_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  mime TEXT NOT NULL,
  size_bytes INTEGER NOT NULL,
  data_b64 TEXT NOT NULL,
  attached INTEGER NOT NULL DEFAULT 0,
  created_at TEXT NOT NULL
);
CREATE INDEX uploads_owner_idx ON uploads (owner_id, created_at);

-- One invite link per seat. Whoever opens it is told who invited them and to which role.
CREATE TABLE invites (
  id TEXT PRIMARY KEY,
  product_id TEXT NOT NULL REFERENCES products(id) ON DELETE CASCADE,
  seat_id TEXT NOT NULL REFERENCES seats(id) ON DELETE CASCADE,
  token TEXT NOT NULL UNIQUE,
  created_by TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  accepted_by TEXT REFERENCES users(id) ON DELETE SET NULL,
  accepted_at TEXT,
  revoked_at TEXT,
  created_at TEXT NOT NULL
);
CREATE INDEX invites_product_idx ON invites (product_id);
CREATE INDEX invites_seat_idx ON invites (seat_id);
