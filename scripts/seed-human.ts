// Fills the Human Advantage tables (taxonomy, roles, mappings, future professions, sources) for this build.
// Runs in predeploy right after migrations, so no visitor request ever has to wait for it.
// Idempotent: does nothing when the database already holds this build's seed version; admin edits are kept.
// First it closes sessions left "idle in transaction" (for example by a request that timed out mid-transaction),
// because those hold locks that would otherwise block the seed and every page that touches these tables.
import { getDb } from '../src/lib/db.ts';
import { seedHuman, SEED_VERSION } from '../src/lib/human/store.ts';
import { ensureProjectBlueprints } from '../src/lib/human/projectIntelligence.ts';
import { ensureAssessments } from '../src/lib/human/assessments.ts';
import { ensureTraceSeeded } from '../src/lib/trace/store.ts';

const t = Date.now();
process.env.WM_DB_TIMEOUT_MS = '0'; // long-running script: no per-query limit
const db = await getDb();
if (db.kind === 'postgres') {
  const stuck = await db.all<{ pid: number; ok: boolean }>(
    `SELECT pid, pg_terminate_backend(pid) AS ok FROM pg_stat_activity
     WHERE datname = current_database() AND pid <> pg_backend_pid()
       AND state IN ('idle in transaction', 'idle in transaction (aborted)') AND state_change < now() - interval '30 seconds'`,
  );
  if (stuck.length) console.log(`Closed ${stuck.length} stuck database session(s).`);
}
const r = await seedHuman();
await ensureProjectBlueprints(db);
await ensureAssessments(db);
await ensureTraceSeeded(db);
console.log(`Human Advantage + assessments + blueprints + TRACE data ${r === 'seeded' ? 'seeded' : 'already current'} (${SEED_VERSION}) in ${Date.now() - t} ms.`);
process.exit(0);
