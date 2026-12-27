-- Marketplace v2: 3 to N seats per table (no longer exactly five), paid tables only (a $25 minimum budget),
-- budgets paid in one go or as a deposit plus a balance, Gumroad price tiers kept in settings, professional
-- profiles (LinkedIn, headline, experience), client/professional choice after sign-up, and a sandbox for the admin test lab.

-- ---- seats: lift the five-seat cap ----
ALTER TABLE seats DROP CONSTRAINT IF EXISTS seats_position_check;
ALTER TABLE seats ADD CONSTRAINT seats_position_check CHECK (position >= 0 AND position < 20);
ALTER TABLE seats ADD COLUMN IF NOT EXISTS reward_pending INTEGER NOT NULL DEFAULT 0;

-- ---- users: professional profile, account type, sandbox ----
ALTER TABLE users ADD COLUMN IF NOT EXISTS account_type TEXT NOT NULL DEFAULT '';
ALTER TABLE users ADD COLUMN IF NOT EXISTS headline TEXT NOT NULL DEFAULT '';
ALTER TABLE users ADD COLUMN IF NOT EXISTS linkedin_url TEXT NOT NULL DEFAULT '';
ALTER TABLE users ADD COLUMN IF NOT EXISTS years_experience INTEGER;
ALTER TABLE users ADD COLUMN IF NOT EXISTS languages TEXT NOT NULL DEFAULT '';
ALTER TABLE users ADD COLUMN IF NOT EXISTS rate_cents INTEGER;
ALTER TABLE users ADD COLUMN IF NOT EXISTS available INTEGER NOT NULL DEFAULT 1;
ALTER TABLE users ADD COLUMN IF NOT EXISTS company TEXT NOT NULL DEFAULT '';
ALTER TABLE users ADD COLUMN IF NOT EXISTS client_goal TEXT NOT NULL DEFAULT '';
ALTER TABLE users ADD COLUMN IF NOT EXISTS is_test INTEGER NOT NULL DEFAULT 0;
UPDATE users SET account_type = 'pro' WHERE skills <> '' AND account_type = '';
UPDATE users SET account_type = 'client' WHERE account_type = '' AND onboarded_at IS NOT NULL;

-- ---- products: budget (fee included), money received so far, deposit, sandbox ----
ALTER TABLE products ADD COLUMN IF NOT EXISTS budget_cents INTEGER NOT NULL DEFAULT 0;
ALTER TABLE products ADD COLUMN IF NOT EXISTS paid_cents INTEGER NOT NULL DEFAULT 0;
ALTER TABLE products ADD COLUMN IF NOT EXISTS deposit_cents INTEGER NOT NULL DEFAULT 0;
ALTER TABLE products ADD COLUMN IF NOT EXISTS is_test INTEGER NOT NULL DEFAULT 0;
UPDATE products SET budget_cents = reward_pool_cents + fee_cents WHERE budget_cents = 0;
UPDATE products SET paid_cents = reward_pool_cents + fee_cents WHERE funded_at IS NOT NULL AND paid_cents = 0;

-- ---- orders ----
ALTER TABLE orders ADD COLUMN IF NOT EXISTS kind TEXT NOT NULL DEFAULT 'full';
ALTER TABLE orders ADD COLUMN IF NOT EXISTS gumroad_product_id TEXT;
ALTER TABLE orders ADD COLUMN IF NOT EXISTS allow_test INTEGER NOT NULL DEFAULT 0;
ALTER TABLE orders ADD COLUMN IF NOT EXISTS created_by TEXT;

-- ---- admin-editable settings ----
CREATE TABLE IF NOT EXISTS app_settings (
  key TEXT PRIMARY KEY,
  value TEXT NOT NULL,
  updated_by TEXT,
  updated_at TEXT NOT NULL
);

DO $$
DECLARE
  t text;
BEGIN
  FOREACH t IN ARRAY ARRAY['app_settings','users','products','seats','orders']
  LOOP
    EXECUTE format('ALTER TABLE public.%I ENABLE ROW LEVEL SECURITY', t);
    EXECUTE format('REVOKE ALL ON public.%I FROM anon, authenticated', t);
  END LOOP;
END $$;
