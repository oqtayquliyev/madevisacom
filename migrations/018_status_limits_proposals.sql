-- Marketplace City, part 5: a status line above your head, room capacity set by the client, and proposals
-- (a seat request carries a short message, one optional link and one optional image).

ALTER TABLE users ADD COLUMN city_status TEXT NOT NULL DEFAULT '';
ALTER TABLE users ADD COLUMN city_status_kind TEXT NOT NULL DEFAULT '';
ALTER TABLE users ADD COLUMN city_status_role TEXT NOT NULL DEFAULT '';
ALTER TABLE users ADD COLUMN city_status_at TEXT;
ALTER TABLE products ADD COLUMN room_limit INTEGER NOT NULL DEFAULT 8;
ALTER TABLE seat_requests ADD COLUMN link TEXT NOT NULL DEFAULT '';
ALTER TABLE seat_requests ADD COLUMN upload_id TEXT;
