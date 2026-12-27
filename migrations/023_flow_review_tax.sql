-- Task flow (several seats can be put to work at once), promoted vacancies, chat attachments, profile photos,
-- admin review of tables and professional profiles, client details at sign-up, and tax information for payouts.
-- Timestamps are ISO-8601 strings; flags are 0/1 integers.

-- The client puts one or more seated professionals to work (shown in green). NULL = not started by the client.
ALTER TABLE seats ADD COLUMN working_at TEXT;
-- An open seat the client promotes on the landing page ("we are hiring this role").
ALTER TABLE seats ADD COLUMN promoted_at TEXT;
UPDATE seats SET working_at = (SELECT p.updated_at FROM products p WHERE p.moth_seat_id = seats.id) WHERE id IN (SELECT moth_seat_id FROM products WHERE moth_seat_id IS NOT NULL);

-- Image attachments in the table channel.
ALTER TABLE table_messages ADD COLUMN attachment_id TEXT;

-- Admin review: tables and professional profiles are checked before they are public.
ALTER TABLE products ADD COLUMN review_status TEXT NOT NULL DEFAULT 'approved' CHECK (review_status IN ('pending', 'approved', 'rejected'));
ALTER TABLE products ADD COLUMN review_note TEXT NOT NULL DEFAULT '';
ALTER TABLE users ADD COLUMN pro_review TEXT NOT NULL DEFAULT 'approved' CHECK (pro_review IN ('pending', 'approved', 'rejected'));
ALTER TABLE users ADD COLUMN pro_review_note TEXT NOT NULL DEFAULT '';

-- Profile photo (an upload) instead of the illustrated portrait.
ALTER TABLE users ADD COLUMN avatar_id TEXT;
-- Client details asked at sign-up.
ALTER TABLE users ADD COLUMN client_kind TEXT NOT NULL DEFAULT '';
ALTER TABLE users ADD COLUMN client_site TEXT NOT NULL DEFAULT '';

-- Tax information before the first payout (W-9 for US persons, W-8BEN for everyone else). The full tax id is
-- stored encrypted with the app secret; only the last 4 characters are ever shown.
ALTER TABLE users ADD COLUMN tax_form TEXT NOT NULL DEFAULT '';
ALTER TABLE users ADD COLUMN tax_name TEXT NOT NULL DEFAULT '';
ALTER TABLE users ADD COLUMN tax_address TEXT NOT NULL DEFAULT '';
ALTER TABLE users ADD COLUMN tax_country TEXT NOT NULL DEFAULT '';
ALTER TABLE users ADD COLUMN tax_id_enc TEXT;
ALTER TABLE users ADD COLUMN tax_id_last4 TEXT NOT NULL DEFAULT '';
ALTER TABLE users ADD COLUMN tax_signed_at TEXT;
