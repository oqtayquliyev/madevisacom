-- Marketplace City, part 3: who is walking in the city right now (live presence, so everyone sees the same people).
-- One row per signed-in person; rows older than a few seconds are ignored and cleaned up. Timestamps are ISO-8601 strings.

CREATE TABLE city_presence (
  user_id TEXT PRIMARY KEY REFERENCES users(id) ON DELETE CASCADE,
  day TEXT NOT NULL,
  x REAL NOT NULL,
  z REAL NOT NULL,
  heading REAL NOT NULL DEFAULT 0,
  inside TEXT NOT NULL DEFAULT '',
  look TEXT NOT NULL DEFAULT '{}',
  seen_at TEXT NOT NULL
);
CREATE INDEX city_presence_day_idx ON city_presence (day, seen_at);
