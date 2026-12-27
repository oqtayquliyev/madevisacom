// Applies pending migrations.
//   With DATABASE_URL (Supabase/Postgres): runs supabase/migrations/*.sql in order.
//   Without it (local SQLite): runs migrations/*.sql.
// You can also paste supabase/migrations/010_whoismoth_tables.sql into Supabase's SQL Editor instead.
import fs from 'node:fs';
import path from 'node:path';
import { getDb, nowIso } from '../src/lib/db.ts';

process.env.WM_DB_TIMEOUT_MS = '0'; // long-running script: no per-query limit
process.env.WM_SKIP_AUTO_MIGRATE = '1'; // CLI applies all files from supabase/migrations directly
const db = await getDb();
if (db.kind === 'sqlite') {
  console.log('Local SQLite database is migrated automatically.');
} else {
  const dir = path.join(process.cwd(), 'supabase', 'migrations');
  // The previous app (Instagram tracker) used tables with the same names but different columns. Our own `reports`
  // table (moderation) has the same name, so legacy means: a `reports` table but no `schema_migrations` bookkeeping.
  const legacy = await db.get<{ t: string | null; m: string | null }>("SELECT to_regclass('public.reports')::text AS t, to_regclass('public.schema_migrations')::text AS m");
  if (legacy?.t && !legacy.m) {
    console.error(
      'This database still has tables from the previous WhoIsMoth app.\n' +
        'Back it up, run supabase/reset_previous_app.sql in the Supabase SQL Editor, then run this command again.',
    );
    process.exit(1);
  }
  const exists = await db.get<{ t: string | null }>("SELECT to_regclass('public.schema_migrations')::text AS t");
  const applied = new Set(exists?.t ? (await db.all<{ name: string }>('SELECT name FROM schema_migrations')).map((r) => r.name) : []);
  for (const file of fs.readdirSync(dir).filter((f) => f.endsWith('.sql')).sort()) {
    if (applied.has(file)) continue;
    const sql = fs.readFileSync(path.join(dir, file), 'utf8');
    await db.tx(async (t) => {
      // Fail fast instead of queueing behind a busy table: a waiting ALTER TABLE blocks every request on that table.
      await t.run("SET LOCAL lock_timeout = '10s'");
      await t.run("SET LOCAL statement_timeout = '300s'");
      await t.run(sql);
      await t.run('INSERT INTO schema_migrations (name, applied_at) VALUES (?, ?) ON CONFLICT (name) DO NOTHING', [file, nowIso()]);
    });
    console.log(`Applied ${file}`);
  }
  console.log('Database is up to date.');
}
process.exit(0);
