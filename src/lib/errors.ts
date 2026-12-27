// Error log for the admin, filled from instrumentation.ts (Next's onRequestError hook). It keeps the message,
// a trimmed stack, the path and Next's digest, so a "Digest: 123456" from a user's screen can be looked up.
// Never stores request bodies, cookies or headers.
import { getDb, nowIso } from './db.ts';
import { randomId } from './crypto.ts';

function scrub(s: string): string {
  return s
    .replace(/postgres(?:ql)?:\/\/[^\s'"]+/gi, 'postgres://[redacted]')
    .replace(/(bearer\s+)[a-z0-9._~+/=-]{12,}/gi, '$1[redacted]')
    .replace(/(key|secret|token|password)=([^&\s]{6,})/gi, '$1=[redacted]');
}

export async function logError(err: unknown, path = '', digest = ''): Promise<void> {
  try {
    const e = err instanceof Error ? err : new Error(String(err));
    const db = await getDb();
    await db.run('INSERT INTO error_log (id, message, stack, path, digest, created_at) VALUES (?, ?, ?, ?, ?, ?)', [
      randomId(),
      scrub(e.message).slice(0, 500),
      scrub(e.stack ?? '').slice(0, 2500),
      path.split('?')[0].slice(0, 200),
      digest.slice(0, 40),
      nowIso(),
    ]);
    if (Math.random() < 0.05) await db.run('DELETE FROM error_log WHERE created_at < ?', [nowIso(new Date(Date.now() - 30 * 86_400_000))]);
  } catch {
    // The error log must never cause an error of its own.
  }
}

export interface ErrorRow {
  id: string;
  message: string;
  stack: string;
  path: string;
  digest: string;
  created_at: string;
}

export async function recentErrors(limit = 100, digest?: string): Promise<ErrorRow[]> {
  const db = await getDb();
  if (digest) return db.all<ErrorRow>('SELECT * FROM error_log WHERE digest = ? ORDER BY created_at DESC LIMIT ?', [digest.slice(0, 40), limit]);
  return db.all<ErrorRow>('SELECT * FROM error_log ORDER BY created_at DESC LIMIT ?', [limit]);
}

export async function fileBugReport(userId: string | null, page: string, detail: string): Promise<{ ok: true } | { ok: false; error: string }> {
  const d = detail.trim();
  if (d.length < 10 || d.length > 1500) return { ok: false, error: 'Tell us what happened (10–1500 characters).' };
  const db = await getDb();
  await db.run('INSERT INTO bug_reports (id, user_id, page, detail, created_at) VALUES (?, ?, ?, ?, ?)', [randomId(), userId, page.slice(0, 200), scrub(d), nowIso()]);
  return { ok: true };
}

export async function bugReports(limit = 100) {
  const db = await getDb();
  return db.all<{ id: string; handle: string | null; page: string; detail: string; created_at: string }>(
    'SELECT b.id, u.handle, b.page, b.detail, b.created_at FROM bug_reports b LEFT JOIN users u ON u.id = b.user_id ORDER BY b.created_at DESC LIMIT ?',
    [limit],
  );
}
