-- When the client last edited the project brief (description and main question) while it runs. Shown on the project.
ALTER TABLE products ADD COLUMN IF NOT EXISTS brief_edited_at TEXT;

-- Re-assert row level security on the table this migration touches (the app connects as the service role).
DO $$
DECLARE t TEXT;
BEGIN
  FOREACH t IN ARRAY ARRAY['products']
  LOOP
    EXECUTE format('ALTER TABLE public.%I ENABLE ROW LEVEL SECURITY', t);
    EXECUTE format('REVOKE ALL ON public.%I FROM anon, authenticated', t);
  END LOOP;
END $$;
