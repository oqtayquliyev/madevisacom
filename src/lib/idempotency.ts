// Idempotency keys: a double click or a retried request must not create two tables or two claims.
// The client sends a random key with the form; the first request with that key runs, repeats get the same answer.
import { getDb, nowIso } from './db.ts';

export async function withIdempotency<T extends object>(userId: string, key: unknown, kind: string, fn: () => Promise<T>, now = new Date()): Promise<T | { ok: false; error: string; duplicate: true }> {
  if (typeof key !== 'string' || !/^[A-Za-z0-9_-]{8,64}$/.test(key)) return fn();
  const db = await getDb();
  const claimed = await db.run('INSERT INTO idempotency_keys (key, user_id, kind, result, created_at) VALUES (?, ?, ?, ?, ?) ON CONFLICT (key, user_id) DO NOTHING', [key, userId, kind, '', nowIso(now)]);
  if (!claimed) {
    const row = await db.get<{ result: string }>('SELECT result FROM idempotency_keys WHERE key = ? AND user_id = ?', [key, userId]);
    if (row?.result) {
      try {
        return JSON.parse(row.result) as T;
      } catch {
        /* fall through */
      }
    }
    return { ok: false, error: 'That request is already being processed. Give it a few seconds.', duplicate: true };
  }
  try {
    const out = await fn();
    await db.run('UPDATE idempotency_keys SET result = ? WHERE key = ? AND user_id = ?', [JSON.stringify(out), key, userId]);
    return out;
  } catch (err) {
    // The request failed outright: release the key so a retry can run.
    await db.run('DELETE FROM idempotency_keys WHERE key = ? AND user_id = ?', [key, userId]);
    throw err;
  }
}

export async function purgeOldKeys(now = new Date()): Promise<number> {
  const db = await getDb();
  return db.run('DELETE FROM idempotency_keys WHERE created_at < ?', [nowIso(new Date(now.getTime() - 2 * 86_400_000))]);
}
