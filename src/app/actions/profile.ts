'use server';
// Profile photo, tax information, onboarding choice (sign-up) and admin review.
import { revalidatePath } from 'next/cache';
import { currentUser, requireAdmin } from '@/lib/session.ts';
import { setAvatar, cleanSpecializations } from '@/lib/pros.ts';
import { saveTaxInfo } from '@/lib/tax.ts';
import { reviewTable, reviewPro, markProForReview } from '@/lib/review.ts';
import { getDb, nowIso } from '@/lib/db.ts';
import { lensFor } from '@/lib/roles.ts';
import { audit } from '@/lib/audit.ts';
import { CLIENT_KINDS } from '@/lib/signupOptions.ts';

type R = { ok: true } | { ok: false; error: string };

export async function addPortfolioAction(uploadId: string): Promise<R> {
  const u = await currentUser();
  if (!u) return { ok: false, error: 'Sign in first.' };
  const { addPortfolioImage } = await import('@/lib/portfolio.ts');
  const r = await addPortfolioImage(u.id, String(uploadId));
  if (r.ok) revalidatePath('/', 'layout');
  return r;
}

export async function removePortfolioAction(uploadId: string): Promise<R> {
  const u = await currentUser();
  if (!u) return { ok: false, error: 'Sign in first.' };
  const { removePortfolioImage } = await import('@/lib/portfolio.ts');
  await removePortfolioImage(u.id, String(uploadId));
  revalidatePath('/', 'layout');
  return { ok: true };
}

export async function setAvatarAction(uploadId: string | null): Promise<R> {
  const u = await currentUser();
  if (!u) return { ok: false, error: 'Sign in first.' };
  const r = await setAvatar(u.id, uploadId ? String(uploadId) : null);
  if (r.ok) revalidatePath('/', 'layout');
  return r;
}

export async function saveTaxAction(input: { name?: string; address?: string; country?: string; taxId?: string; certify?: boolean }): Promise<{ ok: true; form: string } | { ok: false; error: string }> {
  const u = await currentUser();
  if (!u) return { ok: false, error: 'Sign in first.' };
  const r = await saveTaxInfo(u.id, input ?? {});
  if (r.ok) revalidatePath('/settings');
  return r.ok ? { ok: true, form: r.form } : { ok: false, error: r.error };
}

/**
 * The choice made at sign-up (or later from Settings): looking for projects (professional) or needing human
 * professionals (client). Professionals give up to 3 roles; clients say who they are and, optionally, their product.
 */
export async function chooseSideAction(input: { side: 'pro' | 'client'; roles?: string[]; kind?: string; site?: string; company?: string }): Promise<R> {
  const u = await currentUser();
  if (!u) return { ok: false, error: 'Sign in first.' };
  const db = await getDb();
  if (input?.side === 'pro') {
    const specs = cleanSpecializations(input.roles ?? []);
    if (!specs || !specs.length) return { ok: false, error: 'Pick at least one role (up to 3).' };
    if (specs.length > 3) return { ok: false, error: 'Pick up to 3 roles. You can add more specialisations later on your profile.' };
    await markProForReview(u.id);
    const lenses = [...new Set(specs.map(lensFor))];
    await db.run("UPDATE users SET account_type = 'pro', specializations = ?, skills = CASE WHEN skills = '' THEN ? ELSE skills END, onboarded_at = COALESCE(onboarded_at, ?) WHERE id = ?", [specs.join('\n'), lenses.join(','), nowIso(), u.id]);
  } else if (input?.side === 'client') {
    const kind = (CLIENT_KINDS as readonly string[]).includes(String(input.kind)) ? String(input.kind) : '';
    if (!kind) return { ok: false, error: 'Tell us who you are.' };
    const raw = typeof input.site === 'string' ? input.site.trim().slice(0, 200) : '';
    let site = '';
    if (raw) {
      try {
        const url = new URL(/^https?:\/\//i.test(raw) ? raw : `https://${raw}`);
        if (!url.hostname.includes('.')) throw new Error('host');
        site = url.toString();
      } catch {
        return { ok: false, error: 'That website does not look right. Leave it empty or paste the full address.' };
      }
    }
    const company = typeof input.company === 'string' ? input.company.replace(/\s+/g, ' ').trim().slice(0, 80) : '';
    await db.run("UPDATE users SET account_type = 'client', client_kind = ?, client_site = ?, company = CASE WHEN ? <> '' THEN ? ELSE company END, onboarded_at = COALESCE(onboarded_at, ?) WHERE id = ?", [kind, site, company, company, nowIso(), u.id]);
  } else return { ok: false, error: 'Pick one of the two options.' };
  await audit('account.side_chosen', u.id, { side: input.side });
  revalidatePath('/', 'layout');
  return { ok: true };
}

export async function reviewAction(kind: 'table' | 'pro', id: string, approve: boolean, note: string): Promise<R> {
  const admin = await requireAdmin();
  const r = kind === 'table' ? await reviewTable(admin.id, String(id), Boolean(approve), String(note ?? '')) : await reviewPro(admin.id, String(id), Boolean(approve), String(note ?? ''));
  if (r.ok) revalidatePath('/admin/review');
  return r;
}
