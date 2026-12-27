// Audit log for security-relevant and money-relevant events. Metadata is
// minimal: identifiers and counts, never tokens, secrets, passwords or review text.
import { getDb, nowIso, type Db } from './db.ts';
import { randomId } from './crypto.ts';

const FORBIDDEN_KEYS = /token|secret|password|cookie|session|hash/i;

export async function audit(action: string, actorId: string | null, metadata: Record<string, unknown> = {}, db?: Db): Promise<void> {
  const clean: Record<string, unknown> = {};
  for (const [k, v] of Object.entries(metadata)) {
    if (FORBIDDEN_KEYS.test(k)) continue;
    clean[k] = typeof v === 'string' ? v.slice(0, 200) : v;
  }
  const d = db ?? (await getDb());
  await d.run('INSERT INTO audit_events (id, actor_id, action, metadata_json, created_at) VALUES (?, ?, ?, ?, ?)', [
    randomId(),
    actorId,
    action,
    JSON.stringify(clean),
    nowIso(),
  ]);
}
