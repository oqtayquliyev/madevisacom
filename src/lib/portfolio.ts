// Portfolio images: up to 4 per person, shown on the public profile. Stored as uploads with purpose 'portfolio'.
import { getDb } from './db.ts';

export const MAX_PORTFOLIO = 4;

export async function portfolioImages(userId: string): Promise<string[]> {
  const db = await getDb();
  const rows = await db.all<{ id: string }>("SELECT id FROM uploads WHERE owner_id = ? AND purpose = 'portfolio' AND attached = 1 ORDER BY created_at LIMIT ?", [userId, MAX_PORTFOLIO]);
  return rows.map((r) => r.id);
}

export async function addPortfolioImage(userId: string, uploadId: string): Promise<{ ok: true } | { ok: false; error: string }> {
  const db = await getDb();
  const up = await db.get<{ owner_id: string; purpose: string; attached: number }>('SELECT owner_id, purpose, attached FROM uploads WHERE id = ?', [uploadId]);
  if (!up || up.owner_id !== userId || up.purpose !== 'portfolio') return { ok: false, error: 'Upload the image again.' };
  if ((await portfolioImages(userId)).length >= MAX_PORTFOLIO) return { ok: false, error: `Up to ${MAX_PORTFOLIO} portfolio images.` };
  await db.run('UPDATE uploads SET attached = 1 WHERE id = ?', [uploadId]);
  return { ok: true };
}

export async function removePortfolioImage(userId: string, uploadId: string): Promise<void> {
  const db = await getDb();
  await db.run("DELETE FROM uploads WHERE id = ? AND owner_id = ? AND purpose = 'portfolio'", [uploadId, userId]);
}
