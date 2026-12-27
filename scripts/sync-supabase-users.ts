// One-time: copies existing WhoIsMoth users into Supabase → Authentication → Users.
// Run: npm run db:sync-auth   (needs DATABASE_URL, SUPABASE_URL, SUPABASE_SERVICE_ROLE_KEY in .env.local)
import { getDb } from '../src/lib/db.ts';
import { mirrorUser, mirrorConfigured } from '../src/lib/supabaseMirror.ts';

if (!mirrorConfigured()) {
  console.error('Set SUPABASE_URL and SUPABASE_SERVICE_ROLE_KEY first.');
  process.exit(1);
}
process.env.WM_DB_TIMEOUT_MS = '0'; // long-running script: no per-query limit
const db = await getDb();
const users = await db.all<{ id: string; email: string; name: string; email_verified_at: string | null }>('SELECT id, email, name, email_verified_at FROM users ORDER BY created_at');
const tally: Record<string, number> = {};
for (const u of users) {
  const r = await mirrorUser({ id: u.id, email: u.email, name: u.name, verified: Boolean(u.email_verified_at) });
  tally[r] = (tally[r] ?? 0) + 1;
}
console.log(`Done. ${users.length} users:`, tally);
process.exit(0);
