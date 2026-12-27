// Admin review: new tables and new professional profiles are checked by WhoIsMoth before they are public, so
// nothing that breaks the rules (off-platform payment, contact details, misleading or harmful work) goes live.
import { getDb, nowIso } from './db.ts';
import { notify } from './notify.ts';
import { audit } from './audit.ts';
import { env } from './env.ts';

export type ReviewItem =
  | { kind: 'table'; id: string; title: string; sub: string; href: string; owner: string; at: string }
  | { kind: 'pro'; id: string; title: string; sub: string; href: string; owner: string; at: string };

export async function pendingReviews(): Promise<ReviewItem[]> {
  const db = await getDb();
  const tables = await db.all<{ id: string; slug: string; name: string; tagline: string; company_name: string; created_at: string; owner: string }>(
    "SELECT p.id, p.slug, p.name, p.tagline, p.company_name, p.created_at, u.name AS owner FROM products p JOIN users u ON u.id = p.owner_id WHERE p.review_status = 'pending' ORDER BY p.created_at ASC LIMIT 200",
  );
  const pros = await db.all<{ id: string; handle: string; name: string; headline: string; specializations: string; created_at: string }>(
    "SELECT id, handle, name, headline, specializations, created_at FROM users WHERE pro_review = 'pending' AND deleted_at IS NULL ORDER BY created_at ASC LIMIT 200",
  );
  return [
    ...tables.map((t) => ({ kind: 'table' as const, id: t.id, title: t.name, sub: `${t.company_name ? `${t.company_name} · ` : ''}${t.tagline}`, href: `/p/${t.slug}`, owner: t.owner, at: t.created_at })),
    ...pros.map((u) => ({ kind: 'pro' as const, id: u.id, title: u.name, sub: `${u.headline || 'No headline yet'}${u.specializations ? ` · ${u.specializations.split('\n').join(', ')}` : ''}`, href: `/u/${u.handle}`, owner: u.name, at: u.created_at })),
  ].sort((a, b) => a.at.localeCompare(b.at));
}

export async function reviewTable(adminId: string, productId: string, approve: boolean, note: string): Promise<{ ok: true } | { ok: false; error: string }> {
  if (!approve && note.trim().length < 10) return { ok: false, error: 'Tell the client why (at least 10 characters).' };
  const db = await getDb();
  const p = await db.get<{ owner_id: string; name: string; slug: string }>('SELECT owner_id, name, slug FROM products WHERE id = ?', [productId]);
  if (!p) return { ok: false, error: 'Not found.' };
  await db.run('UPDATE products SET review_status = ?, review_note = ?, updated_at = ? WHERE id = ?', [approve ? 'approved' : 'rejected', note.trim().slice(0, 500), nowIso(), productId]);
  await notify(p.owner_id, approve ? `${p.name} was approved and is now public.` : `${p.name} was not approved: ${note.trim().slice(0, 200)}`, `/p/${p.slug}`, db, { email: approve ? 'your project is approved' : 'your project needs changes' });
  await audit(approve ? 'review.table_approved' : 'review.table_rejected', adminId, { productId }, db);
  return { ok: true };
}

export async function reviewPro(adminId: string, userId: string, approve: boolean, note: string): Promise<{ ok: true } | { ok: false; error: string }> {
  if (!approve && note.trim().length < 10) return { ok: false, error: 'Tell the professional why (at least 10 characters).' };
  const db = await getDb();
  const n = await db.run('UPDATE users SET pro_review = ?, pro_review_note = ? WHERE id = ?', [approve ? 'approved' : 'rejected', note.trim().slice(0, 500), userId]);
  if (!n) return { ok: false, error: 'Not found.' };
  await notify(userId, approve ? 'Your professional profile was approved. You can take seats now.' : `Your professional profile needs changes: ${note.trim().slice(0, 200)}`, '/pro/setup', db, { email: approve ? 'your profile is approved' : 'your profile needs changes' });
  await audit(approve ? 'review.pro_approved' : 'review.pro_rejected', adminId, { userId }, db);
  return { ok: true };
}

/** A person becoming a professional waits for review (when review is on). Approved profiles stay approved. */
export async function markProForReview(userId: string): Promise<void> {
  if (!env().reviewRequired) return;
  const db = await getDb();
  await db.run("UPDATE users SET pro_review = 'pending' WHERE id = ? AND (account_type <> 'pro' OR pro_review = 'rejected')", [userId]);
}
